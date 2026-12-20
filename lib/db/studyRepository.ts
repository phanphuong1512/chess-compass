import type { D1DatabaseLike, D1PreparedStatement } from './d1';
import type {
  DeviationReport,
  FSRSCard,
  MoveAnnotation,
  Repertoire,
  RepertoireEdge,
  RepertoireNode,
  ReviewLog,
} from '@/types/chess';
import { fenToNodeId } from '@/lib/chess/dag';
import { validateMovesBatch } from '@/lib/chess/moveValidation';
import { createCard } from '@/lib/fsrs/scheduler';

/**
 * Every D1 read and write for study data goes through here, always scoped to one
 * user. Routes in app/api/study/* are thin wrappers that resolve the user and map
 * the errors below to HTTP statuses.
 */

export class StudyValidationError extends Error {}

export class RepertoireNotFoundError extends Error {
  constructor(public readonly repertoireId: string) {
    super('repertoire_not_found');
  }
}

const MAX_BATCH = 5000;
const MAX_TEXT = 2000;
const FSRS_STATES = new Set(['new', 'learning', 'review', 'relearning']);
/** Keep D1 statement batches and SQLite IN(...) parameter lists comfortably within D1 limits. */
const D1_STMT_CHUNK = 180;
const D1_IN_PARAM_CHUNK = 80;

async function runBatched(db: D1DatabaseLike, statements: D1PreparedStatement[]): Promise<unknown[]> {
  const results: unknown[] = [];
  for (let i = 0; i < statements.length; i += D1_STMT_CHUNK) {
    results.push(...(await db.batch(statements.slice(i, i + D1_STMT_CHUNK))));
  }
  return results;
}

/**
 * Graph revision (users.study_rev, migration 0010): bumped in the same batch as every write to
 * the user's moves or cards, so the app can skip downloading a graph it already holds.
 * `RevOut.value` receives the new number when the users row exists.
 */
export interface RevOut {
  value?: number;
}

function bumpRevStatement(db: D1DatabaseLike, userId: string): D1PreparedStatement {
  return db.prepare('UPDATE users SET study_rev = study_rev + 1 WHERE id = ? RETURNING study_rev').bind(userId);
}

function readRev(result: unknown, out?: RevOut): void {
  if (!out) return;
  const row = (result as { results?: Array<{ study_rev?: unknown }> } | undefined)?.results?.[0];
  const n = Number(row?.study_rev);
  if (Number.isFinite(n)) out.value = n;
}

/** The user's graph revision; 0 when the users row is missing. */
export async function getStudyRev(db: D1DatabaseLike, userId: string): Promise<number> {
  const row = await db.prepare('SELECT study_rev FROM users WHERE id = ?').bind(userId).first<{ study_rev: number }>();
  return Number(row?.study_rev ?? 0) || 0;
}

function str(value: unknown, field: string, max = 200): string {
  if (typeof value !== 'string' || value.length === 0 || value.length > max) {
    throw new StudyValidationError(`Invalid ${field}`);
  }
  return value;
}

function num(value: unknown, field: string): number {
  const n = Number(value);
  if (!Number.isFinite(n)) throw new StudyValidationError(`Invalid ${field}`);
  return n;
}

function optionalText(value: unknown, field: string): string {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string' || value.length > MAX_TEXT) throw new StudyValidationError(`Invalid ${field}`);
  return value;
}

function annotationJson(annotation: unknown): string | null {
  if (annotation === undefined || annotation === null) return null;
  if (typeof annotation !== 'object' || Array.isArray(annotation)) {
    throw new StudyValidationError('Invalid annotation');
  }
  const json = JSON.stringify(annotation);
  if (json.length > MAX_TEXT * 4) throw new StudyValidationError('Annotation too large');
  return json;
}

function parseJson<T>(raw: unknown, fallback: T): T {
  if (raw === null || raw === undefined || raw === '') return fallback;
  try {
    return JSON.parse(String(raw)) as T;
  } catch {
    return fallback;
  }
}

// ---------------------------------------------------------------------------
// Repertoires
// ---------------------------------------------------------------------------

export async function repertoireExists(db: D1DatabaseLike, userId: string, repertoireId: string): Promise<boolean> {
  const row = await db
    .prepare('SELECT 1 AS ok FROM study_repertoires WHERE user_id = ? AND id = ?')
    .bind(userId, repertoireId)
    .first<{ ok: number }>();
  return Boolean(row);
}

async function requireRepertoire(db: D1DatabaseLike, userId: string, repertoireId: unknown): Promise<string> {
  const id = str(repertoireId, 'repertoireId');
  if (!(await repertoireExists(db, userId, id))) throw new RepertoireNotFoundError(id);
  return id;
}

