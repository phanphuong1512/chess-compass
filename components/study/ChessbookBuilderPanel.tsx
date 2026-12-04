'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Compass,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  Plus,
  Trash2,
  Star,
  Download,
  Copy,
  Check,
  Wand2,
  Lightbulb,
  MessageSquare,
  GraduationCap,
  ChevronRight,
} from 'lucide-react';
import { Chess } from 'chess.js';
import type {
  Repertoire,
  RepertoireEdge,
  ExplorerResult,
  MoveAnnotation,
  NAGSymbol,
} from '@/types/chess';
import { RepertoireDAG, fenToNodeId } from '@/lib/chess/dag';
import { queryExplorer, getSavedLichessToken } from '@/lib/api/lichess';
import { lookupOpeningByFen } from '@/lib/chess/openings';
import type { PositionEngineEval } from '@/lib/chess/stockfish';
import {
  CHESSBOOK_DEPTH_PRESETS,
  CHESSBOOK_RATING_BRACKETS,
  computeRepertoireCoverage,
  rankPositionMoves,
  generateMiddlegamePlans,
  computeAutoFillMoves,
  type RepertoireGap,
  type CandidateMoveRecommendation,
} from '@/lib/chess/chessbookBuilder';

interface ChessbookBuilderPanelProps {
  repertoire: Repertoire;
  dag: RepertoireDAG;
  currentFen: string;
  moveHistory: RepertoireEdge[];
  currentMoveIndex: number;
  engineEval?: PositionEngineEval | null;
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
}

const NAG_OPTIONS: Array<{ symbol: NAGSymbol; title: string; color: string }> = [
  { symbol: '!', title: 'Good move', color: 'text-sky-400 border-sky-400/40 bg-sky-500/15' },
  { symbol: '!!', title: 'Brilliant move', color: 'text-cyan-300 border-cyan-400/40 bg-cyan-500/15' },
  { symbol: '!?', title: 'Interesting move', color: 'text-purple-300 border-purple-400/40 bg-purple-500/15' },
  { symbol: '?!', title: 'Dubious move', color: 'text-amber-300 border-amber-400/40 bg-amber-500/15' },
  { symbol: '?', title: 'Mistake', color: 'text-orange-300 border-orange-400/40 bg-orange-500/15' },
  { symbol: '??', title: 'Blunder', color: 'text-rose-400 border-rose-400/40 bg-rose-500/15' },
];

