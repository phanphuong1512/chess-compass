'use client';

import { Coach3DIcon } from '@/components/icons/Tactile3DIcons';

import { tk } from '@/lib/i18n';
import { useI18n } from '@/components/i18n/I18nProvider';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useOpeningBook } from '@/components/study/useOpeningBook';
import {
  Compass,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  Plus,
  Trash2,
  Star,
  Download,
  Upload,
  Copy,
  Check,
  Wand2,
  Lightbulb,
  MessageSquare,
  GraduationCap,
  ChevronRight,
  ChevronDown,
  BarChart3,
  UserSearch,
  Info,
} from 'lucide-react';
import { Chess } from 'chess.js';
import { localizeComment } from '@/lib/chess/library/localize';
import type {
  Repertoire,
  RepertoireEdge,
  ExplorerResult,
  MoveAnnotation,
  NAGSymbol,
  ImportedGame,
} from '@/types/chess';
import { RepertoireDAG, fenToNodeId } from '@/lib/chess/dag';
import { queryExplorer, getSavedLichessToken } from '@/lib/api/lichess';
import { lookupOpeningByFen } from '@/lib/chess/openings';
import { fetchAccountRatings, pickMyRating, type AccountRating, type RatingPlatform } from '@/lib/api/accountRating';

/** Where "My Elo" came from: a linked account's rating, or typed by hand. */
const ELO_SOURCE_KEY = 'cc_user_elo_source';
type EloSource = AccountRating | 'manual' | null;

function linkedAccounts(): Array<{ platform: RatingPlatform; username: string }> {
  try {
    const list = JSON.parse(localStorage.getItem('cc_connected_accounts') || '[]') as unknown;
    return Array.isArray(list)
      ? list
          .filter((a): a is { platform: RatingPlatform; username: string } => !!a && typeof a === 'object' && typeof (a as { username?: unknown }).username === 'string' && ['lichess', 'chesscom'].includes((a as { platform?: string }).platform ?? ''))
          .slice(0, 5)
      : [];
  } catch {
    return [];
  }
}
import type { PositionEngineEval } from '@/lib/chess/stockfish';
import LineConceptsCard from '@/components/study/LineConceptsCard';
import MoveAnnotationPicker from '@/components/study/MoveAnnotationPicker';
import { toggleMark } from '@/lib/chess/moveMarks';
import {
  CHESSBOOK_DEPTH_PRESETS,
  computeRepertoireCoverage,
  coverageScope,
  coverageTitle,
  formatCoverage,
  rankPositionMoves,
  generateMiddlegamePlans,
  computeAutoFillMoves,
  type RepertoireGap,
} from '@/lib/chess/chessbookBuilder';
import {
  ELO_RANGES,
  USER_ELO_STORAGE_KEY,
  DEFAULT_USER_ELO,
  buildUserEloRange,
  eloToChessbookBracket,
  MOVE_BADGES,
  enrichCandidates,
  analyzeMoveHeuristics,
  type MoveBadgeId,
} from '@/lib/chess/moveInsights';
import {
  normalizeFen4,
  type IndexedOpponentSample,
} from '@/lib/chess/opponentScout';
import { ClassificationIcon } from '@/components/icons/MoveClassificationIcons';
import { SanMoveFigurine } from '@/components/icons/ChessPieceIcons';

interface ChessbookBuilderPanelProps {
  mode?: 'builder' | 'comments' | 'info';
  repertoire: Repertoire;
  dag: RepertoireDAG;
  currentFen: string;
  moveHistory: RepertoireEdge[];
  currentMoveIndex: number;
  engineEval?: PositionEngineEval | null;
  scoutedOpponent?: IndexedOpponentSample | null;
  onOpenOpponentScout?: () => void;
  onPlayMove: (san: string) => void;
  onJumpToPath: (
    path: Array<{ fromFen: string; toFen: string; san: string; uci: string }>,
    targetFen: string
  ) => void;
  onDeleteMove: (edge: RepertoireEdge) => Promise<void>;
  onPromoteMove: (edge: RepertoireEdge) => Promise<void>;
  onAnnotateMove: (edge: RepertoireEdge, annotation: MoveAnnotation) => Promise<void>;
  onBatchAddMoves: (
    moves: Array<{ fromFen: string; toFen: string; san: string; uci: string }>
  ) => Promise<void>;
  onStartTraining: () => void;
  onOpenPgnModal?: (tab: 'import' | 'export') => void;
  onHoverMove?: (uci: string | null) => void;
}

const NAG_OPTIONS: Array<{ symbol: NAGSymbol; title: string; color: string }> = [
  { symbol: '!', title: tk('Good move'), color: 'text-ink border-ink/40 bg-ink/15' },
  { symbol: '!!', title: tk('Brilliant move'), color: 'text-ink border-ink/40 bg-ink/15' },
  { symbol: '!?', title: tk('Interesting move'), color: 'text-ink border-ink/40 bg-ink/15' },
  { symbol: '?!', title: tk('Dubious move'), color: 'text-ink border-ink/40 bg-ink/15' },
  { symbol: '?', title: tk('Mistake'), color: 'text-warn border-warn/40 bg-warn/15' },
  { symbol: '??', title: tk('Blunder'), color: 'text-loss border-loss/40 bg-loss/15' },
];

function formatCompactGames(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return '0';
  if (n < 1000) return String(Math.round(n));
  if (n < 10000) return `${(n / 1000).toFixed(1)}k`;
  return `${Math.round(n / 1000)}k`;
}

function HeuristicBadgePill({ badgeId, inline = false }: { badgeId: MoveBadgeId | null; inline?: boolean }) {
  const { t } = useI18n();
  if (!badgeId) return null;
  const meta = MOVE_BADGES[badgeId];
  if (!meta) return null;
  return (
    <span
      title={t(meta.description)}
      className={`inline-flex min-w-0 items-center gap-1 rounded-full px-1.5 py-[1px] text-2xs font-bold leading-tight ${inline ? '' : 'shrink-0'}`}
      style={{
        color: meta.color,
        backgroundColor: `${meta.color}1F`,
      }}
    >
      {/* Inline beside the move, the move's own icon already shows the quality: label only. */}
      {!inline && <ClassificationIcon classification={meta.quality} size={11} />}
      <span className="truncate">{t(meta.label)}</span>
    </span>
  );
}