export async function listRepertoires(db: D1DatabaseLike, userId: string): Promise<Repertoire[]> {
  const { results } = await db
    .prepare('SELECT * FROM study_repertoires WHERE user_id = ? ORDER BY created_at ASC')
    .bind(userId)
    .all<Record<string, unknown>>();
  return (results || []).map((row) => ({
    id: String(row.id),
    name: String(row.name),
    color: String(row.color) as Repertoire['color'],
    description: row.description ? String(row.description) : undefined,
    createdAt: Number(row.created_at),
    updatedAt: Number(row.updated_at),
  }));
}

export async function upsertRepertoire(
  db: D1DatabaseLike,
  userId: string,
  input: { id?: unknown; name?: unknown; color?: unknown; description?: unknown; createdAt?: unknown }
): Promise<Repertoire> {
  const id = str(input.id, 'id');
  const name = str(input.name, 'name');
  if (input.color !== 'white' && input.color !== 'black') throw new StudyValidationError('Invalid color');
  const color = input.color;
  const description = optionalText(input.description, 'description');
  const now = Date.now();
  const createdAt = Number.isFinite(Number(input.createdAt)) && Number(input.createdAt) > 0 ? Number(input.createdAt) : now;

  await db
    .prepare(
      `INSERT INTO study_repertoires (user_id, id, name, color, description, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id, id) DO UPDATE SET
         name = excluded.name,
         color = excluded.color,
         description = excluded.description,
         updated_at = excluded.updated_at`
    )
    .bind(userId, id, name, color, description, createdAt, now)
    .run();

  return { id, name, color, description: description || undefined, createdAt, updatedAt: now };
}

export async function deleteRepertoire(
  db: D1DatabaseLike,
  userId: string,
  repertoireId: unknown,
  rev?: RevOut
): Promise<string> {
  const id = str(repertoireId, 'id');
  // Children first in one D1 batch (1 subrequest), correct even where foreign keys are not enforced.
  const results = await db.batch([
    db
      .prepare(
        `DELETE FROM study_review_logs WHERE user_id = ? AND card_id IN
           (SELECT id FROM study_cards WHERE user_id = ? AND repertoire_id = ?)`
      )
      .bind(userId, userId, id),
    db.prepare('DELETE FROM study_deviations WHERE user_id = ? AND repertoire_id = ?').bind(userId, id),
    db.prepare('DELETE FROM study_cards WHERE user_id = ? AND repertoire_id = ?').bind(userId, id),
    db.prepare('DELETE FROM study_edges WHERE user_id = ? AND repertoire_id = ?').bind(userId, id),
    db.prepare('DELETE FROM study_repertoires WHERE user_id = ? AND id = ?').bind(userId, id),
    bumpRevStatement(db, userId),
  ]);
  readRev(results[results.length - 1], rev);
  return id;
}

// ---------------------------------------------------------------------------
// Graph (nodes, edges, cards)
// ---------------------------------------------------------------------------

function rowToEdge(row: Record<string, unknown>): RepertoireEdge {
  return {
    id: Number(row.id),
    fromNodeId: String(row.from_node_id),
    toNodeId: String(row.to_node_id),
    san: String(row.san),
    uci: String(row.uci),
    repertoireId: String(row.repertoire_id),
    sortOrder: Number(row.sort_order ?? 0),
    annotation: parseJson<MoveAnnotation | undefined>(row.annotation, undefined),
  };
}

function rowToCard(row: Record<string, unknown>): FSRSCard {
  return {
    id: String(row.id),
    nodeId: String(row.node_id),
    repertoireId: String(row.repertoire_id),
    state: String(row.state) as FSRSCard['state'],
    stability: Number(row.stability),
    difficulty: Number(row.difficulty),
    elapsedDays: Number(row.elapsed_days),
    scheduledDays: Number(row.scheduled_days),
    reps: Number(row.reps),
    lapses: Number(row.lapses),
    lastReview: Number(row.last_review),
    dueDate: Number(row.due_date),
  };
}

export async function listCards(db: D1DatabaseLike, userId: string, repertoireId?: string | null): Promise<FSRSCard[]> {
  const stmt = repertoireId
    ? db
        .prepare('SELECT * FROM study_cards WHERE user_id = ? AND repertoire_id = ? ORDER BY due_date ASC')
        .bind(userId, repertoireId)
    : db.prepare('SELECT * FROM study_cards WHERE user_id = ? ORDER BY due_date ASC').bind(userId);
  const { results } = await stmt.all<Record<string, unknown>>();
  return (results || []).map(rowToCard);
}

