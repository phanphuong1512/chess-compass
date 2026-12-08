'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  BrainCircuit,
  CheckCircle2,
  Clock,
  Crosshair,
  ExternalLink,
  Flag,
  GitBranch,
  Grid3x3,
  Loader2,
  Plus,
  ShieldAlert,
  Swords,
  Target,
  Timer,
  TrendingDown,
  Users,
  X,
  Zap,
} from 'lucide-react';
import type { ChessColor } from '@/types/chess';
import { formatLine } from '@/lib/chess/dossier';
import type {
  BucketStat,
  OpponentDossier,
  PlanItem,
  Tally,
  TargetLine,
} from '@/lib/chess/dossier';

type Side = 'w' | 'b';
type MoveInput = Array<{ fromFen: string; toFen: string; san: string; uci: string }>;

export interface RepertoireTarget {
  id: string;
  name: string;
  color: ChessColor;
}

export interface DossierBodyProps {
  dossier: OpponentDossier;
  /** Repertoires a prep line can be added to; filtered by colour per line. */
  repertoireTargets: RepertoireTarget[];
  userName: string;
  onUserNameChange: (name: string) => void;
  onAddLine: (moves: MoveInput, repertoireId: string) => Promise<void>;
  onEngineScan: () => Promise<void>;
  scanProgress: { done: number; total: number } | null;
}

interface Props extends DossierBodyProps {
  onClose: () => void;
}

const sideName = (s: Side) => (s === 'w' ? 'White' : 'Black');

/** Scores are the scouted player's: low = opportunity (green), high = danger (red). */
function scoreTone(score: number | null | undefined): string {
  if (score === null || score === undefined) return 'text-gray-400';
  if (score <= 40) return 'text-emerald-300';
  if (score >= 60) return 'text-rose-300';
  return 'text-gray-200';
}

export function ResultBar({ t }: { t: Tally }) {
  if (t.games === 0) return <div className="h-1.5 rounded-full bg-white/5" />;
  const w = (t.wins / t.games) * 100;
  const d = (t.draws / t.games) * 100;
  return (
    <div className="flex h-1.5 overflow-hidden rounded-full bg-white/5" aria-hidden>
      <div className="bg-rose-400/80" style={{ width: `${w}%` }} />
      <div className="bg-gray-500/70" style={{ width: `${d}%` }} />
      <div className="flex-1 bg-emerald-400/80" />
    </div>
  );
}

export function TallyText({ t }: { t: Tally }) {
  return (
    <span className="font-mono text-[11px] tabular-nums text-gray-400">
      {t.games}g · {t.wins}W {t.draws}D {t.losses}L ·{' '}
      <span className={`font-bold ${scoreTone(t.score)}`}>{t.score}%</span>
    </span>
  );
}