export default function ChessbookBuilderPanel({
  repertoire,
  dag,
  currentFen,
  moveHistory,
  currentMoveIndex,
  engineEval,
  onPlayMove,
  onJumpToPath,
  onDeleteMove,
  onPromoteMove,
  onAnnotateMove,
  onBatchAddMoves,
  onStartTraining,
}: ChessbookBuilderPanelProps) {
  const [targetGames, setTargetGames] = useState<number>(50);
  const [ratingBracket, setRatingBracket] = useState<string>('1600-1800');
  const [liveExplorer, setLiveExplorer] = useState<ExplorerResult | null>(null);
  const [isFilling, setIsFilling] = useState(false);
  const [fillMessage, setFillMessage] = useState<string | null>(null);
  const [copiedPgn, setCopiedPgn] = useState(false);

  // Move annotation state for current selected move
  const activeEdge =
    currentMoveIndex >= 0 && currentMoveIndex < moveHistory.length
      ? moveHistory[currentMoveIndex]
      : null;

  const [commentDraft, setCommentDraft] = useState('');
  const [savingComment, setSavingComment] = useState(false);

  useEffect(() => {
    setCommentDraft(activeEdge?.annotation?.comment ?? '');
  }, [activeEdge]);

  // Fetch optional live Lichess community stats when token is present (falls back cleanly to built-in book)
  useEffect(() => {
    let cancelled = false;
    setLiveExplorer(null);

    const token = getSavedLichessToken();
    if (!token) return;

    const bracket = CHESSBOOK_RATING_BRACKETS.find((b) => b.id === ratingBracket);
    queryExplorer(currentFen, { ratings: bracket?.lichessRatings ?? [1600, 1800] })
      .then((res) => {
        if (!cancelled && res.moves?.length > 0) {
          setLiveExplorer(res);
        }
      })
      .catch(() => {
        // Ignore auth / network failure — chessbookBuilder falls back to rich local opening book
      });

    return () => {
      cancelled = true;
    };
  }, [currentFen, ratingBracket]);

  // Recompute coverage report whenever DAG, targetGames, or ratingBracket changes
  const coverage = useMemo(() => {
    return computeRepertoireCoverage(
      dag,
      repertoire.id,
      repertoire.color,
      targetGames,
      ratingBracket
    );
  }, [dag, repertoire.id, repertoire.color, targetGames, ratingBracket]);

  const currentNodeId = fenToNodeId(currentFen);
  const currentIncidence = coverage.nodeIncidenceMap.get(currentNodeId) ?? 0.05;

  const turnColor = useMemo(() => {
    try {
      return new Chess(currentFen).turn() === 'w' ? 'white' : 'black';
    } catch {
      return 'white';
    }
  }, [currentFen]);

  const isMyTurn = turnColor === repertoire.color;
  const openingInfo = useMemo(() => lookupOpeningByFen(currentFen), [currentFen]);

  const candidateMoves: CandidateMoveRecommendation[] = useMemo(() => {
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
  }, [currentFen, currentIncidence, repertoire.color, dag, repertoire.id, liveExplorer, ratingBracket, engineEval]);

  const middlegamePlans = useMemo(() => {
    return generateMiddlegamePlans(currentFen, repertoire.color);
  }, [currentFen, repertoire.color]);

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
        setFillMessage('No missing book gaps left at this target depth!');
      } else {
        await onBatchAddMoves(moves);
        setFillMessage(`Added ${moves.length} moves to plug top repertoire gaps!`);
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

  return (
    <div className="flex flex-col gap-3.5 text-white">
      {/* 1. Coverage & Gap Control Header (Chessbook Model) */}
      <div className="rounded-xl border border-white/10 bg-[#0B0F17]/90 p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Compass className="h-4 w-4 text-amber-400 shrink-0" />
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                Repertoire Builder
              </h3>
              <p className="text-[0.65rem] text-gray-400">
                Chessbook self-build & gap coverage
              </p>
            </div>
          </div>

          <div className="text-right">
            <span className="text-base font-black text-emerald-400 tabular-nums">
              {coverage.coveragePercent}%
            </span>
            <span className="block text-[0.6rem] text-gray-400">covered</span>
          </div>
        </div>

        {/* Coverage progress bar */}
        <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-400 via-emerald-400 to-teal-400 transition-all duration-500"
            style={{ width: `${Math.max(4, coverage.coveragePercent)}%` }}
          />
        </div>

        {/* Target Depth + Rating Bracket Selectors */}
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[0.6rem] uppercase font-bold text-gray-400 mb-1">
              Target Depth
            </label>
            <select
              value={targetGames}
              onChange={(e) => setTargetGames(Number(e.target.value))}
              className="w-full rounded-lg border border-white/10 bg-[#141B29] px-2 py-1.5 text-[0.7rem] font-semibold text-gray-200 outline-none focus:border-amber-400/70 cursor-pointer"
            >
              {CHESSBOOK_DEPTH_PRESETS.map((p) => (
                <option key={p.id} value={p.targetGames}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[0.6rem] uppercase font-bold text-gray-400 mb-1">
              Opponent Elo
            </label>
            <select
              value={ratingBracket}
              onChange={(e) => setRatingBracket(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-[#141B29] px-2 py-1.5 text-[0.7rem] font-semibold text-gray-200 outline-none focus:border-amber-400/70 cursor-pointer"
            >
              {CHESSBOOK_RATING_BRACKETS.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Biggest Gap CTA + Auto-fill */}
        {coverage.biggestGap ? (
          <div className="space-y-2 pt-0.5">
            <button
              type="button"
              onClick={() => handleJumpToGap(coverage.biggestGap!)}
              className="w-full flex items-center justify-between gap-2 rounded-xl border border-amber-400/40 bg-amber-400/15 hover:bg-amber-400/25 px-3 py-2 text-left transition-all cursor-pointer group"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[0.72rem] font-extrabold text-amber-300">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">
                    Jump to biggest gap (1 in {coverage.biggestGap.expectedEveryNGames} games)
                  </span>
                </div>
                <p className="text-[0.65rem] text-gray-300 truncate mt-0.5 font-mono">
                  {coverage.biggestGap.formattedLine} · {coverage.gaps.length} gaps left
                </p>
              </div>
              <ChevronRight className="h-4 w-4 text-amber-300 shrink-0 group-hover:translate-x-0.5 transition-transform" />
            </button>

            <button
              type="button"
              onClick={handleAutoFillGaps}
              disabled={isFilling}
              className="w-full flex items-center justify-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 px-3 py-1.5 text-xs font-bold text-emerald-300 transition-colors disabled:opacity-50 cursor-pointer"
            >
              <Wand2 className="h-3.5 w-3.5" />
              <span>{isFilling ? 'Auto-filling repertoire...' : 'Auto-fill top gaps with Book & Engine'}</span>
            </button>
          </div>
        ) : (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs text-emerald-300 font-bold">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>All {targetGames}-game gaps covered!</span>
            </div>
            <button
              type="button"
              onClick={onStartTraining}
              className="flex items-center gap-1 rounded-lg bg-emerald-500 px-2.5 py-1 text-[0.68rem] font-extrabold text-gray-950 hover:bg-emerald-400 transition-colors cursor-pointer"
            >
              <GraduationCap className="h-3 w-3" /> Train
            </button>
          </div>
        )}

        {fillMessage && (
          <p className="text-[0.68rem] font-semibold text-emerald-400 text-center">
            {fillMessage}
          </p>
        )}
      </div>

      {/* 2. Opening Header & Turn Context */}
      <div className="flex items-center justify-between px-1">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span
              className={`inline-block h-2 w-2 rounded-full shrink-0 ${
                isMyTurn ? 'bg-emerald-400' : 'bg-sky-400'
              }`}
            />
            <span className="text-xs font-bold text-white truncate">
              {isMyTurn
                ? 'Your turn — Choose a move to save'
                : "Opponent's turn — Common replies"}
            </span>
          </div>
          {openingInfo && (
            <p className="text-[0.66rem] text-amber-300/90 font-medium truncate mt-0.5">
              {openingInfo.eco} · {openingInfo.name}
            </p>
          )}
        </div>
      </div>

      {/* 3. Chessbook Moves Table */}
      <div className="rounded-xl border border-white/10 bg-[#0B0F17]/70 overflow-hidden">
        <div className="grid grid-cols-12 gap-1 px-2.5 py-1.5 border-b border-white/[0.06] text-[0.6rem] font-bold uppercase tracking-wider text-gray-400">
          <div className="col-span-4">Move</div>
          <div className="col-span-2 text-right">{isMyTurn ? 'Play %' : 'Seen'}</div>
          <div className="col-span-4 text-center">{isMyTurn ? 'Win / Draw' : 'Coverage'}</div>
          <div className="col-span-2 text-right">{isMyTurn ? 'Save' : 'Step'}</div>
        </div>

        <div className="divide-y divide-white/[0.04] max-h-[260px] overflow-y-auto">
          {candidateMoves.map((m) => (
            <div
              key={m.san}
              onClick={() => onPlayMove(m.san)}
              className={`grid grid-cols-12 gap-1 items-center px-2.5 py-2 text-xs transition-colors cursor-pointer ${
                m.isSavedInRepertoire
                  ? 'bg-emerald-500/[0.08] hover:bg-emerald-500/[0.14]'
                  : 'hover:bg-white/[0.05]'
              }`}
            >
              {/* SAN + badge */}
              <div className="col-span-4 flex items-center gap-1.5 min-w-0">
                <span
                  className={`font-mono font-extrabold ${
                    m.isMainLineInRepertoire
                      ? 'text-amber-300'
                      : m.isSavedInRepertoire
                      ? 'text-emerald-300'
                      : 'text-white'
                  }`}
                >
                  {m.san}
                </span>
                {m.evalCp !== undefined &&
                  engineEval?.topLines?.some((l) => l.moveSan === m.san) && (
                    <span
                      className={`font-mono text-[0.6rem] font-bold px-1 rounded ${
                        m.evalCp >= 0
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-rose-500/15 text-rose-300'
                      }`}
                    >
                      {m.evalCp >= 0 ? '+' : ''}
                      {(m.evalCp / 100).toFixed(1)}
                    </span>
                  )}
                {m.recommendationBadge && isMyTurn && (
                  <span
                    className={`rounded px-1 py-0.2 text-[0.55rem] font-bold truncate ${
                      m.recommendationBadge === 'Saved'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : m.recommendationBadge === 'Top Choice'
                        ? 'bg-amber-400/20 text-amber-300 border border-amber-400/30'
                        : 'bg-sky-500/15 text-sky-300'
                    }`}
                  >
                    {m.recommendationBadge}
                  </span>
                )}
              </div>

              {/* Popularity / Expected in 1 in X */}
              <div className="col-span-2 text-right font-mono text-[0.68rem] text-gray-300">
                {isMyTurn
                  ? m.playRatePct > 0
                    ? `${Math.round(m.playRatePct)}%`
                    : '—'
                  : `1:${m.expectedInNGames}`}
              </div>

              {/* W/D/L bar OR Opponent Coverage badge */}
              <div className="col-span-4 px-1">
                {!isMyTurn ? (
                  <div className="flex justify-center">
                    {m.opponentResponseCovered ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[0.6rem] font-bold text-emerald-300">
                        <Check className="h-2.5 w-2.5" /> Covered
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[0.6rem] font-bold text-amber-300">
                        Needs reply
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col gap-0.5">
                    <div className="h-2 w-full rounded-full overflow-hidden flex bg-white/10 text-[0px]">
                      <div
                        className="bg-gray-200 h-full"
                        style={{ width: `${m.whiteWinPct}%` }}
                      />
                      <div
                        className="bg-gray-500 h-full"
                        style={{ width: `${m.drawPct}%` }}
                      />
                      <div
                        className="bg-gray-800 h-full"
                        style={{ width: `${m.blackWinPct}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[0.55rem] font-mono text-gray-400">
                      <span>{Math.round(m.whiteWinPct)}%</span>
                      <span>{Math.round(m.blackWinPct)}%</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Quick Actions */}
              <div className="col-span-2 flex items-center justify-end gap-1">
                {m.isSavedInRepertoire && m.savedEdge ? (
                  <>
                    {!m.isMainLineInRepertoire && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onPromoteMove(m.savedEdge!);
                        }}
                        className="p-1 rounded hover:bg-amber-400/20 text-amber-300"
                        title="Promote to Main Line"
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
                      className="p-1 rounded hover:bg-rose-500/20 text-rose-400"
                      title="Delete move & sub-line"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onPlayMove(m.san);
                    }}
                    className="inline-flex items-center gap-0.5 rounded-md bg-white/10 hover:bg-amber-400 hover:text-gray-950 px-1.5 py-0.5 text-[0.65rem] font-bold text-gray-200 transition-colors"
                    title="Add to repertoire"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 4. Middlegame Plans (Chessbook plan_sentences) */}
      <div className="rounded-xl border border-sky-500/20 bg-sky-500/[0.05] p-3 space-y-2">
        <div className="flex items-center gap-1.5 text-[0.68rem] font-extrabold uppercase tracking-wider text-sky-300">
          <Lightbulb className="h-3.5 w-3.5" />
          <span>Strategic Plans ({repertoire.color})</span>
        </div>
        <ul className="space-y-1.5">
          {middlegamePlans.map((plan, idx) => (
            <li
              key={idx}
              className="flex items-start gap-2 text-[0.7rem] text-gray-300 leading-snug"
            >
              <Sparkles className="h-3 w-3 text-sky-400 shrink-0 mt-0.5" />
              <span>{plan}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* 5. Move Annotation & PGN Export Bar */}
      {activeEdge && (
        <div className="rounded-xl border border-white/10 bg-[#0B0F17]/70 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-[0.68rem] font-bold text-gray-300">
              <MessageSquare className="h-3.5 w-3.5 text-amber-400" />
              <span>Annotate move: {activeEdge.san}</span>
            </div>
            <div className="flex items-center gap-1">
              {activeEdge.sortOrder > 0 && (
                <button
                  type="button"
                  onClick={() => onPromoteMove(activeEdge)}
                  className="rounded-md bg-amber-400/15 border border-amber-400/30 px-2 py-0.5 text-[0.62rem] font-bold text-amber-300 hover:bg-amber-400/25 cursor-pointer"
                >
                  Make Main Line
                </button>
              )}
              <button
                type="button"
                onClick={() => onDeleteMove(activeEdge)}
                className="rounded-md bg-rose-500/15 border border-rose-500/30 px-2 py-0.5 text-[0.62rem] font-bold text-rose-300 hover:bg-rose-500/25 cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>

          {/* NAG Quick Buttons */}
          <div className="flex flex-wrap gap-1">
            {NAG_OPTIONS.map((opt) => {
              const active = activeEdge.annotation?.nag === opt.symbol;
              return (
                <button
                  key={opt.symbol}
                  type="button"
                  onClick={() => handleToggleNag(opt.symbol)}
                  title={opt.title}
                  className={`rounded-md border px-2 py-0.5 font-mono text-xs font-extrabold transition-all cursor-pointer ${
                    active
                      ? opt.color
                      : 'border-white/10 bg-white/5 text-gray-400 hover:text-white'
                  }`}
                >
                  {opt.symbol}
                </button>
              );
            })}
          </div>

          <div className="flex gap-1.5">
            <input
              type="text"
              value={commentDraft}
              onChange={(e) => setCommentDraft(e.target.value)}
              placeholder="Add move note or plan..."
              className="flex-1 rounded-lg border border-white/10 bg-[#141B29] px-2.5 py-1.5 text-xs text-white placeholder-gray-500 outline-none focus:border-amber-400/70"
            />
            <button
              type="button"
              onClick={handleSaveComment}
              disabled={savingComment}
              className="rounded-lg bg-amber-400/20 border border-amber-400/40 px-2.5 py-1 text-[0.68rem] font-bold text-amber-300 hover:bg-amber-400/30 cursor-pointer"
            >
              {savingComment ? '...' : 'Save'}
            </button>
          </div>
        </div>
      )}

      {/* Export PGN Actions */}
      <div className="flex items-center gap-2 pt-0.5">
        <button
          type="button"
          onClick={handleCopyPgn}
          className="flex-1 flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 px-3 py-1.5 text-[0.7rem] font-semibold text-gray-300 transition-colors cursor-pointer"
        >
          {copiedPgn ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copiedPgn ? 'Copied PGN!' : 'Copy PGN'}</span>
        </button>
        <button
          type="button"
          onClick={handleDownloadPgn}
          className="flex-1 flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 px-3 py-1.5 text-[0.7rem] font-semibold text-gray-300 transition-colors cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Export .pgn</span>
        </button>
      </div>
    </div>
  );
}