export async function getGraph(
  db: D1DatabaseLike,
  userId: string,
  repertoireId?: string | null
): Promise<{ nodes: RepertoireNode[]; edges: RepertoireEdge[]; cards: FSRSCard[] }> {
  const edgeStmt = repertoireId
    ? db
        .prepare('SELECT * FROM study_edges WHERE user_id = ? AND repertoire_id = ? ORDER BY sort_order ASC')
        .bind(userId, repertoireId)
    : db.prepare('SELECT * FROM study_edges WHERE user_id = ? ORDER BY sort_order ASC').bind(userId);
  const cardStmt = repertoireId
    ? db
        .prepare('SELECT * FROM study_cards WHERE user_id = ? AND repertoire_id = ? ORDER BY due_date ASC')
        .bind(userId, repertoireId)
    : db.prepare('SELECT * FROM study_cards WHERE user_id = ? ORDER BY due_date ASC').bind(userId);

  // One D1 batch roundtrip for edges and cards; nodes are then read by id (no scan of the edges).
  const [edgeRes, cardRes] = (await db.batch([edgeStmt, cardStmt])) as Array<{ results?: Record<string, unknown>[] }>;
  const edges = (edgeRes?.results || []).map(rowToEdge);
  const cards = (cardRes?.results || []).map(rowToCard);
  const nodeIds = new Set<string>();
  for (const e of edges) {
    nodeIds.add(e.fromNodeId);
    nodeIds.add(e.toNodeId);
  }
  for (const c of cards) nodeIds.add(c.nodeId);
  const nodes = await readNodes(db, nodeIds);
  return { nodes, edges, cards };
}

function rowToNode(row: Record<string, unknown>): RepertoireNode {
  return {
    id: String(row.id),
    fen: String(row.fen),
    comments: String(row.comments ?? ''),
    annotations: parseJson(row.annotations, []),
    engineEval: parseJson(row.engine_eval, undefined),
    explorerStats: parseJson(row.explorer_stats, undefined),
  };
}

/** Shared position rows by id, chunked under D1's 100 bound parameters per statement. */
async function readNodes(db: D1DatabaseLike, ids: Iterable<string>): Promise<RepertoireNode[]> {
  const list = [...new Set(ids)];
  if (list.length === 0) return [];
  const stmts: D1PreparedStatement[] = [];
  for (let i = 0; i < list.length; i += D1_IN_PARAM_CHUNK) {
    const slice = list.slice(i, i + D1_IN_PARAM_CHUNK);
    stmts.push(db.prepare(`SELECT * FROM study_nodes WHERE id IN (${slice.map(() => '?').join(', ')})`).bind(...slice));
  }
  const results = await runBatched(db, stmts);
  return results.flatMap((r) => ((r as { results?: Record<string, unknown>[] }).results || []).map(rowToNode));
}

/** Rows per page of the paged graph download; keeps one request's CPU and payload small. */
export const GRAPH_PAGE_SIZE = 1500;

function pageLimit(limit: unknown): number {
  const n = Math.floor(Number(limit));
  return Number.isFinite(n) && n > 0 ? Math.min(n, GRAPH_PAGE_SIZE) : GRAPH_PAGE_SIZE;
}

/**
 * One page of a repertoire's moves, in id order after `afterId`, with the positions they touch.
 * `next` is the cursor for the following page, or null on the last one.
 */
export async function listEdgesPage(
  db: D1DatabaseLike,
  userId: string,
  repertoireIdInput: unknown,
  afterIdInput: unknown,
  limitInput?: unknown
): Promise<{ edges: RepertoireEdge[]; nodes: RepertoireNode[]; next: number | null }> {
  const repertoireId = str(repertoireIdInput, 'repertoireId');
  const afterId = afterIdInput === undefined || afterIdInput === null || afterIdInput === '' ? 0 : num(afterIdInput, 'after');
  const limit = pageLimit(limitInput);
  const { results } = await db
    .prepare('SELECT * FROM study_edges WHERE user_id = ? AND repertoire_id = ? AND id > ? ORDER BY id ASC LIMIT ?')
    .bind(userId, repertoireId, afterId, limit)
    .all<Record<string, unknown>>();
  const edges = (results || []).map(rowToEdge);
  const nodeIds: string[] = [];
  for (const e of edges) nodeIds.push(e.fromNodeId, e.toNodeId);
  const nodes = await readNodes(db, nodeIds);
  const last = edges[edges.length - 1];
  return { edges, nodes, next: edges.length === limit && last?.id !== undefined ? Number(last.id) : null };
}