export default function ChessbookBuilderPanel({
  mode = 'builder',
  repertoire,
  dag,
  currentFen,
  moveHistory,
  currentMoveIndex,
  engineEval,
  scoutedOpponent,
  onOpenOpponentScout,
  onPlayMove,
  onJumpToPath,
  onDeleteMove,
  onPromoteMove,
  onAnnotateMove,
  onBatchAddMoves,
  onStartTraining,
  onOpenPgnModal,
  onHoverMove,
}: ChessbookBuilderPanelProps) {
  const { t, num, locale } = useI18n();
  const [targetGames, setTargetGames] = useState<number>(50);
  const [userElo, setUserElo] = useState<number>(DEFAULT_USER_ELO);
  const [selectedEloBucketId, setSelectedEloBucketId] = useState<string | null>(null); // null => My Elo
  const [eloInputDraft, setEloInputDraft] = useState<string>(String(DEFAULT_USER_ELO));
  const [pickerOpen, setPickerOpen] = useState(false);

  const [liveExplorer, setLiveExplorer] = useState<ExplorerResult | null>(null);
  const [isFilling, setIsFilling] = useState(false);
  const [fillMessage, setFillMessage] = useState<string | null>(null);
  const [copiedPgn, setCopiedPgn] = useState(false);

  const pickerRef = useRef<HTMLDivElement>(null);

  const [eloSource, setEloSource] = useState<EloSource>(null);
  const [hasLinkedAccounts, setHasLinkedAccounts] = useState(false);
  const [accountRatings, setAccountRatings] = useState<AccountRating[]>([]);

  const applyAccountRating = React.useCallback((rating: AccountRating) => {
    const elo = Math.min(3200, Math.max(400, rating.rating));
    setSelectedEloBucketId(null);
    setUserElo(elo);
    setEloInputDraft(String(elo));
    setEloSource(rating);
    try {
      localStorage.setItem(USER_ELO_STORAGE_KEY, String(elo));
      localStorage.setItem(ELO_SOURCE_KEY, JSON.stringify(rating));
    } catch {}
  }, []);

  /** Takes "My Elo" from the linked accounts (Settings → accounts), unless the user typed one. */
  const syncEloFromAccounts = React.useCallback(async (force: boolean) => {
    const accounts = linkedAccounts();
    setHasLinkedAccounts(accounts.length > 0);
    let stored: EloSource = null;
    try {
      const raw = localStorage.getItem(ELO_SOURCE_KEY);
      stored = raw === 'manual' ? 'manual' : raw ? (JSON.parse(raw) as AccountRating) : null;
    } catch {}
    setEloSource(stored);
    if (accounts.length === 0) {
      setAccountRatings([]);
      return;
    }
    const ratings = (await Promise.all(accounts.map((a) => fetchAccountRatings(a.platform, a.username)))).flat();
    setAccountRatings(ratings);
    if (stored === 'manual' && !force) return;
    const savedMatch =
      stored && stored !== 'manual' && !force
        ? ratings.find(
            (r) =>
              r.platform === stored.platform &&
              r.username.toLowerCase() === stored.username.toLowerCase() &&
              r.speed === stored.speed
          )
        : undefined;
    const chosen = savedMatch ?? pickMyRating(ratings);
    if (!chosen) return;
    applyAccountRating(chosen);
  }, [applyAccountRating]);

  useEffect(() => {
    syncEloFromAccounts(false);
  }, [syncEloFromAccounts]);

  // Hydrate persisted user Elo
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const saved = Number(localStorage.getItem(USER_ELO_STORAGE_KEY));
      if (Number.isFinite(saved) && saved >= 300 && saved <= 3500) {
        setUserElo(Math.round(saved));
        setEloInputDraft(String(Math.round(saved)));
      }
    } catch {}
  }, []);

  // Close Elo source dropdown on outside click
  useEffect(() => {
    if (!pickerOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!pickerRef.current?.contains(e.target as Node)) {
        setPickerOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [pickerOpen]);

  const groupedAccountRatings = useMemo(() => {
    const groups = new Map<
      string,
      { platform: RatingPlatform; username: string; ratings: AccountRating[] }
    >();
    for (const r of accountRatings) {
      if (r.speed !== 'rapid' && r.speed !== 'blitz') continue;
      const key = `${r.platform}:${r.username.toLowerCase()}`;
      const existing = groups.get(key);
      if (existing) {
        existing.ratings.push(r);
      } else {
        groups.set(key, { platform: r.platform, username: r.username, ratings: [r] });
      }
    }
    for (const g of groups.values()) {
      g.ratings.sort((a, b) => (a.speed === 'rapid' ? -1 : 1) - (b.speed === 'rapid' ? -1 : 1));
    }
    return Array.from(groups.values());
  }, [accountRatings]);

  const activeBucket = useMemo(() => {
    if (!selectedEloBucketId) return null;
    return ELO_RANGES.find((b) => b.id === selectedEloBucketId) ?? null;
  }, [selectedEloBucketId]);

  const effectiveElo = activeBucket
    ? Math.round((activeBucket.minElo + activeBucket.maxElo) / 2)
    : userElo;

  const ratingBracket = activeBucket
    ? activeBucket.chessbookBracket
    : eloToChessbookBracket(userElo);

  const lichessRatings = useMemo(() => {
    if (activeBucket) return activeBucket.lichessRatings;
    const closest = ELO_RANGES.reduce((best, cur) => {
      const midA = (best.minElo + best.maxElo) / 2;
      const midB = (cur.minElo + cur.maxElo) / 2;
      return Math.abs(midB - userElo) < Math.abs(midA - userElo) ? cur : best;
    }, ELO_RANGES[3]);
    return closest.lichessRatings;
  }, [activeBucket, userElo]);

  // Active move edge (for Comments & Info views)
  const activeEdge =
    currentMoveIndex >= 0 && currentMoveIndex < moveHistory.length
      ? moveHistory[currentMoveIndex]
      : null;

  const [commentDraft, setCommentDraft] = useState('');
  const [savingComment, setSavingComment] = useState(false);

  useEffect(() => {
    setCommentDraft(localizeComment(activeEdge?.annotation?.comment, locale) ?? '');
  }, [activeEdge, locale]);

  // Fetch optional live Lichess community stats when token is present (falls back cleanly to built-in book)
  useEffect(() => {
    let cancelled = false;
    setLiveExplorer(null);

    const token = getSavedLichessToken();
    if (!token) return;

    queryExplorer(currentFen, { ratings: lichessRatings })
      .then((res) => {
        if (!cancelled && res.moves?.length > 0) {
          setLiveExplorer(res);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [currentFen, lichessRatings]);

  // Recompute coverage report whenever DAG, targetGames, or Elo bracket changes
  const bookVersion = useOpeningBook();
  const coverage = useMemo(() => {
    return computeRepertoireCoverage(
      dag,
      repertoire.id,
      repertoire.color,
      targetGames,
      ratingBracket
    );
  }, [dag, repertoire.id, repertoire.color, targetGames, ratingBracket, bookVersion]);

  const currentNodeId = fenToNodeId(currentFen);
  const currentIncidence = coverage.nodeIncidenceMap.get(currentNodeId) ?? 0; // 0 = unknown

  const { turnColor, moveNumber } = useMemo(() => {
    try {
      const c = new Chess(currentFen);
      return {
        turnColor: (c.turn() === 'w' ? 'white' : 'black') as 'white' | 'black',
        moveNumber: c.moveNumber(),
      };
    } catch {
      return { turnColor: 'white' as const, moveNumber: 1 };
    }
  }, [currentFen]);

  const isMyTurn = turnColor === repertoire.color;
  const openingInfo = useMemo(() => lookupOpeningByFen(currentFen), [currentFen]);
  const resolvedOpening = useMemo(() => {
    if (openingInfo) return openingInfo;
    if (liveExplorer?.opening) return liveExplorer.opening;
    if (repertoire.name) return { name: repertoire.name };
    return null;
  }, [openingInfo, liveExplorer, repertoire.name]);

  const baseCandidates = useMemo(() => {
    return rankPositionMoves(
      currentFen,
      currentIncidence,
      repertoire.color,
      dag,
      repertoire.id,
      liveExplorer,
      ratingBracket,
      engineEval
    );
  }, [currentFen, currentIncidence, repertoire.color, dag, repertoire.id, liveExplorer, ratingBracket, engineEval, bookVersion]);

  const candidateMoves = useMemo(() => {
    return enrichCandidates(
      baseCandidates,
      currentFen,
      effectiveElo,
      dag,
      repertoire.id,
      repertoire.color,
      engineEval,
      liveExplorer
    );
  }, [
    baseCandidates,
    currentFen,
    effectiveElo,
    dag,
    repertoire.id,
    repertoire.color,
    engineEval,
    liveExplorer,
  ]);

  const middlegamePlans = useMemo(() => {
    return generateMiddlegamePlans(currentFen, repertoire.color, t);
  }, [currentFen, repertoire.color, t]);

  // Coach suggestion drawn from the user's own imported games
  const personalGameNovelty = useMemo(() => {
    if (typeof window === 'undefined' || isMyTurn) return null;
    try {
      const raw = localStorage.getItem('cc_imported_games');
      if (!raw) return null;
      const games = JSON.parse(raw) as ImportedGame[];
      if (!Array.isArray(games) || games.length === 0) return null;

      const targetKey = normalizeFen4(currentFen);
      const savedSans = new Set(
        dag.getEdgesFrom(currentNodeId, repertoire.id).map((e) => e.san)
      );
      const oppCounts = new Map<string, { san: string; uci: string; count: number }>();

      for (const g of games.slice(0, 40)) {
        if (!g.pgn) continue;
        const c = new Chess();
        try {
          c.loadPgn(g.pgn);
        } catch {
          continue;
        }
        const hist = c.history({ verbose: true });
        for (const mv of hist) {
          if (normalizeFen4(mv.before) === targetKey && !savedSans.has(mv.san)) {
            const cur = oppCounts.get(mv.san) ?? {
              san: mv.san,
              uci: `${mv.from}${mv.to}${mv.promotion || ''}`,
              count: 0,
            };
            cur.count++;
            oppCounts.set(mv.san, cur);
            break;
          }
        }
      }

      const sorted = Array.from(oppCounts.values()).sort((a, b) => b.count - a.count);
      return sorted[0] ?? null;
    } catch {
      return null;
    }
  }, [currentFen, isMyTurn, dag, currentNodeId, repertoire.id]);

  const handleSaveUserElo = (nextElo: number) => {
    const clamped = Math.min(3200, Math.max(400, Math.round(nextElo)));
    setUserElo(clamped);
    setEloInputDraft(String(clamped));
    setSelectedEloBucketId(null);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(USER_ELO_STORAGE_KEY, String(clamped));
        localStorage.setItem(ELO_SOURCE_KEY, 'manual');
      } catch {}
    }
    setEloSource('manual');
  };

  const handleJumpToGap = (gap: RepertoireGap) => {
    onJumpToPath(gap.movePath, gap.fen);
  };

  const handleAutoFillGaps = async () => {
    setIsFilling(true);
    setFillMessage(null);
    try {
      const moves = computeAutoFillMoves(
        dag,
        repertoire.id,
        repertoire.color,
        targetGames,
        ratingBracket,
        18
      );
      if (moves.length === 0) {
        setFillMessage(coverage.biggestGap ? t('No gap has game data to choose a move from.') : t('No gaps left at this target depth.'));
      } else {
        await onBatchAddMoves(moves);
        setFillMessage(t('Added {n} moves to the biggest gaps.', { n: moves.length }));
      }
    } finally {
      setIsFilling(false);
      setTimeout(() => setFillMessage(null), 3500);
    }
  };

  const handleSaveComment = async () => {
    if (!activeEdge) return;
    setSavingComment(true);
    try {
      await onAnnotateMove(activeEdge, {
        ...activeEdge.annotation,
        comment: commentDraft.trim(),
      });
    } finally {
      setSavingComment(false);
    }
  };

  const handleToggleNag = async (nag: NAGSymbol) => {
    if (!activeEdge) return;
    const nextNag = activeEdge.annotation?.nag === nag ? undefined : nag;
    await onAnnotateMove(activeEdge, {
      ...activeEdge.annotation,
      nag: nextNag,
    });
  };

  const handleGenerateCoachNote = () => {
    if (!activeEdge) return;
    // Analyze from parent FEN of activeEdge
    const parentNode = dag.getNode(activeEdge.fromNodeId);
    const parentFen = parentNode?.fen ?? currentFen;
    const analysis = analyzeMoveHeuristics({
      fen: parentFen,
      sanOrUci: activeEdge.san,
      rankIndex: activeEdge.sortOrder ?? 0,
    });
    const opening = lookupOpeningByFen(currentFen);
    const prefix = opening ? `[${opening.name}] ` : '';
    setCommentDraft(`${prefix}${t(analysis.insightTitle)}: ${t(analysis.coachDescription, analysis.coachParams)}`);
  };

  const handleCopyPgn = async () => {
    const pgn = dag.exportToPgn(repertoire);
    try {
      await navigator.clipboard.writeText(pgn);
      setCopiedPgn(true);
      setTimeout(() => setCopiedPgn(false), 2000);
    } catch {}
  };

  const handleDownloadPgn = () => {
    const pgn = dag.exportToPgn(repertoire);
    const blob = new Blob([pgn], { type: 'application/x-chess-pgn' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${repertoire.name.replace(/[^a-z0-9-_]+/gi, '_').toLowerCase()}.pgn`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // =========================================================================
  // MODE: COMMENTS TAB (Coach Insights, Strategic Plans & Move Annotations)
  // =========================================================================
  if (mode === 'comments') {
    return (
      <div className="flex flex-col gap-3.5 text-fg">
        {activeEdge ? (
          <div className="rounded-xl border border-fg/10 bg-canvas/80 p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              {(() => {
                const parentFen = dag.getNode(activeEdge.fromNodeId)?.fen ?? '';
                const [, turn = 'w', , , , full = '1'] = parentFen.split(' ');
                return (
                  <MoveAnnotationPicker
                    moveLabel={turn === 'w' ? `${full}.` : `${full}…`}
                    san={activeEdge.san}
                    color={turn === 'w' ? 'white' : 'black'}
                    mark={activeEdge.annotation?.mark}
                    hasComment={!!activeEdge.annotation?.comment}
                    onPick={(m) =>
                      void onAnnotateMove(activeEdge, {
                        ...activeEdge.annotation,
                        mark: toggleMark(activeEdge.annotation?.mark, m),
                      })
                    }
                  />
                );
              })()}
              <button
                type="button"
                onClick={handleGenerateCoachNote}
                className="inline-flex items-center gap-1 rounded-lg bg-ink/15 hover:bg-ink/25 border border-ink/35 px-2 py-1 text-2xs font-bold text-ink cursor-pointer"
                title={t('Generate strategic explanation for this move')}
              >
                <Sparkles className="h-3 w-3" />
                <span>{t('Auto-Explain')}</span>
              </button>
            </div>

            {/* NAG Quality Symbols */}
            <div className="flex flex-wrap gap-1">
              {NAG_OPTIONS.map((opt) => {
                const active = activeEdge.annotation?.nag === opt.symbol;
                return (
                  <button
                    key={opt.symbol}
                    type="button"
                    onClick={() => handleToggleNag(opt.symbol)}
                    title={t(opt.title)}
                    className={`rounded-md border px-2 py-0.5 font-mono text-xs font-extrabold transition cursor-pointer ${
                      active
                        ? opt.color
                        : 'border-fg/10 bg-fg/5 text-fg-2 hover:text-fg'
                    }`}
                  >
                    {opt.symbol}
                  </button>
                );
              })}
            </div>

            <textarea
              rows={4}
              value={commentDraft}
              onChange={(e) => setCommentDraft(e.target.value)}
              placeholder={t('Write ideas, key squares, tactical plans, or click Auto-Explain...')}
              className="w-full rounded-xl border border-fg/10 bg-surface p-2.5 text-xs text-fg placeholder-fg-3 outline-none focus:border-ink/70 resize-none leading-relaxed"
            />

            <button
              type="button"
              onClick={handleSaveComment}
              disabled={savingComment}
              className="w-full rounded-xl bg-ink hover:bg-ink py-2 text-xs font-extrabold text-on-ink transition-colors cursor-pointer"
            >
              {savingComment ? t('Saving comment…') : t('Save note')}
            </button>
          </div>
        ) : (
          <div className="rounded-xl border border-fg/10 bg-canvas/80 p-4 text-center text-xs text-fg-2">
            {t('Select or play a move on the board to add annotations and NAG symbols.')}
          </div>
        )}

        {/* Strategic Plans */}
        <div className="rounded-xl border border-ink/20 bg-ink/[0.05] p-3.5 space-y-2">
          <div className="flex items-center gap-1.5 text-2xs font-extrabold text-ink">
            <Lightbulb className="h-3.5 w-3.5" />
            <span>{repertoire.color === 'white' ? t('Middlegame plans for White') : t('Middlegame plans for Black')}</span>
          </div>
          <ul className="space-y-1.5">
            {middlegamePlans.map((plan, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2 text-xs text-fg leading-snug"
              >
                <Sparkles className="h-3 w-3 text-ink shrink-0 mt-0.5" />
                <span>{plan}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    );
  }

  // =========================================================================
  // MODE: INFORMATION TAB (Repertoire Stats, Line Actions, PGN Export)
  // =========================================================================
  if (mode === 'info') {
    const repEdges = dag.getAllEdges(repertoire.id);
    return (
      <div className="flex flex-col gap-3.5 text-fg">
        <div className="rounded-xl border border-fg/10 bg-canvas/80 p-3.5 space-y-3">
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4 text-ink shrink-0" />
            <div>
              <h3 className="text-sm font-extrabold text-fg">{repertoire.name}</h3>
              <p className="text-2xs text-fg-2 capitalize">
                {repertoire.color === 'white' ? t('Playing White') : t('Playing Black')}: {openingInfo ? `${openingInfo.eco} ${openingInfo.name}` : t('Opening study')}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-1">
            <div className="rounded-lg bg-fg/[0.04] p-2 text-center">
              <span className="block text-2xs text-fg-2 font-bold">
                {t('Moves')}
              </span>
              <span className="text-sm font-black text-fg tabular-nums">
                {repEdges.length}
              </span>
            </div>
            <div className="rounded-lg bg-fg/[0.04] p-2 text-center">
              <span className="block text-2xs text-fg-2 font-bold">
                {t('Coverage')}
              </span>
              <span className="text-sm font-black text-win tabular-nums" title={coverageTitle(coverage, t)}>
                {formatCoverage(coverage)}
              </span>
            </div>
            <div className="rounded-lg bg-fg/[0.04] p-2 text-center">
              <span className="block text-2xs text-fg-2 font-bold">
                {t('Gaps Left')}
              </span>
              <span className="text-sm font-black text-ink tabular-nums">
                {coverage.gaps.length}
              </span>
            </div>
          </div>
        </div>

        <LineConceptsCard fen={currentFen} opening={resolvedOpening} defaultOpen={false} />

        {/* Active Edge Quick Actions */}
        {activeEdge && (
          <div className="rounded-xl border border-fg/10 bg-canvas/80 p-3 space-y-2">
            <p className="text-2xs font-bold text-fg-2">
              Current Move: <span className="text-fg font-mono">{activeEdge.san}</span>
            </p>
            <div className="flex items-center gap-2">
              {activeEdge.sortOrder > 0 && (
                <button
                  type="button"
                  onClick={() => onPromoteMove(activeEdge)}
                  className="flex-1 flex items-center justify-center gap-1 rounded-lg bg-ink/15 border border-ink/30 py-1.5 text-xs font-bold text-ink hover:bg-ink/25 cursor-pointer"
                >
                  <Star className="h-3.5 w-3.5" />
                  <span>{t('Make Main Line')}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onDeleteMove(activeEdge)}
                className="flex-1 flex items-center justify-center gap-1 rounded-lg bg-loss/15 border border-loss/30 py-1.5 text-xs font-bold text-loss hover:bg-loss/25 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{t('Delete Line')}</span>
              </button>
            </div>
          </div>
        )}

        {/* Import / Export PGN */}
        <div className="space-y-2">
          {onOpenPgnModal && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenPgnModal('import')}
                className="flex-1 flex items-center justify-center gap-1.5 rounded-xl border border-ink/30 bg-ink/10 hover:bg-ink/20 px-3 py-2 text-xs font-bold text-ink transition-colors cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>{t('Import PGN')}</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenPgnModal('export')}
                className="flex-1 flex items-center justify-center gap-1.5 rounded-xl border border-win/30 bg-win/10 hover:bg-win/20 px-3 py-2 text-xs font-bold text-win transition-colors cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{t('Export Options')}</span>
              </button>
            </div>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyPgn}
              className="flex-1 flex items-center justify-center gap-1.5 rounded-xl border border-fg/10 bg-fg/5 hover:bg-fg/10 px-3 py-2 text-xs font-semibold text-fg transition-colors cursor-pointer"
            >
              {copiedPgn ? (
                <Check className="h-3.5 w-3.5 text-win" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>{copiedPgn ? t('PGN copied!') : t('Copy PGN')}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadPgn}
              className="flex-1 flex items-center justify-center gap-1.5 rounded-xl border border-fg/10 bg-fg/5 hover:bg-fg/10 px-3 py-2 text-xs font-semibold text-fg transition-colors cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{t('Export .pgn')}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // MODE: BUILDER TAB (most played moves + source picker)
  // =========================================================================
  const myEloLabel = t('My Elo ({elo})', { elo: num(userElo) });
  const activePickerLabel = activeBucket
    ? t('{range} Elo', { range: activeBucket.label })
    : myEloLabel;
  const userEloRange = buildUserEloRange(userElo);

  const builderHeadline = isMyTurn
    ? moveNumber === 1 && turnColor === 'white'
      ? t('How would you like to start the game?')
      : t('What do you play against this move?')
    : t('Prepare against the most likely move at your Elo');

  return (
    <div className="flex flex-col gap-3 text-fg">
      {/* 1. Context headline */}
      <div className="space-y-2">
        <p className="text-xs font-bold text-fg px-0.5">{builderHeadline}</p>

        {/* BuilderSourcePicker Card ("My Elo (1,800)" + Elo Bucket Selector + Opponent Link) */}
        <div ref={pickerRef} className="relative">
          <button
            type="button"
            onClick={() => setPickerOpen((o) => !o)}
            className="w-full flex items-center gap-2.5 rounded-xl border border-ink/30 bg-surface hover:border-ink/55 px-3 py-2 text-left transition-colors cursor-pointer"
          >
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-ink/15 text-ink shrink-0">
              <BarChart3 className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <span className="block text-xs font-bold text-fg truncate tabular-nums">
                {activePickerLabel}
              </span>
              {!scoutedOpponent && !activeBucket && eloSource && eloSource !== 'manual' && (
                <span className="block truncate text-2xs text-fg-3">
                  {eloSource.platform === 'lichess' ? 'Lichess' : 'Chess.com'} · {eloSource.username} · {t(eloSource.speed === 'blitz' ? 'Blitz' : eloSource.speed === 'rapid' ? 'Rapid' : 'Bullet')}
                </span>
              )}
              {scoutedOpponent && (
                <span className="block text-2xs text-ink/90 truncate">
                  {t('Scouting: {name}', { name: scoutedOpponent.opponent.username })}
                </span>
              )}
            </div>
            <ChevronDown
              className={`h-4 w-4 text-fg-2 transition-transform ${
                pickerOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {pickerOpen && (
            <div className="absolute left-0 right-0 top-full mt-1.5 z-40 rounded-xl border border-fg/15 bg-raised p-3 shadow-2xl space-y-3">
              {/* My Elo Card */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-2xs font-bold text-fg-2">
                  <span>{t('Against an Elo range')}</span>
                  <span className="text-ink font-mono">
                    {userEloRange.label}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedEloBucketId(null);
                      setPickerOpen(false);
                    }}
                    className={`flex-1 min-w-0 flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-bold cursor-pointer ${
                      !selectedEloBucketId
                        ? 'border-ink bg-ink/15 text-ink'
                        : 'border-fg/10 bg-fg/5 text-fg hover:bg-fg/10'
                    }`}
                  >
                    <span className="truncate">{myEloLabel}</span>
                    {!selectedEloBucketId && <Check className="h-3.5 w-3.5 text-ink shrink-0" />}
                  </button>
                  <input
                    type="number"
                    min={400}
                    max={3200}
                    step={50}
                    value={eloInputDraft}
                    onChange={(e) => setEloInputDraft(e.target.value)}
                    onBlur={() => handleSaveUserElo(Number(eloInputDraft) || DEFAULT_USER_ELO)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        handleSaveUserElo(Number(eloInputDraft) || DEFAULT_USER_ELO);
                      }
                    }}
                    aria-label={t('Set your Elo')}
                    className="w-20 shrink-0 rounded-lg border border-fg/15 bg-canvas px-2 py-1.5 text-xs font-mono text-fg text-center outline-none focus:border-ink"
                  />
                </div>
                <p className="flex items-center justify-between gap-2 text-2xs text-fg-3">
                  <span className="min-w-0 truncate">
                    {eloSource && eloSource !== 'manual'
                      ? t('From {platform} · {name} · {speed}', {
                          platform: eloSource.platform === 'lichess' ? 'Lichess' : 'Chess.com',
                          name: eloSource.username,
                          speed: t(eloSource.speed === 'blitz' ? 'Blitz' : eloSource.speed === 'rapid' ? 'Rapid' : 'Bullet'),
                        })
                      : eloSource === 'manual'
                        ? t('Set by hand')
                        : t('Link an account in Settings to use its rating.')}
                  </span>
                  {eloSource === 'manual' && hasLinkedAccounts && (
                    <button type="button" onClick={() => syncEloFromAccounts(true)} className="shrink-0 font-semibold text-ink hover:underline">
                      {t('Use my account rating')}
                    </button>
                  )}
                </p>

                {groupedAccountRatings.length > 0 && (
                  <div className="space-y-1.5 rounded-lg border border-fg/10 bg-canvas/50 p-2">
                    {groupedAccountRatings.map((group) => (
                      <div
                        key={`${group.platform}:${group.username.toLowerCase()}`}
                        className="space-y-1"
                      >
                        <div className="truncate text-2xs font-semibold text-fg-2">
                          {group.platform === 'lichess' ? 'Lichess' : 'Chess.com'} · {group.username}
                        </div>
                        <div className="grid grid-cols-2 gap-1">
                          {group.ratings.map((r) => {
                            const isActive =
                              !selectedEloBucketId &&
                              eloSource !== null &&
                              eloSource !== 'manual' &&
                              eloSource.platform === r.platform &&
                              eloSource.username.toLowerCase() === r.username.toLowerCase() &&
                              eloSource.speed === r.speed;
                            return (
                              <button
                                key={`${r.platform}:${r.username}:${r.speed}`}
                                type="button"
                                onClick={() => applyAccountRating(r)}
                                className={`flex items-center justify-between gap-1 rounded-md border px-2 py-1 text-2xs font-bold tabular-nums transition-colors cursor-pointer ${
                                  isActive
                                    ? 'border-ink bg-ink/20 text-ink'
                                    : 'border-fg/10 bg-fg/[0.04] text-fg-2 hover:bg-fg/10 hover:text-fg'
                                }`}
                              >
                                <span>{t(r.speed === 'blitz' ? 'Blitz' : 'Rapid')}</span>
                                <span>{num(r.rating)}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Rating range grid */}
              <div className="grid grid-cols-3 gap-1.5">
                {ELO_RANGES.map((b) => {
                  const isSel = selectedEloBucketId === b.id;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        setSelectedEloBucketId(b.id);
                        setPickerOpen(false);
                      }}
                      className={`rounded-lg border py-1.5 px-1.5 text-2xs font-bold tabular-nums transition-colors cursor-pointer ${
                        isSel
                          ? 'border-ink bg-ink/20 text-ink'
                          : 'border-fg/10 bg-fg/[0.04] text-fg hover:bg-fg/10'
                      }`}
                    >
                      {b.label}
                    </button>
                  );
                })}
              </div>

              {/* Opponent Scout shortcut */}
              {onOpenOpponentScout && (
                <button
                  type="button"
                  onClick={() => {
                    setPickerOpen(false);
                    onOpenOpponentScout();
                  }}
                  className="w-full flex items-center justify-between rounded-lg border border-ink/30 bg-ink/10 hover:bg-ink/20 px-3 py-2 text-xs font-bold text-ink transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <UserSearch className="h-3.5 w-3.5 text-ink" />
                    <span>
                      {scoutedOpponent
                        ? t('See the moves {name} plays', { name: scoutedOpponent.opponent.username })
                        : t('Prepare against a specific opponent')}
                    </span>
                  </span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 2. Coach suggestion banner */}
      {personalGameNovelty && (
        <button
          type="button"
          onMouseEnter={() => onHoverMove?.(personalGameNovelty.uci)}
          onMouseLeave={() => onHoverMove?.(null)}
          onClick={() => {
            onHoverMove?.(null);
            onPlayMove(personalGameNovelty.san);
          }}
          className="w-full flex items-center justify-between gap-2 rounded-xl border border-ink/35 hover:border-ink/60 px-3 py-2 text-left transition cursor-pointer"
        >
          <div className="min-w-0">
            <span className="block text-2xs font-bold text-ink">
              {t('Prepare for this move (from your games)')}
            </span>
            <div className="flex items-center gap-2 mt-0.5 text-xs">
              <span className="font-mono font-extrabold text-fg">
                {personalGameNovelty.san}
              </span>
              <span className="text-fg-2">
                Seen in <strong className="text-ink">{personalGameNovelty.count}</strong> game
                {personalGameNovelty.count > 1 ? 's' : ''}
              </span>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-extrabold text-ink shrink-0">
            <Plus className="h-3.5 w-3.5" /> Add
          </span>
        </button>
      )}

      {/* 3. Candidate moves table */}
      <div className="rounded-xl border border-fg/10 bg-canvas/80 overflow-hidden">
        {isMyTurn ? (
          /* USER TURN: Move | Played % | Eval | Winrate */
          <div className="grid grid-cols-[minmax(0,1fr)_56px_46px_84px] gap-1 px-2.5 py-2 border-b border-fg/[0.06] text-2xs font-bold text-fg-2 bg-fg/[0.02]">
            <span>{t('Move')}</span>
            <span className="text-center">{t('Played %')}</span>
            <span className="text-center">{t('Eval')}</span>
            <span className="text-center">{t('Winrate')}</span>
          </div>
        ) : (
          /* OPPONENT TURN: Move | Games | Probability | Coverage  */
          <div className="grid grid-cols-[minmax(0,1fr)_58px_54px_48px] sm:grid-cols-[minmax(0,1fr)_64px_62px_58px] gap-1 px-2.5 py-2 border-b border-fg/[0.06] text-2xs font-bold text-fg-2 bg-fg/[0.02]">
            <span>{t('Move')}</span>
            <span className="text-left">{t('Games')}</span>
            <span className="text-left text-ink truncate" title={t('Share of the listed moves, by games at the selected rating')}>{t('Prob.')}</span>
            <span className="text-left truncate">{t('Cov.')}</span>
          </div>
        )}

        <div className="divide-y divide-fg/[0.05] max-h-[300px] overflow-y-auto">
          {candidateMoves.map((m) => {
            const openingOrInsight = m.openingLabel || t(m.heuristic.insightTitle);
            const evalText =
              m.mate !== undefined && m.mate !== null && m.mate !== 0
                ? `${m.mate > 0 ? '+' : '-'}M${Math.abs(m.mate)}`
                : m.evalCp !== undefined
                ? `${m.evalCp > 0 ? '+' : ''}${(m.evalCp / 100).toFixed(1)}`
                : '-';

            if (!isMyTurn) {
              return (
                <div
                  key={m.san}
                  onMouseEnter={() => onHoverMove?.(m.uci)}
                  onMouseLeave={() => onHoverMove?.(null)}
                  onClick={() => {
                    onHoverMove?.(null);
                    onPlayMove(m.san);
                  }}
                  className="grid grid-cols-[minmax(0,1fr)_58px_54px_48px] sm:grid-cols-[minmax(0,1fr)_64px_62px_58px] gap-1 items-center px-2.5 py-2 text-xs hover:bg-fg/[0.05] transition-colors cursor-pointer"
                >
                  {/* Col 1: Move + Quality Icon + BOOK pill + Opening/Insight + Heuristic Badge */}
                  <div className="min-w-0 space-y-0.5 pr-1">
                    <div className="flex items-center gap-1 min-w-0">
                      <span className="font-extrabold text-sm text-fg shrink-0">
                        <SanMoveFigurine san={m.san} color={turnColor} size={19} />
                      </span>
                      {/* A theory move shows the book icon only, in place of the quality icon (no extra BOOK label). */}
                      {m.isBookMove ? (
                        <span className="inline-flex shrink-0" title={m.ecoCode ? `${m.ecoCode} ${m.openingLabel || ''}` : t('Named opening (ECO) move')}>
                          <ClassificationIcon classification="book" size={19} />
                        </span>
                      ) : (
                        m.heuristic.quality && <ClassificationIcon classification={m.heuristic.quality} size={19} />
                      )}
                      {m.heuristic.badge && <HeuristicBadgePill badgeId={m.heuristic.badge} inline />}
                    </div>
                    <p className="text-2xs text-fg-2 truncate leading-tight">
                      {m.ecoCode && m.openingLabel ? `${m.ecoCode} · ${m.openingLabel}` : openingOrInsight}
                    </p>
                  </div>

                  {/* Col 2: Games % + compact count + bar */}
                  <div className="min-w-0 space-y-1">
                    <div className="text-2xs font-bold text-fg tabular-nums whitespace-nowrap">
                      {m.totalGames > 0 ? (
                        <>
                          {m.playRatePct.toFixed(1).replace(/\.0$/, '')}%{' '}
                          <span className="text-2xs text-fg-3 font-normal">
                            ({formatCompactGames(m.totalGames)})
                          </span>
                        </>
                      ) : (
                        <span className="text-fg-3 font-normal">—</span>
                      )}
                    </div>
                    <div className="h-1 w-full rounded-full bg-fg/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-fg-3"
                        style={{ width: `${Math.min(100, m.playRatePct)}%` }}
                      />
                    </div>
                  </div>

                  {/* Col 3: Human Probability % + amber bar */}
                  <div className="min-w-0 space-y-1">
                    <div className="text-2xs font-bold text-ink tabular-nums whitespace-nowrap">
                      {m.humanProbabilityPct !== null
                        ? `${m.humanProbabilityPct.toFixed(1).replace(/\.0$/, '')}%`
                        : '—'}
                    </div>
                    <div className="h-1 w-full rounded-full bg-fg/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-ink"
                        style={{ width: `${Math.min(100, m.humanProbabilityPct ?? 0)}%` }}
                      />
                    </div>
                  </div>

                  {/* Col 4: Subtree Coverage % + bar */}
                  <div className="min-w-0 space-y-1">
                    <div
                      className={`text-2xs font-bold tabular-nums whitespace-nowrap ${
                        m.replyCoverageState === 'ready'
                          ? 'text-win'
                          : m.replyCoverageState === 'partial'
                          ? 'text-fg'
                          : 'text-fg-3'
                      }`}
                    >
                      {m.replyCoveragePct !== null ? `${m.replyCoveragePct}%` : m.replyCoverageState === 'none' ? '0%' : '—'}
                    </div>
                    <div className="h-1 w-full rounded-full bg-fg/10 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          m.replyCoverageState === 'ready'
                            ? 'bg-win'
                            : 'bg-fg'
                        }`}
                        style={{ width: `${m.replyCoveragePct ?? 0}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            }

            // USER TURN ROW
            return (
              <div
                key={m.san}
                onMouseEnter={() => onHoverMove?.(m.uci)}
                onMouseLeave={() => onHoverMove?.(null)}
                onClick={() => {
                  onHoverMove?.(null);
                  onPlayMove(m.san);
                }}
                className={`grid grid-cols-[minmax(0,1fr)_56px_46px_84px] gap-1 items-center px-2.5 py-2 text-xs transition-colors cursor-pointer ${
                  m.isSavedInRepertoire
                    ? 'bg-win/[0.08] hover:bg-win/[0.15]'
                    : 'hover:bg-fg/[0.05]'
                }`}
              >
                {/* Col 1: Move + Quality + BOOK pill + Insight/Badge + Saved/Actions */}
                <div className="min-w-0 space-y-0.5 pr-1">
                  <div className="flex items-center gap-1 min-w-0">
                    <span
                      className={`font-extrabold text-sm shrink-0 ${
                        m.isMainLineInRepertoire
                          ? 'text-ink'
                          : m.isSavedInRepertoire
                          ? 'text-win'
                          : 'text-fg'
                      }`}
                    >
                      <SanMoveFigurine san={m.san} color={turnColor} size={19} />
                    </span>
                    {/* A theory move shows the book icon only, in place of the quality icon (no extra BOOK label). */}
                    {m.isBookMove ? (
                      <span className="inline-flex shrink-0" title={m.ecoCode ? `${m.ecoCode} ${m.openingLabel || ''}` : t('Theory move (ECO)')}>
                        <ClassificationIcon classification="book" size={19} />
                      </span>
                    ) : (
                      m.heuristic.quality && <ClassificationIcon classification={m.heuristic.quality} size={19} />
                    )}
                    {m.heuristic.badge && <HeuristicBadgePill badgeId={m.heuristic.badge} inline />}
                    {m.isSavedInRepertoire && m.savedEdge && (
                      <div className="ml-auto flex items-center gap-0.5 shrink-0">
                        {!m.isMainLineInRepertoire && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onPromoteMove(m.savedEdge!);
                            }}
                            className="p-0.5 rounded hover:bg-ink/20 text-ink"
                            title={t('Promote to Main Line')}
                          >
                            <Star className="h-3 w-3" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteMove(m.savedEdge!);
                          }}
                          className="p-0.5 rounded hover:bg-loss/20 text-loss"
                          title={t('Delete move')}
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    )}
                  </div>
                  <p className="text-2xs text-fg-2 truncate leading-tight">
                    {m.ecoCode && m.openingLabel ? `${m.ecoCode} · ${m.openingLabel}` : openingOrInsight}
                  </p>
                </div>

                {/* Col 2: Played % */}
                <div className="text-center font-mono text-2xs text-fg tabular-nums">
                  {m.playRatePct > 0 ? `${Math.round(m.playRatePct)}%` : '—'}
                </div>

                {/* Col 3: Eval Pill */}
                <div className="flex justify-center">
                  <span
                    className={`rounded px-1.5 py-0.5 font-mono text-2xs font-bold ${
                      evalText === '-'
                        ? 'text-fg-3'
                        : (m.evalCp ?? 0) >= 0
                        ? 'bg-win/15 text-win'
                        : 'bg-loss/15 text-loss'
                    }`}
                  >
                    {evalText}
                  </span>
                </div>

                {/* Col 4: White / Draw / Black Winrate Bar */}
                {m.totalGames === 0 ? (
                  <div className="text-center font-mono text-2xs text-fg-3" title={t('No games in the database for this move')}>—</div>
                ) : (
                <div className="flex flex-col gap-0.5 px-0.5">
                  <div className="h-2 w-full rounded overflow-hidden flex border border-line bg-sunken">
                    <div
                      className="bg-side-w h-full"
                      style={{ width: `${m.whiteWinPct}%` }}
                    />
                    <div
                      className="bg-draw h-full"
                      style={{ width: `${m.drawPct}%` }}
                    />
                    <div
                      className="bg-side-b h-full"
                      style={{ width: `${m.blackWinPct}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-2xs font-mono text-fg-2">
                    <span>{Math.round(m.whiteWinPct)}%</span>
                    <span>{Math.round(m.blackWinPct)}%</span>
                  </div>
                </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Attack & Defense Concepts for White & Black */}
      <LineConceptsCard fen={currentFen} opening={resolvedOpening} defaultOpen={true} />

      {/* 4. Compact Chessbook Coverage & Auto-Fill Footer */}
      <div className="rounded-xl border border-fg/10 bg-canvas/90 p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Coach3DIcon className="h-4 w-4 shrink-0" />
            <span className="text-2xs font-extrabold text-fg">
              {t('Coverage:')}{' '}
              <span className="text-win" title={coverageTitle(coverage, t)}>{formatCoverage(coverage)}</span>
              <span className="font-normal text-fg-3">{coverageScope(coverage, t)}</span>
            </span>
          </div>

          <select
            value={targetGames}
            onChange={(e) => setTargetGames(Number(e.target.value))}
            aria-label={t('Target gap frequency')}
            className="rounded-md border border-fg/10 bg-surface px-2 py-0.5 text-2xs font-semibold text-fg outline-none focus:border-ink cursor-pointer"
          >
            {CHESSBOOK_DEPTH_PRESETS.map((p) => (
              <option key={p.id} value={p.targetGames}>
                {t(p.label)}
              </option>
            ))}
          </select>
        </div>

        <div className="h-1.5 w-full overflow-hidden rounded-full bg-fg/10">
          <div
            className="h-full rounded-full bg-win transition duration-500"
            style={{ width: `${coverage.coveragePercent ?? 0}%` }}
          />
        </div>

        {coverage.biggestGap ? (
          <div className="grid grid-cols-1 gap-1.5">
            <button
              type="button"
              onClick={() => handleJumpToGap(coverage.biggestGap!)}
              className="w-full flex items-center justify-between gap-2 rounded-lg border border-ink/35 bg-ink/10 hover:bg-ink/20 px-2.5 py-1.5 text-left transition-colors cursor-pointer"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1 text-2xs font-bold text-ink">
                  <AlertTriangle className="h-3 w-3 shrink-0" />
                  <span className="truncate">
                    Biggest gap: 1 in {coverage.biggestGap.expectedEveryNGames} games
                  </span>
                </div>
                <p className="text-2xs text-fg-2 font-mono truncate">
                  {coverage.biggestGap.formattedLine}
                </p>
              </div>
              <ChevronRight className="h-3.5 w-3.5 text-ink shrink-0" />
            </button>

            <button
              type="button"
              onClick={handleAutoFillGaps}
              disabled={isFilling}
              className="w-full flex items-center justify-center gap-1.5 rounded-lg border border-win/30 bg-win/10 hover:bg-win/20 px-2.5 py-1.5 text-2xs font-bold text-win transition-colors disabled:opacity-50 cursor-pointer"
            >
              <Wand2 className="h-3.5 w-3.5" />
              <span>
                {isFilling
                  ? t('Filling gaps…')
                  : t('Fill the biggest gaps with the best-scoring moves people play')}
              </span>
            </button>
          </div>
        ) : coverage.coveragePercent === null ? (
          <p className="rounded-lg border border-fg/10 px-2.5 py-1.5 text-2xs text-fg-2">
            {t('No game data for these positions yet, so gaps cannot be measured.')}
          </p>
        ) : (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-win/30 bg-win/10 px-2.5 py-1.5">
            <span className="flex items-center gap-1.5 text-2xs font-bold text-win" title={coverageTitle(coverage, t)}>
              <CheckCircle2 className="h-3.5 w-3.5" />
              {coverage.measuredPercent < 100
                ? t('No gaps at 1 in {n} games where game data exists', { n: targetGames })
                : t('Every gap at 1 in {n} games is covered', { n: targetGames })}
            </span>
            <button
              type="button"
              onClick={onStartTraining}
              className="inline-flex items-center gap-1 rounded-md bg-win px-2 py-0.5 text-2xs font-extrabold text-on-ink hover:bg-win cursor-pointer"
            >
              <GraduationCap className="h-3 w-3" /> Train
            </button>
          </div>
        )}

        {fillMessage && (
          <p className="text-2xs font-semibold text-win text-center">
            {fillMessage}
          </p>
        )}
      </div>
    </div>
  );
}