function Section({
  id,
  icon: Icon,
  title,
  hint,
  children,
}: {
  id: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={`dossier-${id}`} className="scroll-mt-16 rounded-xl border border-white/10 bg-[#141B29] p-4">
      <header className="mb-3 flex items-start gap-2">
        <Icon className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
        <div>
          <h3 className="text-sm font-bold tracking-tight text-white">{title}</h3>
          {hint && <p className="text-[11px] text-gray-500">{hint}</p>}
        </div>
      </header>
      {children}
    </section>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="text-xs text-gray-500">{children}</p>;
}

function Row({ label, t, sub }: { label: React.ReactNode; t: Tally; sub?: React.ReactNode }) {
  return (
    <div className="space-y-1 rounded-lg bg-white/[0.03] px-3 py-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
        <span className="text-xs font-semibold text-gray-100">{label}</span>
        <TallyText t={t} />
      </div>
      <ResultBar t={t} />
      {sub && <div className="text-[11px] text-gray-500">{sub}</div>}
    </div>
  );
}

function Metric({ label, value, tone }: { label: string; value: React.ReactNode; tone?: string }) {
  return (
    <div className="rounded-lg bg-white/[0.03] px-3 py-2">
      <div className="text-[10px] font-bold uppercase tracking-wider text-gray-500">{label}</div>
      <div className={`mt-0.5 font-mono text-sm font-bold tabular-nums ${tone ?? 'text-white'}`}>{value}</div>
    </div>
  );
}

const fmtPct = (v: number | null | undefined) => (v === null || v === undefined ? '—' : `${v}%`);

const TONE_STYLE: Record<PlanItem['tone'], { label: string; cls: string; icon: React.ComponentType<{ className?: string }> }> = {
  exploit: { label: 'Exploit', cls: 'text-emerald-300 bg-emerald-400/10', icon: Target },
  avoid: { label: 'Avoid', cls: 'text-rose-300 bg-rose-400/10', icon: ShieldAlert },
  warn: { label: 'Careful', cls: 'text-amber-300 bg-amber-400/10', icon: AlertTriangle },
  info: { label: 'Note', cls: 'text-sky-300 bg-sky-400/10', icon: BrainCircuit },
};

export function PlanList({ items }: { items: PlanItem[] }) {
  return (
    <ol className="space-y-2">
      {items.map((item) => {
        const tone = TONE_STYLE[item.tone];
        const Icon = tone.icon;
        return (
          <li key={item.id} className="rounded-lg bg-white/[0.03] px-3 py-2.5">
            <div className="flex items-start gap-2">
              <span className={`mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${tone.cls}`}>
                <Icon className="h-3 w-3" />
                {tone.label}
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-white">{item.title}</p>
                {item.detail && <p className="mt-0.5 text-[11px] text-gray-300">{item.detail}</p>}
                <p className="mt-0.5 font-mono text-[10px] tabular-nums text-gray-500">{item.evidence}</p>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}


function Buckets({ list }: { list: BucketStat[] }) {
  const shown = list.filter((b) => b.games > 0);
  if (shown.length === 0) return <Empty>No data.</Empty>;
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {shown.map((b) => (
        <Row key={b.label} label={b.label} t={b} />
      ))}
    </div>
  );
}

const NAV: Array<{ id: string; label: string }> = [
  { id: 'plan', label: 'Game plan' },
  { id: 'openings', label: 'Openings' },
  { id: 'errors', label: 'Opening errors' },
  { id: 'structures', label: 'Structures' },
  { id: 'lines', label: 'Prep lines' },
  { id: 'mistakes', label: 'Mistakes' },
  { id: 'time', label: 'Clock' },
  { id: 'psychology', label: 'Psychology' },
  { id: 'endgames', label: 'Endgames' },
  { id: 'traps', label: 'Traps' },
  { id: 'rivals', label: 'Rivals' },
];

const TERMINATION_LABEL: Record<string, string> = {
  checkmate: 'Checkmate',
  resign: 'Resignation',
  timeout: 'On time',
  abandoned: 'Abandoned',
  agreement: 'Agreement',
  repetition: 'Repetition',
  stalemate: 'Stalemate',
  insufficient: 'Insufficient material',
  'fifty-move': '50-move rule',
  'timeout-vs-insufficient': 'Time vs insufficient',
  other: 'Other',
};

export function DossierNav({ className = '' }: { className?: string }) {
  return (
    <nav className={`flex gap-1 overflow-x-auto ${className}`} aria-label="Dossier sections">
      {NAV.map((n) => (
        <a
          key={n.id}
          href={`#dossier-${n.id}`}
          className="shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-gray-400 hover:bg-white/5 hover:text-white"
        >
          {n.label}
        </a>
      ))}
    </nav>
  );
}

export function DossierBody({
  dossier: d,
  repertoireTargets,
  userName,
  onUserNameChange,
  onAddLine,
  onEngineScan,
  scanProgress,
}: DossierBodyProps) {
  const [showAllPlan, setShowAllPlan] = useState(false);
  const [addingLine, setAddingLine] = useState<string | null>(null);
  const [lineTarget, setLineTarget] = useState<Record<string, string>>({});
  const [addedLines, setAddedLines] = useState<Record<string, string>>({});

  const allLines = useMemo(() => [...d.targetLines.w, ...d.targetLines.b], [d.targetLines]);

  const addLine = async (line: TargetLine, key: string, repertoireId: string) => {
    setAddingLine(key);
    try {
      await onAddLine(line.moves, repertoireId);
      const name = repertoireTargets.find((r) => r.id === repertoireId)?.name ?? 'repertoire';
      setAddedLines((prev) => ({ ...prev, [key]: name }));
    } finally {
      setAddingLine(null);
    }
  };

  const terminationRows = (map: Partial<Record<string, number>>) =>
    Object.entries(map)
      .filter(([, n]) => (n ?? 0) > 0)
      .sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))
      .map(([k, n]) => `${TERMINATION_LABEL[k] ?? k} ${n}`)
      .join(' · ') || '—';

  return (
    <div className="space-y-3">
          <p className="text-[11px] text-gray-500">
            All figures are {d.username}&apos;s results. <span className="text-emerald-300">Green</span> = opportunity for you,{' '}
            <span className="text-rose-300">red</span> = danger. Entries need at least {d.minGames} games.
          </p>

          {/* PLAN */}
          <Section id="plan" icon={Target} title="How to beat them" hint="Prioritised from every section below.">
            {d.plan.length === 0 ? (
              <Empty>Not enough games for confident advice yet. Load a bigger sample.</Empty>
            ) : (
              <>
                <PlanList items={showAllPlan ? d.plan : d.plan.slice(0, 8)} />
                {d.plan.length > 8 && (
                  <button type="button" onClick={() => setShowAllPlan((v) => !v)} className="mt-2 text-[11px] font-semibold text-amber-300 hover:text-amber-200">
                    {showAllPlan ? 'Show fewer' : `Show all ${d.plan.length}`}
                  </button>
                )}
              </>
            )}
            {d.predictability.score !== null && (
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
                <Metric label="Predictability" value={`${d.predictability.score}/100`} tone={d.predictability.score >= 65 ? 'text-emerald-300' : 'text-white'} />
                {d.predictability.signals.map((s) => (
                  <Metric key={s.id} label={s.label} value={s.value === null ? '—' : `${s.value}%`} />
                ))}
              </div>
            )}
          </Section>

          {/* OPENINGS */}
          <Section id="openings" icon={GitBranch} title="Openings" hint="Exploit = their worst-scoring openings, avoid = their best.">
            <div className="grid gap-4 lg:grid-cols-2">
              {(['w', 'b'] as const).map((side) => (
                <div key={side} className="space-y-2">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                    They play {sideName(side)} · <TallyText t={d.sides[side]} />
                  </h4>
                  <p className="text-[10px] font-bold uppercase text-emerald-300">Exploit</p>
                  {d.openings.exploit[side].length === 0 ? (
                    <Empty>No losing opening with {d.minGames}+ games.</Empty>
                  ) : (
                    d.openings.exploit[side].map((o) => (
                      <Row
                        key={o.name}
                        label={
                          <>
                            {o.name}
                            {o.lowSample && <span className="ml-1.5 text-[10px] font-normal text-amber-300">small sample</span>}
                          </>
                        }
                        t={o}
                        sub={o.variations.length > 1 ? o.variations.map((v) => `${v.name.split(':')[1]?.trim() || v.name} (${v.games})`).join(' · ') : undefined}
                      />
                    ))
                  )}
                  <p className="pt-1 text-[10px] font-bold uppercase text-rose-300">Avoid</p>
                  {d.openings.avoid[side].length === 0 ? (
                    <Empty>No dominant opening.</Empty>
                  ) : (
                    d.openings.avoid[side].map((o) => <Row key={o.name} label={o.name} t={o} />)
                  )}
                </div>
              ))}
            </div>
            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <div className="space-y-1.5">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-gray-400">First move as White</h4>
                {d.openings.asWhiteFirstMoves.length === 0 ? (
                  <Empty>No games as White.</Empty>
                ) : (
                  d.openings.asWhiteFirstMoves.map((m) => <Row key={m.san} label={<span className="font-mono">1.{m.san} · {m.share}%</span>} t={m} />)
                )}
              </div>
              <div className="space-y-1.5">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Replies as Black</h4>
                {d.openings.asBlackReplies.length === 0 ? (
                  <Empty>No games as Black.</Empty>
                ) : (
                  d.openings.asBlackReplies.map((r) => (
                    <div key={r.first} className="rounded-lg bg-white/[0.03] px-3 py-2">
                      <p className="font-mono text-xs font-semibold text-gray-100">
                        vs 1.{r.first} <span className="text-gray-500">({r.faced})</span>
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] tabular-nums text-gray-400">
                        {r.replies.map((m) => (
                          <span key={m.san} className="mr-3">
                            1...{m.san} {m.share}% · <span className={scoreTone(m.score)}>{m.score}%</span>
                          </span>
                        ))}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Metric label="Book depth as White" value={d.openings.avgBookDepth.w === null ? '—' : `${(d.openings.avgBookDepth.w / 2).toFixed(1)} mv`} />
              <Metric label="Book depth as Black" value={d.openings.avgBookDepth.b === null ? '—' : `${(d.openings.avgBookDepth.b / 2).toFixed(1)} mv`} />
              <Metric label="Score when they leave book" value={fmtPct(d.openings.leftBookByThem.games ? d.openings.leftBookByThem.score : null)} tone={scoreTone(d.openings.leftBookByThem.score)} />
              <Metric label="Score when you leave book" value={fmtPct(d.openings.leftBookByOther.games ? d.openings.leftBookByOther.score : null)} tone={scoreTone(d.openings.leftBookByOther.score)} />
            </div>
          </Section>

          {/* OPENING ERRORS */}
          <Section id="errors" icon={TrendingDown} title="Repeated opening errors" hint="Same position, same bad move, more than once (first 12 moves).">
            {d.openingErrors.length === 0 ? (
              <Empty>No repeated opening error found{d.mistakes ? '' : ' (without engine evaluations only results are used)'}.</Empty>
            ) : (
              <div className="space-y-2">
                {d.openingErrors.map((e) => (
                  <div key={`${e.side}-${e.line.join(' ')}-${e.san}`} className="rounded-lg bg-white/[0.03] px-3 py-2">
                    <p className="font-mono text-[11px] text-gray-400">
                      {formatLine(e.line.slice(-8), Math.max(0, e.line.length - 8))}{' '}
                      <span className="font-bold text-emerald-300">
                        {e.side === 'w' ? `${e.moveNumber}.` : `${e.moveNumber}...`}
                        {e.san}?
                      </span>
                    </p>
                    <p className="mt-0.5 font-mono text-[10px] tabular-nums text-gray-500">
                      As {sideName(e.side)} · {e.count}/{e.reached} times ·{' '}
                      {e.kind === 'eval' ? `−${e.avgLoss}% win chance on average` : `they scored ${e.score}% afterwards`}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Section>

          {/* STRUCTURES */}
          <Section id="structures" icon={Grid3x3} title="Pawn structures" hint={`Middlegame structure identified in ${d.structures.classified} of ${d.overall.games} games. "With" = they own the structure.`}>
            {d.structures.list.length === 0 ? (
              <Empty>No recognisable structure yet.</Empty>
            ) : (
              <div className="grid gap-2 lg:grid-cols-2">
                {d.structures.list.map((s) => (
                  <Row
                    key={`${s.id}-${s.role}`}
                    label={
                      <>
                        {s.name}
                        <span className="ml-1.5 text-[10px] font-normal text-gray-400">{s.role === 'neutral' ? '' : s.role === 'with' ? 'with' : 'against'}</span>
                        {s.lowSample && <span className="ml-1.5 text-[10px] font-normal text-amber-300">small sample</span>}
                      </>
                    }
                    t={s}
                    sub={
                      <>
                        {s.via.length > 0 && <span>Via {s.via.map((v) => `${v.name} (${v.games})`).join(', ')}. </span>}
                        {s.plan && <span className="text-gray-400">Your plan: {s.plan}</span>}
                      </>
                    }
                  />
                ))}
              </div>
            )}
          </Section>

          {/* TARGET LINES */}
          <Section id="lines" icon={Swords} title="Prep lines" hint="Their most frequent moves plus the replies that scored best against them.">
            {allLines.length === 0 ? (
              <Empty>Not enough repeated games to suggest a line.</Empty>
            ) : (
              <div className="space-y-2">
                {allLines.map((line, idx) => {
                  const key = `${line.opponentSide}-${idx}`;
                  const yourSide: Side = line.opponentSide === 'w' ? 'b' : 'w';
                  const targets = repertoireTargets.filter((r) => (r.color === 'black' ? 'b' : 'w') === yourSide);
                  const targetId = lineTarget[key] ?? targets[0]?.id ?? '';
                  const canAdd = targets.length > 0 && targetId !== '';
                  return (
                    <div key={key} className="flex flex-col gap-2 rounded-lg bg-white/[0.03] px-3 py-2 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase text-gray-500">You play {sideName(yourSide)}</p>
                        <p className="font-mono text-xs text-gray-100">{formatLine(line.moves.map((m) => m.san))}</p>
                        <p className="font-mono text-[10px] tabular-nums text-gray-500">
                          {line.note}
                          {line.score !== null ? ` · full line: ${line.games} games, ${line.score}%` : ''}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        {targets.length > 1 && (
                          <select
                            value={targetId}
                            onChange={(e) => setLineTarget((prev) => ({ ...prev, [key]: e.target.value }))}
                            aria-label="Repertoire to add to"
                            className="max-w-[160px] rounded-lg border border-white/10 bg-[#0B0F17] px-2 py-1.5 text-[11px] text-gray-200 outline-none focus:border-amber-400"
                          >
                            {targets.map((r) => (
                              <option key={r.id} value={r.id}>
                                {r.name}
                              </option>
                            ))}
                          </select>
                        )}
                        <button
                          type="button"
                          disabled={!canAdd || addingLine !== null}
                          onClick={() => addLine(line, key, targetId)}
                          title={
                            canAdd
                              ? `Add to ${targets.find((r) => r.id === targetId)?.name ?? 'repertoire'}`
                              : `Create a ${sideName(yourSide)} repertoire to add this line`
                          }
                          className="inline-flex items-center justify-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-white/10 disabled:opacity-40"
                        >
                          {addingLine === key ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : addedLines[key] ? (
                            <CheckCircle2 className="h-3 w-3 text-emerald-300" />
                          ) : (
                            <Plus className="h-3 w-3" />
                          )}
                          {addedLines[key] ? 'Added' : targets.length === 1 ? `Add to ${targets[0].name}` : 'Add to repertoire'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Section>

          {/* MISTAKES */}
          <Section id="mistakes" icon={Zap} title="Mistakes and accuracy" hint="From Lichess analysis or the engine scan. Mistake = −15% win chance, blunder = −30%.">
            {d.gamesWithoutEvals > 0 && (
              <div className="mb-3 flex flex-col gap-2 rounded-lg bg-white/[0.03] px-3 py-2 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[11px] text-gray-400">
                  {d.gamesWithoutEvals} games have no engine evaluation. Scan the 10 most recent (cloud eval, then local Stockfish).
                </p>
                <button
                  type="button"
                  onClick={onEngineScan}
                  disabled={scanProgress !== null}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 text-[11px] font-bold text-stone-950 hover:bg-amber-300 disabled:opacity-60"
                >
                  {scanProgress ? (
                    <>
                      <Loader2 className="h-3 w-3 animate-spin" />
                      <span className="tabular-nums">
                        {scanProgress.done}/{scanProgress.total}
                      </span>
                    </>
                  ) : (
                    <>
                      <Zap className="h-3 w-3" /> Engine scan
                    </>
                  )}
                </button>
              </div>
            )}
            {!d.mistakes ? (
              <Empty>No evaluations yet.</Empty>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <Metric label="Games analysed" value={d.mistakes.games} />
                  <Metric label="Avg accuracy" value={d.mistakes.avgAccuracy === null ? '—' : `${d.mistakes.avgAccuracy}%`} />
                  <Metric label="First mistake (median)" value={d.mistakes.firstMistakeMove === null ? '—' : `move ${Math.round(d.mistakes.firstMistakeMove)}`} />
                  <Metric label="Weakest phase" value={d.mistakes.weakestPhase ?? '—'} tone="text-emerald-300" />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(['opening', 'middlegame', 'endgame'] as const).map((p) => {
                    const ph = d.mistakes!.perPhase[p];
                    return (
                      <Metric
                        key={p}
                        label={`${p} · per 10 moves`}
                        value={ph.per10 === null ? '—' : `${ph.per10} (${ph.mistakes}M ${ph.blunders}B)`}
                        tone={p === d.mistakes!.weakestPhase ? 'text-emerald-300' : 'text-white'}
                      />
                    );
                  })}
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                  <Metric label="Errors when winning" value={fmtPct(d.mistakes.clutch.winning)} />
                  <Metric label="Errors when level" value={fmtPct(d.mistakes.clutch.level)} />
                  <Metric label="Errors when losing" value={fmtPct(d.mistakes.clutch.losing)} />
                  <Metric label="Converts winning" value={d.mistakes.conversion.chances ? `${d.mistakes.conversion.converted}/${d.mistakes.conversion.chances}` : '—'} />
                  <Metric label="Saves lost games" value={d.mistakes.comeback.chances ? `${d.mistakes.comeback.saved}/${d.mistakes.comeback.chances}` : '—'} />
                </div>
                {d.mistakes.worstMoves.length > 0 && (
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold uppercase text-gray-500">Biggest blunders</p>
                    {d.mistakes.worstMoves.map((m) => (
                      <div key={`${m.gameId}-${m.moveNumber}-${m.san}`} className="flex items-center justify-between rounded-lg bg-white/[0.03] px-3 py-1.5 font-mono text-[11px] tabular-nums text-gray-300">
                        <span>
                          move {m.moveNumber} {m.san} · −{m.loss}%
                        </span>
                        {m.url && (
                          <a href={m.url} target="_blank" rel="noreferrer" className="text-gray-500 hover:text-white" aria-label="Open game">
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </Section>

          {/* TIME */}
          <Section id="time" icon={Timer} title="Clock management" hint="Time trouble = under 10% of the base time.">
            {!d.time ? (
              <Empty>No clock data in these games.</Empty>
            ) : (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <Metric label="Games with clocks" value={d.time.games} />
                  <Metric label="Time trouble rate" value={`${d.time.timeTroubleRate}%`} tone={d.time.timeTroubleRate >= 30 ? 'text-emerald-300' : 'text-white'} />
                  <Metric label="Trouble starts ~" value={d.time.avgTimeTroubleMove === null ? '—' : `move ${d.time.avgTimeTroubleMove}`} />
                  <Metric label="Base time used by move 10" value={fmtPct(d.time.avgOpeningTimeShare)} />
                  <Metric label="Sec/move opening" value={d.time.avgMoveSeconds.opening ?? '—'} />
                  <Metric label="Sec/move middlegame" value={d.time.avgMoveSeconds.middlegame ?? '—'} />
                  <Metric label="Sec/move endgame" value={d.time.avgMoveSeconds.endgame ?? '—'} />
                  <Metric label="Errors in time trouble" value={fmtPct(d.time.errorsInTimeTroubleShare)} />
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <Row label="In time trouble" t={d.time.timeTroubleScore} />
                  <Row label="No time trouble" t={d.time.noTimeTroubleScore} />
                </div>
              </div>
            )}
          </Section>

          {/* PSYCHOLOGY */}
          <Section id="psychology" icon={BrainCircuit} title="Psychology and practical play">
            {(() => {
              const p = d.psychology;
              return (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <Metric label="Tilt score" value={p.tilt.tiltScore === null ? '—' : `${p.tilt.tiltScore}/100`} tone={(p.tilt.tiltScore ?? 0) > 50 ? 'text-emerald-300' : 'text-white'} />
                    <Metric label="Flag rate (of losses)" value={fmtPct(p.flagRate)} tone={(p.flagRate ?? 0) > 15 ? 'text-emerald-300' : 'text-white'} />
                    <Metric label="Resign rate (of losses)" value={fmtPct(p.resignationRate)} />
                    <Metric label="Avg resign move" value={p.avgResignMove ?? '—'} />
                    <Metric label="Mated (of losses)" value={fmtPct(p.mateLossRate)} />
                    <Metric label="Longest losing streak" value={p.maxLossStreak} />
                    <Metric label="Longest winning streak" value={p.maxWinStreak} />
                    <Metric label="Draw rate" value={`${p.drawRate}%`} />
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <Row label="Next game after a loss" t={p.tilt.postLoss} />
                    <Row label="Next game after a win" t={p.tilt.postWin} />
                    <Row label="Games 1-3 of a session" t={p.session.early} />
                    <Row label="Game 4+ of a session" t={p.session.late} />
                  </div>
                  <div>
                    <p className="mb-1.5 text-[10px] font-bold uppercase text-gray-500">By game length</p>
                    <Buckets list={p.byLength} />
                  </div>
                  <div>
                    <p className="mb-1.5 text-[10px] font-bold uppercase text-gray-500">By rating gap</p>
                    <Buckets list={p.byRatingGap} />
                  </div>
                  <div>
                    <p className="mb-1.5 text-[10px] font-bold uppercase text-gray-500">By time of day (your time zone)</p>
                    <Buckets list={p.byTimeOfDay} />
                  </div>
                  <div className="space-y-1 font-mono text-[11px] text-gray-400">
                    <p>
                      <Flag className="mr-1 inline h-3 w-3 text-rose-300" />
                      Losses: {terminationRows(p.terminations.losses)}
                    </p>
                    <p>
                      <Flag className="mr-1 inline h-3 w-3 text-emerald-300" />
                      Wins: {terminationRows(p.terminations.wins)}
                    </p>
                    <p>
                      <Flag className="mr-1 inline h-3 w-3 text-gray-400" />
                      Draws: {terminationRows(p.terminations.draws)}
                    </p>
                  </div>
                </div>
              );
            })()}
          </Section>

          {/* ENDGAMES */}
          <Section id="endgames" icon={Clock} title="Endgames" hint="Endgame = little non-pawn material left. Balance measured when it starts.">
            <div className="space-y-2">
              <div className="grid gap-2 sm:grid-cols-2">
                <Row label="Reached an endgame" t={d.endgames.reached} />
                <Row label="Decided before the endgame" t={d.endgames.notReached} />
                <Row label="Endgame a pawn+ up" t={d.endgames.up} />
                <Row label="Endgame level" t={d.endgames.equal} />
                <Row label="Endgame a pawn+ down" t={d.endgames.down} />
              </div>
              {d.endgames.byType.length > 0 && (
                <div className="grid gap-2 sm:grid-cols-2">
                  {d.endgames.byType.map((t) => (
                    <Row key={t.type} label={t.label} t={t} />
                  ))}
                </div>
              )}
            </div>
          </Section>

          {/* TRAPS */}
          <Section id="traps" icon={AlertTriangle} title="Traps and early collapses">
            <div className="space-y-2">
              {d.traps.fallen.length === 0 ? (
                <Empty>They did not fall for any known trap in this sample.</Empty>
              ) : (
                d.traps.fallen.map((t) => (
                  <div key={t.id} className="rounded-lg bg-white/[0.03] px-3 py-2 text-xs text-gray-100">
                    Fell for <strong>{t.name}</strong> <span className="font-mono tabular-nums text-emerald-300">×{t.count}</span>
                  </div>
                ))
              )}
              {d.traps.set.length > 0 && (
                <p className="text-[11px] text-amber-300">
                  They set traps themselves: {d.traps.set.map((t) => `${t.name} ×${t.count}`).join(', ')}.
                </p>
              )}
              {d.traps.earlyLosses.length > 0 && (
                <div className="space-y-1">
                  <p className="text-[10px] font-bold uppercase text-gray-500">Lost within 20 moves</p>
                  {d.traps.earlyLosses.map((g) => (
                    <div key={g.gameId} className="flex items-center justify-between gap-2 rounded-lg bg-white/[0.03] px-3 py-1.5 text-[11px] text-gray-300">
                      <span className="min-w-0 truncate">
                        {g.opening} · as {sideName(g.side)} · {g.moves} moves · {TERMINATION_LABEL[g.termination] ?? g.termination}
                      </span>
                      {g.url && (
                        <a href={g.url} target="_blank" rel="noreferrer" className="shrink-0 text-gray-500 hover:text-white" aria-label="Open game">
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Section>

          {/* RIVALS */}
          <Section id="rivals" icon={Users} title="Rivals and head-to-head" hint="Players they met at least 3 times.">
            <div className="space-y-3">
              <label className="flex flex-col gap-1 text-[11px] text-gray-400 sm:flex-row sm:items-center">
                <span className="shrink-0">Your {d.platform === 'chesscom' ? 'Chess.com' : 'Lichess'} username</span>
                <input
                  value={userName}
                  onChange={(e) => onUserNameChange(e.target.value)}
                  placeholder="for head-to-head"
                  className="w-full rounded-lg border border-white/10 bg-[#0B0F17] px-2 py-1 text-xs text-white outline-none focus:border-amber-400 sm:max-w-[220px]"
                />
              </label>
              {d.rivals.headToHead && (
                <Row label={`Against you`} t={d.rivals.headToHead} sub={d.rivals.headToHead.games === 0 ? 'No games against you in this sample.' : undefined} />
              )}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <p className="text-[10px] font-bold uppercase text-emerald-300">Their nemeses</p>
                  {d.rivals.nemesis.length === 0 ? <Empty>None.</Empty> : d.rivals.nemesis.map((r) => <Row key={r.name} label={r.name} t={r} />)}
                </div>
                <div className="space-y-1.5">
                  <p className="text-[10px] font-bold uppercase text-rose-300">Their prey</p>
                  {d.rivals.prey.length === 0 ? <Empty>None.</Empty> : d.rivals.prey.map((r) => <Row key={r.name} label={r.name} t={r} />)}
                </div>
              </div>
            </div>
          </Section>
    </div>
  );
}

export default function OpponentDossierModal({ onClose, ...bodyProps }: Props) {
  const d = bodyProps.dossier;
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-stretch justify-center bg-black/70 sm:p-4" role="dialog" aria-modal="true" aria-label={`Dossier on ${d.username}`}>
      <div className="flex h-[100dvh] w-full max-w-5xl flex-col overflow-hidden bg-[#0B0F17] shadow-2xl sm:h-auto sm:max-h-[calc(100dvh-2rem)] sm:rounded-2xl sm:border sm:border-white/10">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-white/5 px-4 py-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Crosshair className="h-4 w-4 shrink-0 text-amber-400" />
              <h2 className="truncate text-base font-bold tracking-tight text-white">Dossier: {d.username}</h2>
              {d.latestRating && (
                <span className="rounded bg-white/10 px-1.5 font-mono text-[11px] tabular-nums text-gray-300">{d.latestRating}</span>
              )}
            </div>
            <p className="mt-0.5 font-mono text-[11px] tabular-nums text-gray-500">
              {d.overall.games} games ({d.sides.w.games} as White, {d.sides.b.games} as Black)
              {d.dateRange ? ` · ${d.dateRange.from} → ${d.dateRange.to}` : ''} · score {d.overall.score}%
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-gray-400 hover:bg-white/10 hover:text-white" aria-label="Close dossier">
            <X className="h-4 w-4" />
          </button>
        </div>

        <DossierNav className="border-b border-white/5 px-3 py-2" />
        <div className="flex-1 overflow-y-auto p-3 sm:p-4">
          <DossierBody {...bodyProps} />
        </div>
      </div>
    </div>,
    document.body
  );
}