/** One page of the user's cards, in id order after `afterId` (the primary key, so no scan). */
export async function listCardsPage(
  db: D1DatabaseLike,
  userId: string,
  afterIdInput: unknown,
  limitInput?: unknown
): Promise<{ cards: FSRSCard[]; next: string | null }> {
  const afterId = typeof afterIdInput === 'string' ? afterIdInput.slice(0, 300) : '';
  const limit = pageLimit(limitInput);
  const { results } = await db
    .prepare('SELECT * FROM study_cards WHERE user_id = ? AND id > ? ORDER BY id ASC LIMIT ?')
    .bind(userId, afterId, limit)
    .all<Record<string, unknown>>();
  const cards = (results || []).map(rowToCard);
  return { cards, next: cards.length === limit ? cards[cards.length - 1].id : null };
}

function buildInitialCardStatement(
  db: D1DatabaseLike,
  userId: string,
  nodeId: string,
  repertoireId: string,
  initialLearned: boolean,
  now: number
): D1PreparedStatement {
  const card = createCard(nodeId, repertoireId);
  if (initialLearned) {
    card.state = 'review';
    card.reps = 1;
    card.stability = 2.0;
    card.difficulty = 5.0;
    card.scheduledDays = 1;
    card.lastReview = now;
    card.dueDate = now + 86400000;
  }
  return db
    .prepare(
      // A learned import overwrites the card in place (an upsert writes each index once, where
      // INSERT OR REPLACE deletes and re-inserts the row).
      `INSERT INTO study_cards
       (user_id, id, node_id, repertoire_id, state, stability, difficulty, elapsed_days, scheduled_days, reps, lapses, last_review, due_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ${
         initialLearned
           ? `ON CONFLICT(user_id, id) DO UPDATE SET
                node_id = excluded.node_id, repertoire_id = excluded.repertoire_id, state = excluded.state,
                stability = excluded.stability, difficulty = excluded.difficulty, elapsed_days = excluded.elapsed_days,
                scheduled_days = excluded.scheduled_days, reps = excluded.reps, lapses = excluded.lapses,
                last_review = excluded.last_review, due_date = excluded.due_date`
           : 'ON CONFLICT(user_id, id) DO NOTHING'
       }`
    )
    .bind(
      userId,
      card.id,
      nodeId,
      repertoireId,
      card.state,
      card.stability,
      card.difficulty,
      card.elapsedDays,
      card.scheduledDays,
      card.reps,
      card.lapses,
      card.lastReview,
      card.dueDate
    );
}

export interface MoveInput {
  fromFen?: unknown;
  toFen?: unknown;
  san?: unknown;
  sortOrder?: unknown;
  annotation?: unknown;
}

/** Records moves (validated as legal) plus a card for each target position. Returns the stored edges. */
export async function recordMoves(
  db: D1DatabaseLike,
  userId: string,
  repertoireIdInput: unknown,
  moves: MoveInput[],
  options: { initialLearned?: boolean; returnEdges?: boolean; rev?: RevOut } = {}
): Promise<RepertoireEdge[]> {
  if (!Array.isArray(moves) || moves.length === 0) throw new StudyValidationError('Missing moves');
  if (moves.length > MAX_BATCH) throw new StudyValidationError('Too many moves');

  const batchValidation = validateMovesBatch(moves);
  if (!batchValidation.ok) {
    throw new StudyValidationError(`Illegal move at index ${batchValidation.index}`);
  }
  const validated = batchValidation.moves.map((v, i) => {
    const m = moves[i];
    const sortOrder = m.sortOrder === undefined || m.sortOrder === null ? undefined : num(m.sortOrder, 'sortOrder');
    const fromNodeId = fenToNodeId(v.fromFen);
    const toNodeId = fenToNodeId(v.toFen);
    return { ...v, fromNodeId, toNodeId, sortOrder, annotation: annotationJson(m.annotation) };
  });

  const repertoireId = await requireRepertoire(db, userId, repertoireIdInput);
  const now = Date.now();
  const initialLearned = Boolean(options.initialLearned);

  // Resolve missing sortOrder values in bulk (0 queries when sortOrder is supplied, e.g. PGN/Library imports).
  const missingParents = Array.from(
    new Set(validated.filter((m) => m.sortOrder === undefined).map((m) => m.fromNodeId))
  );
  const nextSortByParent = new Map<string, number>();
  if (missingParents.length > 0) {
    const countStmts: D1PreparedStatement[] = [];
    for (let i = 0; i < missingParents.length; i += D1_IN_PARAM_CHUNK) {
      const slice = missingParents.slice(i, i + D1_IN_PARAM_CHUNK);
      const placeholders = slice.map(() => '?').join(', ');
      countStmts.push(
        db
          .prepare(
            `SELECT from_node_id, COUNT(*) AS cnt FROM study_edges
             WHERE user_id = ? AND repertoire_id = ? AND from_node_id IN (${placeholders})
             GROUP BY from_node_id`
          )
          .bind(userId, repertoireId, ...slice)
      );
    }
    const countBatches = (await db.batch(countStmts)) as Array<{
      results?: Array<{ from_node_id: string; cnt: number }>;
    }>;
    for (const res of countBatches) {
      for (const r of res.results || []) {
        nextSortByParent.set(String(r.from_node_id), Number(r.cnt ?? 0));
      }
    }
  }

  // Deduplicate node & card inserts across the batch so shared positions are written once.
  const uniqueNodes = new Map<string, string>();
  const uniqueTargetNodes = new Set<string>();
  for (const m of validated) {
    if (!uniqueNodes.has(m.fromNodeId)) uniqueNodes.set(m.fromNodeId, m.fromFen);
    if (!uniqueNodes.has(m.toNodeId)) uniqueNodes.set(m.toNodeId, m.toFen);
    uniqueTargetNodes.add(m.toNodeId);
  }

  const writeStmts: D1PreparedStatement[] = [];
  for (const [nodeId, fen] of uniqueNodes) {
    writeStmts.push(
      db
        .prepare(`INSERT OR IGNORE INTO study_nodes (id, fen, comments, annotations, created_at) VALUES (?, ?, '', '[]', ?)`)
        .bind(nodeId, fen, now)
    );
  }

  const seenBatchEdges = new Set<string>();
  for (const m of validated) {
    const edgeKey = `${m.fromNodeId}\0${m.toNodeId}\0${m.san}`;
    let sortOrder = m.sortOrder;
    if (sortOrder === undefined) {
      const cur = nextSortByParent.get(m.fromNodeId) ?? 0;
      sortOrder = cur;
      if (!seenBatchEdges.has(edgeKey)) {
        nextSortByParent.set(m.fromNodeId, cur + 1);
      }
    }
    seenBatchEdges.add(edgeKey);

    writeStmts.push(
      db
        .prepare(
          `INSERT INTO study_edges (user_id, from_node_id, to_node_id, san, uci, repertoire_id, annotation, sort_order, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(user_id, from_node_id, to_node_id, san, repertoire_id) DO UPDATE SET
             annotation = COALESCE(excluded.annotation, study_edges.annotation)`
        )
        .bind(userId, m.fromNodeId, m.toNodeId, m.san, m.uci, repertoireId, m.annotation, sortOrder, now)
    );
  }

  for (const toNodeId of uniqueTargetNodes) {
    writeStmts.push(buildInitialCardStatement(db, userId, toNodeId, repertoireId, initialLearned, now));
  }

  writeStmts.push(bumpRevStatement(db, userId));
  const writeResults = await runBatched(db, writeStmts);
  readRev(writeResults[writeResults.length - 1], options.rev);
  // A batch save (imports) only needs the count: skip reading the rows back.
  if (options.returnEdges === false) return validated.map((m) => ({ fromNodeId: m.fromNodeId, toNodeId: m.toNodeId, san: m.san, uci: m.uci, repertoireId, sortOrder: m.sortOrder ?? 0 }));

  // Read back stored edges in 1 batched SELECT roundtrip by unique parent nodes.
  const allParents = Array.from(new Set(validated.map((m) => m.fromNodeId)));
  const readStmts: D1PreparedStatement[] = [];
  for (let i = 0; i < allParents.length; i += D1_IN_PARAM_CHUNK) {
    const slice = allParents.slice(i, i + D1_IN_PARAM_CHUNK);
    const placeholders = slice.map(() => '?').join(', ');
    readStmts.push(
      db
        .prepare(
          `SELECT * FROM study_edges
           WHERE user_id = ? AND repertoire_id = ? AND from_node_id IN (${placeholders})`
        )
        .bind(userId, repertoireId, ...slice)
    );
  }
  const readBatches = (await db.batch(readStmts)) as Array<{ results?: Record<string, unknown>[] }>;
  const edgeByKey = new Map<string, RepertoireEdge>();
  for (const res of readBatches) {
    for (const row of res.results || []) {
      const edge = rowToEdge(row);
      edgeByKey.set(`${edge.fromNodeId}\0${edge.toNodeId}\0${edge.san}`, edge);
    }
  }

  const saved: RepertoireEdge[] = [];
  for (const m of validated) {
    const hit = edgeByKey.get(`${m.fromNodeId}\0${m.toNodeId}\0${m.san}`);
    if (hit) saved.push(hit);
  }
  return saved;
}

export async function updateEdges(
  db: D1DatabaseLike,
  userId: string,
  updates: Array<{ fromNodeId?: unknown; san?: unknown; repertoireId?: unknown; annotation?: unknown; sortOrder?: unknown }>,
  rev?: RevOut
): Promise<number> {
  if (!Array.isArray(updates) || updates.length > MAX_BATCH) throw new StudyValidationError('Invalid updates');
  const stmts: D1PreparedStatement[] = [];
  for (const item of updates) {
    const fromNodeId = str(item.fromNodeId, 'fromNodeId', 120);
    const san = str(item.san, 'san', 12);
    const repertoireId = str(item.repertoireId, 'repertoireId');
    const sets: string[] = [];
    const args: unknown[] = [];
    if (item.annotation !== undefined) {
      sets.push('annotation = ?');
      args.push(annotationJson(item.annotation));
    }
    if (item.sortOrder !== undefined) {
      sets.push('sort_order = ?');
      args.push(num(item.sortOrder, 'sortOrder'));
    }
    if (sets.length === 0) continue;
    stmts.push(
      db
        .prepare(
          `UPDATE study_edges SET ${sets.join(', ')}
           WHERE user_id = ? AND from_node_id = ? AND san = ? AND repertoire_id = ?`
        )
        .bind(...args, userId, fromNodeId, san, repertoireId)
    );
  }
  if (stmts.length > 0) {
    stmts.push(bumpRevStatement(db, userId));
    const results = await runBatched(db, stmts);
    readRev(results[results.length - 1], rev);
  }
  return stmts.length - (stmts.length > 0 ? 1 : 0);
}

export async function deleteEdges(
  db: D1DatabaseLike,
  userId: string,
  repertoireIdInput: unknown,
  edges: Array<{ fromNodeId?: unknown; toNodeId?: unknown; san?: unknown }>,
  rev?: RevOut
): Promise<number> {
  const repertoireId = str(repertoireIdInput, 'repertoireId');
  if (!Array.isArray(edges) || edges.length === 0 || edges.length > MAX_BATCH) {
    throw new StudyValidationError('Invalid edges');
  }
  const stmts: D1PreparedStatement[] = [];
  const targetNodeIds = new Set<string>();
  for (const edge of edges) {
    const fromNodeId = str(edge.fromNodeId, 'fromNodeId', 120);
    const toNodeId = str(edge.toNodeId, 'toNodeId', 120);
    const san = str(edge.san, 'san', 12);
    targetNodeIds.add(toNodeId);
    stmts.push(
      db
        .prepare(
          `DELETE FROM study_edges
           WHERE user_id = ? AND from_node_id = ? AND to_node_id = ? AND san = ? AND repertoire_id = ?`
        )
        .bind(userId, fromNodeId, toNodeId, san, repertoireId)
    );
  }
  // In the same batch, after the deletes: which targets are still reached by another move.
  // One IN list per chunk reads the repertoire's moves once per chunk, not once per target.
  const targets = [...targetNodeIds];
  const reachedStmtsAt = stmts.length;
  for (let i = 0; i < targets.length; i += D1_IN_PARAM_CHUNK) {
    const slice = targets.slice(i, i + D1_IN_PARAM_CHUNK);
    stmts.push(
      db
        .prepare(
          `SELECT DISTINCT to_node_id FROM study_edges
           WHERE user_id = ? AND repertoire_id = ? AND to_node_id IN (${slice.map(() => '?').join(', ')})`
        )
        .bind(userId, repertoireId, ...slice)
    );
  }
  stmts.push(bumpRevStatement(db, userId));
  const results = await runBatched(db, stmts);
  readRev(results[results.length - 1], rev);
  const reached = new Set<string>();
  for (const r of results.slice(reachedStmtsAt, results.length - 1)) {
    for (const row of (r as { results?: Array<{ to_node_id: string }> }).results || []) reached.add(String(row.to_node_id));
  }

  // Cards (and their review logs) of positions no move in this repertoire reaches any more.
  const orphans = targets.filter((id) => !reached.has(id));
  const cleanup: D1PreparedStatement[] = [];
  for (let i = 0; i < orphans.length; i += D1_IN_PARAM_CHUNK) {
    const slice = orphans.slice(i, i + D1_IN_PARAM_CHUNK);
    const marks = slice.map(() => '?').join(', ');
    cleanup.push(
      db
        .prepare(
          `DELETE FROM study_review_logs WHERE user_id = ? AND card_id IN (
             SELECT id FROM study_cards WHERE user_id = ? AND repertoire_id = ? AND node_id IN (${marks})
           )`
        )
        .bind(userId, userId, repertoireId, ...slice),
      db
        .prepare(`DELETE FROM study_cards WHERE user_id = ? AND repertoire_id = ? AND node_id IN (${marks})`)
        .bind(userId, repertoireId, ...slice)
    );
  }
  if (cleanup.length > 0) await runBatched(db, cleanup);
  return edges.length;
}

// ---------------------------------------------------------------------------
// Cards
// ---------------------------------------------------------------------------

export interface CardWrite {
  card: Partial<FSRSCard> | undefined;
  log?: Partial<ReviewLog>;
}

const MAX_CARDS_PER_BATCH = 200;

function cardRepertoireId(card: Partial<FSRSCard>, id: string, nodeId: string): unknown {
  if (card.repertoireId) return card.repertoireId;
  return id.startsWith(`card_${nodeId}_`) ? id.slice(`card_${nodeId}_`.length) : undefined;
}

/** Validate one card write and build its statements (node row, card upsert, optional review log). */
function cardStatements(db: D1DatabaseLike, userId: string, write: CardWrite, repertoireId: string, now: number) {
  const { card, log } = write;
  if (!card || typeof card !== 'object') throw new StudyValidationError('Missing card');
  if (!FSRS_STATES.has(String(card.state))) throw new StudyValidationError('Invalid card.state');
  const saved: FSRSCard = {
    id: str(card.id, 'card.id', 300),
    nodeId: str(card.nodeId, 'card.nodeId', 120),
    repertoireId,
    state: card.state as FSRSCard['state'],
    stability: num(card.stability, 'stability'),
    difficulty: num(card.difficulty, 'difficulty'),
    elapsedDays: num(card.elapsedDays ?? 0, 'elapsedDays'),
    scheduledDays: num(card.scheduledDays ?? 0, 'scheduledDays'),
    reps: num(card.reps, 'reps'),
    lapses: num(card.lapses, 'lapses'),
    lastReview: num(card.lastReview ?? 0, 'lastReview'),
    dueDate: num(card.dueDate, 'dueDate'),
  };

  const statements = [
    // The card's node is the normalized FEN; make sure the parent row exists.
    db
      .prepare(`INSERT OR IGNORE INTO study_nodes (id, fen, comments, annotations, created_at) VALUES (?, ?, '', '[]', ?)`)
      .bind(saved.nodeId, saved.nodeId, now),
    db
      .prepare(
        `INSERT INTO study_cards
         (user_id, id, node_id, repertoire_id, state, stability, difficulty, elapsed_days, scheduled_days, reps, lapses, last_review, due_date)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(user_id, id) DO UPDATE SET
           state = excluded.state,
           stability = excluded.stability,
           difficulty = excluded.difficulty,
           elapsed_days = excluded.elapsed_days,
           scheduled_days = excluded.scheduled_days,
           reps = excluded.reps,
           lapses = excluded.lapses,
           last_review = excluded.last_review,
           due_date = excluded.due_date`
      )
      .bind(
        userId,
        saved.id,
        saved.nodeId,
        repertoireId,
        saved.state,
        saved.stability,
        saved.difficulty,
        saved.elapsedDays,
        saved.scheduledDays,
        saved.reps,
        saved.lapses,
        saved.lastReview,
        saved.dueDate
      ),
  ];

  if (log) {
    const rating = num(log.rating, 'log.rating');
    if (![1, 2, 3, 4].includes(rating)) throw new StudyValidationError('Invalid log.rating');
    const logState = FSRS_STATES.has(String(log.state)) ? String(log.state) : saved.state;
    statements.push(
      db
        .prepare(
          `INSERT INTO study_review_logs (user_id, card_id, rating, state, stability, difficulty, reviewed_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          userId,
          saved.id,
          rating,
          logState,
          num(log.stability ?? saved.stability, 'log.stability'),
          num(log.difficulty ?? saved.difficulty, 'log.difficulty'),
          // A review cannot be dated in the future: XP and streaks are read from this column.
          Math.min(num(log.reviewedAt ?? now, 'log.reviewedAt'), now)
        )
    );
  }
  return { saved, statements };
}

/**
 * Save several card reviews in one D1 batch (one round trip, all or nothing).
 * Every repertoire is checked before anything is written, so a
 * `RepertoireNotFoundError` leaves no partial writes and the client can retry
 * the whole batch after uploading that repertoire.
 */
export async function upsertCards(
  db: D1DatabaseLike,
  userId: string,
  writes: CardWrite[],
  rev?: RevOut
): Promise<FSRSCard[]> {
  if (!Array.isArray(writes) || writes.length === 0) throw new StudyValidationError('Missing cards');
  if (writes.length > MAX_CARDS_PER_BATCH) throw new StudyValidationError('Too many cards');

  const repertoireIds = writes.map((write) => {
    const card = write?.card;
    if (!card || typeof card !== 'object') throw new StudyValidationError('Missing card');
    const id = str(card.id, 'card.id', 300);
    const nodeId = str(card.nodeId, 'card.nodeId', 120);
    return str(cardRepertoireId(card, id, nodeId), 'repertoireId');
  });
  for (const id of new Set(repertoireIds)) await requireRepertoire(db, userId, id);

  const now = Date.now();
  const built = writes.map((write, i) => cardStatements(db, userId, write, repertoireIds[i], now));
  const results = await db.batch([...built.flatMap((b) => b.statements), bumpRevStatement(db, userId)]);
  readRev(results[results.length - 1], rev);
  return built.map((b) => b.saved);
}

export async function upsertCard(
  db: D1DatabaseLike,
  userId: string,
  card: Partial<FSRSCard> | undefined,
  log?: Partial<ReviewLog>
): Promise<FSRSCard> {
  const [saved] = await upsertCards(db, userId, [{ card, log }]);
  return saved;
}

// ---------------------------------------------------------------------------
// Deviations
// ---------------------------------------------------------------------------

export async function listDeviations(
  db: D1DatabaseLike,
  userId: string,
  repertoireId?: string | null
): Promise<DeviationReport[]> {
  const stmt = repertoireId
    ? db
        .prepare('SELECT * FROM study_deviations WHERE user_id = ? AND repertoire_id = ? ORDER BY id DESC LIMIT 100')
        .bind(userId, repertoireId)
    : db.prepare('SELECT * FROM study_deviations WHERE user_id = ? ORDER BY id DESC LIMIT 100').bind(userId);
  const { results } = await stmt.all<Record<string, unknown>>();
  return (results || []).map((row) => ({
    id: Number(row.id),
    gameId: String(row.game_id),
    platform: String(row.platform) as DeviationReport['platform'],
    playerUsername: String(row.player_username),
    playerColor: String(row.player_color) as DeviationReport['playerColor'],
    deviationPly: Number(row.deviation_ply),
    playedMove: String(row.played_move),
    preparedMove: row.prepared_move ? String(row.prepared_move) : null,
    positionFen: String(row.position_fen),
    centipawnLoss: row.centipawn_loss === null || row.centipawn_loss === undefined ? undefined : Number(row.centipawn_loss),
    isOpponentDeviation: Boolean(row.is_opponent_deviation),
    repertoireId: String(row.repertoire_id),
    addedToTraining: Boolean(row.added_to_training),
    createdAt: Number(row.created_at),
  }));
}

export async function insertDeviations(
  db: D1DatabaseLike,
  userId: string,
  deviations: Array<Partial<DeviationReport>>
): Promise<number> {
  if (!Array.isArray(deviations) || deviations.length > MAX_BATCH) throw new StudyValidationError('Invalid deviations');
  if (deviations.length === 0) return 0;

  const repIds = Array.from(new Set(deviations.map((d) => str(d.repertoireId, 'repertoireId'))));
  for (const repId of repIds) {
    if (!(await repertoireExists(db, userId, repId))) throw new RepertoireNotFoundError(repId);
  }

  const now = Date.now();
  const stmts: D1PreparedStatement[] = [];
  for (const dev of deviations) {
    const repertoireId = str(dev.repertoireId, 'repertoireId');
    if (dev.platform !== 'lichess' && dev.platform !== 'chesscom') throw new StudyValidationError('Invalid platform');
    if (dev.playerColor !== 'white' && dev.playerColor !== 'black') throw new StudyValidationError('Invalid playerColor');
    const cpl = dev.centipawnLoss === undefined || dev.centipawnLoss === null ? null : num(dev.centipawnLoss, 'centipawnLoss');

    stmts.push(
      db
        .prepare(
          `INSERT INTO study_deviations
           (user_id, game_id, platform, player_username, player_color, deviation_ply, played_move, prepared_move, position_fen, centipawn_loss, is_opponent_deviation, repertoire_id, added_to_training, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          userId,
          str(dev.gameId, 'gameId'),
          dev.platform,
          str(dev.playerUsername, 'playerUsername'),
          dev.playerColor,
          num(dev.deviationPly, 'deviationPly'),
          str(dev.playedMove, 'playedMove', 12),
          dev.preparedMove ? str(dev.preparedMove, 'preparedMove', 12) : null,
          str(dev.positionFen, 'positionFen', 120),
          cpl,
          dev.isOpponentDeviation ? 1 : 0,
          repertoireId,
          dev.addedToTraining ? 1 : 0,
          Number.isFinite(Number(dev.createdAt)) && Number(dev.createdAt) > 0 ? Number(dev.createdAt) : now
        )
    );
  }
  await runBatched(db, stmts);
  return deviations.length;
}

export async function setDeviationTraining(
  db: D1DatabaseLike,
  userId: string,
  id: unknown,
  addedToTraining: boolean
): Promise<void> {
  const deviationId = num(id, 'id');
  await db
    .prepare('UPDATE study_deviations SET added_to_training = ? WHERE user_id = ? AND id = ?')
    .bind(addedToTraining ? 1 : 0, userId, deviationId)
    .run();
}
