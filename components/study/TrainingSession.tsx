'use client';

import { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Check,
  X,
  ArrowCounterClockwise,
  Trophy,
  Fire,
  Target,
  Lightning,
  Sparkle,
  Lightbulb,
  ArrowRight,
  Play,
  CheckCircle,
  Smiley,
  SmileySad,
  SmileyMeh,
  Eye,
} from '@phosphor-icons/react';
import { Chess, type Square } from 'chess.js';
import ChessBoard from './ChessBoard';
import MaterialDifferenceBar from './MaterialDifferenceBar';
import { calculateMaterial } from '@/lib/chess/material';
import { playMoveSound, playCaptureSound, playCheckSound, playErrorSound } from '@/lib/chess/audio';
import type { FSRSCard, ReviewLog, RepertoireNode, RepertoireEdge } from '@/types/chess';
import {
  scheduleReview,
  createCard,
  makeCardId,
  loadSrsSettings,
  isCardDueForReview,
  formatInterval,
} from '@/lib/fsrs/scheduler';
import { SlidersHorizontal, BookOpen, GitBranch, Layers } from 'lucide-react';
import { fenToNodeId, STARTING_FEN, RepertoireDAG } from '@/lib/chess/dag';
import { lookupOpeningByFen, getMasterBookData } from '@/lib/chess/openings';
import {
  extractRepertoireLines,
  type RepertoireLine,
  type LineMove,
} from '@/lib/chess/repertoireTree';

interface TrainingSessionProps {
  cards: FSRSCard[];
  nodes: Map<string, RepertoireNode>;
  edges: Map<string, RepertoireEdge[]>;
  onUpdateCard: (card: FSRSCard, log?: ReviewLog) => void;
  onComplete: () => void;
  orientation?: 'white' | 'black';
  repertoireId?: string;
  repertoireName?: string;
  chapterTitle?: string;
  lines?: RepertoireLine[];
  filterNodeIds?: string[] | null;
  mode?: 'learn' | 'review' | 'overstudy';
  onOpenSrsSettings?: () => void;
}

type TrainingPhase =
  | 'showing'            // User's turn to play
  | 'opponent_thinking'  // Opponent auto-responding
  | 'incorrect'          // User made a mistake, prompt to retry
  | 'preparing_retry'    // ChessAtlas 1.4s transition before retrying missed moves at end of line
  | 'retrying_missed'    // ChessAtlas end-of-line drill of missed moves
  | 'line_complete'      // Completed all moves in current line
  | 'session_complete';  // Completed all lines in training set

interface PlayedMoveRecord {
  san: string;
  uci: string;
  turn: 'white' | 'black';
  isCorrect: boolean;
  moveNumber: number;
  fenAfter: string;
}

export default function TrainingSession({
  cards: allCards,
  nodes,
  edges,
  onUpdateCard,
  onComplete,
  orientation = 'white',
  repertoireId,
  repertoireName,
  chapterTitle,
  lines: providedLines,
  filterNodeIds,
  mode: initialMode = 'learn',
  onOpenSrsSettings,
}: TrainingSessionProps) {
  const [trainingMode, setTrainingMode] = useState<'learn' | 'review' | 'overstudy'>(initialMode);
  const [lastSrsFeedback, setLastSrsFeedback] = useState<string | null>(null);
  const srsSettings = useMemo(() => loadSrsSettings(repertoireId), [repertoireId]);
  const allCardsRef = useRef(allCards);
  allCardsRef.current = allCards;

  // 1. Build discrete playable lines from the Repertoire DAG, prioritized by SRS mode
  // Note: read allCards via ref so mid-session SRS card updates do not rebuild lines and reset stepIndex/phase.
  const trainingLines = useMemo(() => {
    const cardsSnapshot = allCardsRef.current;
    let baseLines: RepertoireLine[] = [];
    if (providedLines && providedLines.length > 0) {
      baseLines = providedLines;
    } else {
      const allNodesList = Array.from(nodes.values());
      const allEdgesList = Array.from(edges.values()).flat();
      const dag = new RepertoireDAG(allNodesList, allEdgesList);
      baseLines = extractRepertoireLines(dag, repertoireId || '');
    }

    // Filter if specific line or chapter node IDs were targeted
    if (filterNodeIds && filterNodeIds.length > 0) {
      const filterSet = new Set(filterNodeIds);
      const matched = baseLines.filter((line) =>
        line.nodeIds.some((id) => filterSet.has(id))
      );
      if (matched.length > 0) baseLines = matched;
    }

    // Prioritize lines according to Learn (new) vs Review (due / lapsed) vs Overstudy
    if (baseLines.length > 1) {
      const cardByNode = new Map<string, FSRSCard>();
      for (const c of cardsSnapshot) {
        if (!repertoireId || !c.repertoireId || c.repertoireId === repertoireId) {
          cardByNode.set(c.nodeId, c);
        }
      }
      const userColorIsWhite = orientation === 'white';
      const now = Date.now();

      const scoreLineForMode = (line: RepertoireLine) => {
        let dueCount = 0;
        let newCount = 0;
        for (const m of line.moves) {
          if (m.isWhite !== userColorIsWhite) continue;
          const targetId = fenToNodeId(m.toFen);
          const card = cardByNode.get(targetId);
          if (!card || (card.reps === 0 && card.state === 'new')) {
            newCount++;
          } else if (isCardDueForReview(card, now)) {
            dueCount++;
          }
        }
        return { dueCount, newCount };
      };

      const decorated = baseLines.map((line, idx) => ({
        line,
        idx,
        ...scoreLineForMode(line),
      }));

      if (trainingMode === 'review') {
        const dueOnly = decorated.filter((d) => d.dueCount > 0);
        if (dueOnly.length > 0) {
          dueOnly.sort((a, b) => b.dueCount - a.dueCount || a.idx - b.idx);
          baseLines = dueOnly.map((d) => d.line);
        }
      } else if (trainingMode === 'learn') {
        decorated.sort((a, b) => b.newCount - a.newCount || b.dueCount - a.dueCount || a.idx - b.idx);
        baseLines = decorated.map((d) => d.line);
      }
    }

    // Fallback: if baseLines is still empty, construct synthetic lines from cards
    if (baseLines.length === 0) {
      const synthLines: RepertoireLine[] = [];
      for (const card of cardsSnapshot) {
        const node = nodes.get(card.nodeId);
        const outEdges = edges.get(card.nodeId) || [];
        if (node && outEdges.length > 0) {
          const edge = outEdges[0];
          const chess = new Chess(node.fen);
          const isWhite = chess.turn() === 'w';
          const toNodeFen = nodes.get(edge.toNodeId)?.fen || node.fen;
          synthLines.push({
            id: `card-${card.id}`,
            title: `Position ${card.nodeId.slice(0, 8)}`,
            moves: [
              {
                fromFen: node.fen,
                toFen: toNodeFen,
                san: edge.san,
                uci: edge.uci || '',
                moveNumber: chess.moveNumber(),
                isWhite,
              },
            ],
            formattedMoves: `${isWhite ? `${chess.moveNumber()}. ` : `${chess.moveNumber()}... `}${edge.san}`,
            nodeIds: [card.nodeId, edge.toNodeId],
            isMainLine: true,
            leafNodeId: edge.toNodeId,
          });
        }
      }
      return synthLines;
    }

    return baseLines;
  }, [providedLines, filterNodeIds, nodes, edges, repertoireId, orientation, trainingMode]);

  // Session State
  const [currentLineIndex, setCurrentLineIndex] = useState(0);
  const [stepIndex, setStepIndex] = useState(0);
  const [phase, setPhase] = useState<TrainingPhase>('showing');
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [linesCompleted, setLinesCompleted] = useState(0);
  const [totalAttempts, setTotalAttempts] = useState(0);
  const [correctAttempts, setCorrectAttempts] = useState(0);

  // ChessAtlas Missed-Move Retry & Feedback State (useVariationPage-DuKpsf-3.js)
  const [attemptsOnMove, setAttemptsOnMove] = useState(0);
  const [missedSteps, setMissedSteps] = useState<number[]>([]);
  const [retryQueueIdx, setRetryQueueIdx] = useState(0);
  const [alternativeMoveBanner, setAlternativeMoveBanner] = useState<string | null>(null);
  const [tempBoardFen, setTempBoardFen] = useState<string | null>(null);
  const [correctSquares, setCorrectSquares] = useState<[string, string] | null>(null);
  const [incorrectSquares, setIncorrectSquares] = useState<[string, string] | null>(null);
  const [alternativeSquares, setAlternativeSquares] = useState<[string, string] | null>(null);
  const [previewMoveIdx, setPreviewMoveIdx] = useState<number | null>(null);

  // Floating XP feedback state
  const [floatingXP, setFloatingXP] = useState<{ id: number; amount: number } | null>(null);
  const [rightPanelTab, setRightPanelTab] = useState<'trail' | 'tree'>('trail');

  // Active line and position
  const activeLine: RepertoireLine | undefined = trainingLines[currentLineIndex];
  const [currentFen, setCurrentFen] = useState<string>(
    activeLine?.moves[0]?.fromFen || STARTING_FEN
  );
  const [playedMoves, setPlayedMoves] = useState<PlayedMoveRecord[]>([]);
  const [lastMoveHighlight, setLastMoveHighlight] = useState<{ from: string; to: string } | null>(null);
  const [boardArrows, setBoardArrows] = useState<Array<{ from: string; to: string; color: string }>>([]);
  const [showingHint, setShowingHint] = useState(false);
  const [wrongMoveFeedback, setWrongMoveFeedback] = useState<string | null>(null);

  // Active target step (normal stepIndex or missedSteps[retryQueueIdx] when retrying missed moves)
  const activeStepIndex = phase === 'retrying_missed' ? (missedSteps[retryQueueIdx] ?? stepIndex) : stepIndex;

  // FEN-derived turn ('white' | 'black')
  const currentTurn: 'white' | 'black' = currentFen.split(' ')[1] === 'w' ? 'white' : 'black';
  const isUserTurn = currentTurn === orientation || phase === 'retrying_missed';
  const canUserPlay =
    previewMoveIdx === null &&
    tempBoardFen === null &&
    isUserTurn &&
    (phase === 'showing' || phase === 'incorrect' || phase === 'retrying_missed');

  // Displayed FEN on board (supports temporary wrong/alternative move snapback & breadcrumb preview)
  const displayedFen = useMemo(() => {
    if (previewMoveIdx !== null && playedMoves[previewMoveIdx]) {
      return playedMoves[previewMoveIdx].fenAfter;
    }
    return tempBoardFen ?? currentFen;
  }, [previewMoveIdx, playedMoves, tempBoardFen, currentFen]);

  // Material evaluation for current position
  const boardMaterial = useMemo(() => calculateMaterial(displayedFen), [displayedFen]);

  // Expected move for the active step in the line
  const expectedMove: LineMove | undefined = activeLine?.moves[activeStepIndex];

  // =========================================================================
  // REPERTOIRE PREP CONTEXT: Opening/ECO, Coverage %, Move Ideas, Branches
  // =========================================================================
  const detectedOpening = useMemo(() => {
    for (let i = playedMoves.length - 1; i >= 0; i--) {
      const hit = lookupOpeningByFen(playedMoves[i].fenAfter);
      if (hit) return hit;
    }
    if (activeLine && activeLine.moves.length > 0) {
      const maxCheck = Math.min(activeStepIndex, activeLine.moves.length - 1);
      for (let i = maxCheck; i >= 0; i--) {
        const hit = lookupOpeningByFen(activeLine.moves[i].toFen);
        if (hit) return hit;
      }
      for (let i = activeLine.moves.length - 1; i >= 0; i--) {
        const hit = lookupOpeningByFen(activeLine.moves[i].toFen);
        if (hit) return hit;
      }
    }
    return null;
  }, [playedMoves, activeLine, activeStepIndex]);

  const { chapterCoverage, lineCoverageList } = useMemo(() => {
    const userColorIsWhite = orientation === 'white';
    const now = Date.now();
    const cardByNode = new Map<string, FSRSCard>();
    for (const c of allCards) {
      if (!repertoireId || !c.repertoireId || c.repertoireId === repertoireId) {
        cardByNode.set(c.nodeId, c);
      }
    }

    const uniqueUserTargets = new Set<string>();
    const lineStats = trainingLines.map((line) => {
      const lineTargets = new Set<string>();
      for (const m of line.moves) {
        if (m.isWhite !== userColorIsWhite) continue;
        const targetId = fenToNodeId(m.toFen);
        lineTargets.add(targetId);
        uniqueUserTargets.add(targetId);
      }
      let lMastered = 0;
      let lDue = 0;
      for (const tid of lineTargets) {
        const card = cardByNode.get(tid);
        if (card && card.reps > 0) {
          if (isCardDueForReview(card, now)) lDue++;
          else lMastered++;
        }
      }
      const lTotal = lineTargets.size;
      const lLearned = lMastered + lDue;
      const lPct = lTotal > 0 ? Math.round((lLearned / lTotal) * 100) : 0;
      return {
        learned: lLearned,
        total: lTotal,
        pct: lPct,
        isDue: lDue > 0,
        isMastered: lTotal > 0 && lMastered === lTotal,
      };
    });

    let mastered = 0;
    let due = 0;
    for (const tid of uniqueUserTargets) {
      const card = cardByNode.get(tid);
      if (card && card.reps > 0) {
        if (isCardDueForReview(card, now)) due++;
        else mastered++;
      }
    }
    const total = uniqueUserTargets.size;
    const learned = mastered + due;
    const unseen = Math.max(0, total - learned);
    const coveragePct = total > 0 ? Math.round((learned / total) * 100) : 0;

    return {
      chapterCoverage: { total, mastered, due, unseen, learned, coveragePct },
      lineCoverageList: lineStats,
    };
  }, [allCards, trainingLines, orientation, repertoireId]);

  const currentMoveContext = useMemo(() => {
    const currentNodeId = fenToNodeId(currentFen);
    const outEdges = (edges.get(currentNodeId) || []).filter(
      (e) => !repertoireId || e.repertoireId === repertoireId
    );
    const matchingEdge = expectedMove
      ? outEdges.find(
          (e) =>
            e.san === expectedMove.san ||
            (e.uci && expectedMove.uci && e.uci.startsWith(expectedMove.uci.slice(0, 4)))
        )
      : undefined;

    const currentNode = nodes.get(currentNodeId);
    const targetNode = expectedMove ? nodes.get(fenToNodeId(expectedMove.toFen)) : undefined;

    const nag = matchingEdge?.annotation?.nag;
    const edgeComment = matchingEdge?.annotation?.comment?.trim() || '';
    const targetComment = targetNode?.comments?.trim() || '';
    const positionComment = currentNode?.comments?.trim() || '';

    const bookStats = getMasterBookData(currentFen);
    const bookMove =
      expectedMove && bookStats
        ? bookStats.moves.find(
            (m) => m.san === expectedMove.san || (expectedMove.uci && m.uci === expectedMove.uci)
          )
        : undefined;

    let bookSummary: {
      san: string;
      popularityPct: number;
      whitePct: number;
      drawPct: number;
      blackPct: number;
    } | null = null;

    if (bookStats && bookMove && expectedMove) {
      const totalGames = bookStats.white + bookStats.draws + bookStats.black;
      const moveGames = bookMove.white + bookMove.draws + bookMove.black;
      if (moveGames > 0) {
        bookSummary = {
          san: expectedMove.san,
          popularityPct: totalGames > 0 ? Math.round((moveGames / totalGames) * 100) : 0,
          whitePct: Math.round((bookMove.white / moveGames) * 100),
          drawPct: Math.round((bookMove.draws / moveGames) * 100),
          blackPct: Math.round((bookMove.black / moveGames) * 100),
        };
      }
    }

    const canRevealMoveNote =
      trainingMode === 'learn' || showingHint || phase === 'line_complete' || !isUserTurn;

    const safePositionComment =
      positionComment &&
      (canRevealMoveNote ||
        !expectedMove ||
        !positionComment.toLowerCase().includes(expectedMove.san.toLowerCase()))
        ? positionComment
        : '';

    return {
      nag,
      edgeComment,
      targetComment,
      positionComment: safePositionComment,
      bookSummary,
      canRevealMoveNote,
    };
  }, [currentFen, edges, nodes, expectedMove, repertoireId, trainingMode, showingHint, phase, isUserTurn]);

  const siblingBranches = useMemo(() => {
    const currentNodeId = fenToNodeId(currentFen);
    const outEdges = (edges.get(currentNodeId) || []).filter(
      (e) => !repertoireId || e.repertoireId === repertoireId
    );
    if (outEdges.length <= 1) return [];

    return outEdges.map((e) => {
      const isActiveLineMove = Boolean(
        expectedMove &&
          (e.san === expectedMove.san ||
            (e.uci && expectedMove.uci && e.uci.startsWith(expectedMove.uci.slice(0, 4))))
      );
      let lineIndex = trainingLines.findIndex((line) => {
        const m = line.moves[activeStepIndex];
        return (
          m &&
          fenToNodeId(m.fromFen) === currentNodeId &&
          (m.san === e.san || (e.uci && m.uci && m.uci.startsWith(e.uci.slice(0, 4))))
        );
      });
      if (lineIndex < 0) {
        lineIndex = trainingLines.findIndex((line) =>
          line.moves.some(
            (m) =>
              fenToNodeId(m.fromFen) === currentNodeId &&
              (m.san === e.san || (e.uci && m.uci && m.uci.startsWith(e.uci.slice(0, 4))))
          )
        );
      }
      return {
        san: e.san,
        uci: e.uci,
        isActiveLineMove,
        lineIndex,
      };
    });
  }, [currentFen, edges, repertoireId, expectedMove, trainingLines, activeStepIndex]);

  // Effective arrows on board (in 'learn' mode, automatically shows the guided arrow zn!)
  const effectiveArrows = useMemo(() => {
    if (previewMoveIdx !== null) return [];
    if (boardArrows.length > 0) return boardArrows;
    if (
      trainingMode === 'learn' &&
      isUserTurn &&
      (phase === 'showing' || phase === 'incorrect') &&
      expectedMove &&
      expectedMove.uci.length >= 4
    ) {
      return [
        {
          from: expectedMove.uci.slice(0, 2),
          to: expectedMove.uci.slice(2, 4),
          color: '#10B981',
        },
      ];
    }
    return [];
  }, [previewMoveIdx, boardArrows, trainingMode, isUserTurn, phase, expectedMove]);

  // Audio helper
  const triggerAudio = useCallback((san: string, isCapture = false) => {
    try {
      if (san.includes('x') || isCapture) {
        playCaptureSound();
      } else {
        playMoveSound();
      }
    } catch {}
  }, []);

  // Track delayed transition timers so line resets or unmounts cancel stale callbacks
  const lineTimersRef = useRef<number[]>([]);

  const clearLineTimers = useCallback(() => {
    for (const id of lineTimersRef.current) {
      window.clearTimeout(id);
    }
    lineTimersRef.current = [];
  }, []);

  const scheduleLineTimer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      lineTimersRef.current = lineTimersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    lineTimersRef.current.push(id);
    return id;
  }, []);

  useEffect(() => () => clearLineTimers(), [clearLineTimers]);

  // Reset or load line
  const loadLine = useCallback((lineIdx: number) => {
    clearLineTimers();
    const line = trainingLines[lineIdx];
    if (!line) {
      setPhase('session_complete');
      return;
    }
    const startFen = line.moves[0]?.fromFen || STARTING_FEN;
    setCurrentLineIndex(lineIdx);
    setStepIndex(0);
    setCurrentFen(startFen);
    setPlayedMoves([]);
    setLastMoveHighlight(null);
    setBoardArrows([]);
    setShowingHint(false);
    setWrongMoveFeedback(null);
    setAlternativeMoveBanner(null);
    setAttemptsOnMove(0);
    setMissedSteps([]);
    setRetryQueueIdx(0);
    setTempBoardFen(null);
    setCorrectSquares(null);
    setIncorrectSquares(null);
    setAlternativeSquares(null);
    setPreviewMoveIdx(null);
    setPhase('showing');
  }, [trainingLines, clearLineTimers]);

  // When trainingLines change, load first line
  useEffect(() => {
    if (trainingLines.length > 0) {
      loadLine(0);
    } else {
      setPhase('session_complete');
    }
  }, [trainingLines.length, loadLine]);

  // Helper to finish line or transition into ChessAtlas missed-moves retry (preparing_retry -> retrying_missed)
  const finishOrRetryMissed = useCallback(
    (missedList: number[]) => {
      if (missedList.length > 0 && activeLine) {
        setPhase('preparing_retry');
        scheduleLineTimer(() => {
          const firstMissedIdx = missedList[0];
          const targetMove = activeLine.moves[firstMissedIdx];
          if (targetMove) {
            setRetryQueueIdx(0);
            setCurrentFen(targetMove.fromFen);
            setBoardArrows([]);
            setShowingHint(false);
            setWrongMoveFeedback(null);
            setAlternativeMoveBanner(null);
            setCorrectSquares(null);
            setPhase('retrying_missed');
          } else {
            setPhase('line_complete');
            setLinesCompleted((l) => l + 1);
          }
        }, 1400);
      } else {
        setPhase('line_complete');
        setLinesCompleted((l) => l + 1);
      }
    },
    [activeLine, scheduleLineTimer]
  );

  // =========================================================================
  // AUTOMATED OPPONENT RESPONSE ENGINE (ChessAtlas Exact Feature)
  // When it is NOT the user's turn (e.g. Black in White repertoire, or White in Black repertoire)
  // the computer automatically plays the repertoire's prepared response after natural delay (380ms)
  // =========================================================================
  useEffect(() => {
    if (
      phase === 'session_complete' ||
      phase === 'line_complete' ||
      phase === 'preparing_retry' ||
      phase === 'retrying_missed' ||
      !activeLine
    ) {
      return;
    }

    // Never leave the board stuck in opponent_thinking when it is already the user's turn
    if (isUserTurn) {
      if (phase === 'opponent_thinking') {
        setPhase('showing');
      }
      return;
    }

    // Check if it's the opponent's turn to move
    setPhase('opponent_thinking');

    const opponentMove = activeLine.moves[stepIndex];
    if (!opponentMove) {
      finishOrRetryMissed(missedSteps);
      return;
    }

    const timer = setTimeout(() => {
      try {
        const chess = new Chess(currentFen);
        let executed = null;

        // Attempt SAN move first
        try {
          executed = chess.move(opponentMove.san);
        } catch {
          // Fallback to UCI coordinates
          if (opponentMove.uci && opponentMove.uci.length >= 4) {
            executed = chess.move({
              from: opponentMove.uci.slice(0, 2),
              to: opponentMove.uci.slice(2, 4),
              promotion: opponentMove.uci[4] || undefined,
            });
          }
        }

        if (executed) {
          triggerAudio(executed.san, !!executed.captured);
          const nextFen = chess.fen();
          setCurrentFen(nextFen);
          setCorrectSquares(null);

          const fromSq = executed.from;
          const toSq = executed.to;
          setLastMoveHighlight({ from: fromSq, to: toSq });
          setBoardArrows([
            {
              from: fromSq,
              to: toSq,
              color: '#3B82F6', // Blue highlight for opponent move
            },
          ]);

          setPlayedMoves((prev) => [
            ...prev,
            {
              san: executed.san,
              uci: `${fromSq}${toSq}`,
              turn: currentTurn,
              isCorrect: true,
              moveNumber: chess.moveNumber(),
              fenAfter: nextFen,
            },
          ]);

          const nextStep = stepIndex + 1;
          setStepIndex(nextStep);

          // Check if line finished after opponent's move
          if (nextStep >= activeLine.moves.length) {
            finishOrRetryMissed(missedSteps);
          } else {
            setPhase('showing');
          }
        } else {
          setPhase('showing');
        }
      } catch (err) {
        console.warn('Opponent auto-move failed:', err);
        setPhase('showing');
      }
    }, 380);

    return () => clearTimeout(timer);
  }, [isUserTurn, phase, activeLine, stepIndex, currentFen, currentTurn, triggerAudio, finishOrRetryMissed, missedSteps]);

  // =========================================================================
  // USER MOVE HANDLER (ChessAtlas Exact State Machine: Correct / Alternative / Wrong / Retry)
  // =========================================================================
  const handleMove = useCallback(
    (move: { from: string; to: string; san: string; promotion?: string }) => {
      if (
        !isUserTurn ||
        (phase !== 'showing' && phase !== 'incorrect' && phase !== 'retrying_missed') ||
        !activeLine ||
        tempBoardFen !== null
      ) {
        return;
      }

      setPreviewMoveIdx(null);
      setTotalAttempts((a) => a + 1);

      // 1. Check if matches primary expected move for this line/step
      const matchesExpected =
        expectedMove &&
        (expectedMove.san === move.san ||
          expectedMove.uci.startsWith(move.from + move.to));

      // 2. Check if matches ANOTHER valid edge prepared in the DAG from this node (USER_MOVE_ALTERNATIVE)
      const currentNodeId = fenToNodeId(currentFen);
      const validEdges = edges.get(currentNodeId) || [];
      const matchedAlternative =
        !matchesExpected &&
        validEdges.find(
          (e) => e.san === move.san || (e.uci && e.uci.startsWith(move.from + move.to))
        );

      // CASE A: Alternative Repertoire Move (ChessAtlas USER_MOVE_ALTERNATIVE — 1100ms amber highlight & snapback!)
      if (matchedAlternative) {
        try {
          const chess = new Chess(currentFen);
          const executed = chess.move(move);
          if (executed) {
            triggerAudio(move.san, !!executed.captured);
            setTempBoardFen(chess.fen());
            setAlternativeSquares([move.from, move.to]);
            setWrongMoveFeedback(null);
            setAlternativeMoveBanner(
              `${move.san} is another move in your repertoire — try the move for this variation!`
            );
            scheduleLineTimer(() => {
              setTempBoardFen(null);
              setAlternativeSquares(null);
            }, 1100);
          }
        } catch {}
        return;
      }

      // CASE B: Matches Expected Move for Active Variation
      if (matchesExpected) {
        try {
          const chess = new Chess(currentFen);
          const executed = chess.move(move);
          if (!executed) return;

          triggerAudio(move.san, !!executed.captured);

          const nextFen = chess.fen();
          setCurrentFen(nextFen);
          setLastMoveHighlight({ from: move.from, to: move.to });
          setCorrectSquares([move.from, move.to]);
          setBoardArrows([]);
          setShowingHint(false);
          setWrongMoveFeedback(null);
          setAlternativeMoveBanner(null);
          setAttemptsOnMove(0);

          // Trigger +10 XP float animation
          setFloatingXP({ id: Date.now(), amount: 10 });
          setTimeout(() => setFloatingXP(null), 1200);

          setCorrectAttempts((c) => c + 1);
          setStreak((s) => {
            const next = s + 1;
            setMaxStreak((m) => Math.max(m, next));
            return next;
          });

          // If we are in End-of-Line Retry of Missed Moves (retrying_missed)
          if (phase === 'retrying_missed') {
            if (retryQueueIdx + 1 < missedSteps.length) {
              const nextRetryIdx = retryQueueIdx + 1;
              const nextMissedStep = missedSteps[nextRetryIdx];
              const nextTarget = activeLine.moves[nextMissedStep];
              scheduleLineTimer(() => {
                setRetryQueueIdx(nextRetryIdx);
                setCurrentFen(nextTarget?.fromFen || nextFen);
                setCorrectSquares(null);
              }, 550);
            } else {
              scheduleLineTimer(() => {
                setCorrectSquares(null);
                setPhase('line_complete');
                setLinesCompleted((l) => l + 1);
              }, 550);
            }
            return;
          }

          setPlayedMoves((prev) => [
            ...prev,
            {
              san: executed.san,
              uci: `${move.from}${move.to}`,
              turn: currentTurn,
              isCorrect: attemptsOnMove === 0 && !showingHint,
              moveNumber: chess.moveNumber(),
              fenAfter: nextFen,
            },
          ]);

          // Update SRS card for this user move's resulting position (targetNodeId = fenAfter)
          // Note: in 'overstudy' mode we drill freely without altering future SRS intervals
          const targetNodeId = fenToNodeId(nextFen);
          const expectedCardId = makeCardId(targetNodeId, repertoireId);
          const existingCard =
            allCards.find((c) => c.id === expectedCardId) ||
            allCards.find((c) => c.nodeId === targetNodeId) ||
            createCard(targetNodeId, repertoireId);

          if (trainingMode !== 'overstudy') {
            const struggled = showingHint || attemptsOnMove > 0;
            const rating = struggled ? 2 : 3;
            const baseCard =
              struggled && srsSettings.strictGrading
                ? { ...existingCard, state: 'relearning' as const, scheduledDays: 0 }
                : existingCard;
            const { card: updated, log } = scheduleReview(baseCard, rating, srsSettings);
            onUpdateCard(updated, log);
            setLastSrsFeedback(
              `Next review: ${formatInterval(updated.scheduledDays)} (${srsSettings.mode === 'steps' ? srsSettings.stepsDays.join('·') + 'd' : 'FSRS'})`
            );
          } else {
            setLastSrsFeedback('Overstudy practice');
          }

          const updatedMissed =
            showingHint && !missedSteps.includes(stepIndex)
              ? [...missedSteps, stepIndex]
              : missedSteps;
          if (updatedMissed !== missedSteps) {
            setMissedSteps(updatedMissed);
          }

          const nextStep = stepIndex + 1;
          setStepIndex(nextStep);

          // Check if user completed the line
          if (nextStep >= activeLine.moves.length) {
            finishOrRetryMissed(updatedMissed);
          } else {
            // Only enter opponent_thinking when the resulting FEN belongs to the opponent
            const nextTurnIsUser = (nextFen.split(' ')[1] === 'w' ? 'white' : 'black') === orientation;
            setPhase(nextTurnIsUser ? 'showing' : 'opponent_thinking');
          }
        } catch {
          playErrorSound();
        }
      } else {
        // CASE C: Wrong Move (ChessAtlas USER_MOVE_INCORRECT — 600ms red square highlight & snapback!)
        playErrorSound();
        setStreak(0);
        const nextAttempt = attemptsOnMove + 1;
        setAttemptsOnMove(nextAttempt);
        setAlternativeMoveBanner(null);
        setWrongMoveFeedback(
          `Off-book: ${move.san} — not in your prepared line (try ${nextAttempt})`
        );

        if (phase !== 'retrying_missed' && !missedSteps.includes(stepIndex)) {
          setMissedSteps((prev) => [...prev, stepIndex]);
        }
        if (phase !== 'retrying_missed') {
          setPhase('incorrect');
        }

        // Temporarily show wrong move on board for 600ms before snapping back (ChessAtlas WRONG_MOVE_DISPLAY = 600)
        try {
          const chess = new Chess(currentFen);
          const executed = chess.move(move);
          if (executed) {
            setTempBoardFen(chess.fen());
            setIncorrectSquares([move.from, move.to]);
            scheduleLineTimer(() => {
              setTempBoardFen(null);
              setIncorrectSquares(null);
            }, 600);
          }
        } catch {}

        // After 2 failed attempts on the same move, automatically reveal hint arrow (ChessAtlas behavior)
        if (nextAttempt >= 2 && expectedMove) {
          setShowingHint(true);
          setBoardArrows([
            {
              from: expectedMove.uci.slice(0, 2),
              to: expectedMove.uci.slice(2, 4),
              color: '#10B981',
            },
          ]);
        }

        // Update card rating to Again (1) unless in Overstudy mode
        if (trainingMode !== 'overstudy' && expectedMove) {
          const targetNodeId = fenToNodeId(expectedMove.toFen);
          const expectedCardId = makeCardId(targetNodeId, repertoireId);
          const card =
            allCards.find((c) => c.id === expectedCardId) ||
            allCards.find((c) => c.nodeId === targetNodeId) ||
            createCard(targetNodeId, repertoireId);
          const { card: updated, log } = scheduleReview(card, 1, srsSettings);
          onUpdateCard(updated, log);
          setLastSrsFeedback('Scheduled for 1d review');
        }
      }
    },
    [
      isUserTurn,
      phase,
      activeLine,
      tempBoardFen,
      expectedMove,
      currentFen,
      edges,
      currentTurn,
      showingHint,
      attemptsOnMove,
      missedSteps,
      retryQueueIdx,
      repertoireId,
      orientation,
      srsSettings,
      trainingMode,
      allCards,
      stepIndex,
      triggerAudio,
      onUpdateCard,
      finishOrRetryMissed,
      scheduleLineTimer,
    ]
  );

  // Show Hint action
  const handleShowHint = useCallback(() => {
    if (!expectedMove) return;
    setShowingHint(true);
    setBoardArrows([
      {
        from: expectedMove.uci.slice(0, 2),
        to: expectedMove.uci.slice(2, 4),
        color: '#10B981', // Emerald arrow indicating best move
      },
    ]);
  }, [expectedMove]);

  // Show Solution action
  const handleShowSolution = useCallback(() => {
    if (!expectedMove) return;
    handleMove({
      from: expectedMove.uci.slice(0, 2),
      to: expectedMove.uci.slice(2, 4),
      san: expectedMove.san,
      promotion: expectedMove.uci[4] || undefined,
    });
  }, [expectedMove, handleMove]);

  // Restart current line
  const handleRestartLine = useCallback(() => {
    loadLine(currentLineIndex);
  }, [loadLine, currentLineIndex]);

  // Advance to next line
  const handleNextLine = useCallback(() => {
    if (currentLineIndex + 1 < trainingLines.length) {
      loadLine(currentLineIndex + 1);
    } else {
      setPhase('session_complete');
    }
  }, [currentLineIndex, trainingLines.length, loadLine]);

  // Keyboard Shortcuts (Space: Next, R: Restart, H: Hint, Escape: Exit)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.key === ' ' || e.key === 'Enter') {
        if (phase === 'line_complete') {
          e.preventDefault();
          handleNextLine();
        }
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleRestartLine();
      } else if (e.key === 'h' || e.key === 'H') {
        if (canUserPlay && !showingHint) {
          e.preventDefault();
          handleShowHint();
        }
      } else if (e.key === 's' || e.key === 'S') {
        if (canUserPlay) {
          e.preventDefault();
          handleShowSolution();
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onComplete();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [phase, canUserPlay, showingHint, handleNextLine, handleRestartLine, handleShowHint, handleShowSolution, onComplete]);

  // Overall session accuracy
  const sessionAccuracy = totalAttempts > 0 ? Math.round((correctAttempts / totalAttempts) * 100) : 100;
  const sessionProgressPct =
    trainingLines.length > 0 ? Math.round((linesCompleted / trainingLines.length) * 100) : 0;

  // Coach mascot expression
  const coachExpression = useMemo(() => {
    if (wrongMoveFeedback) return 'sad';
    if (phase === 'line_complete') return 'happy';
    if (phase === 'opponent_thinking') return 'thinking';
    return 'idle';
  }, [wrongMoveFeedback, phase]);

  // =========================================================================
  // VIEW: SESSION COMPLETE
  // =========================================================================
  if (phase === 'session_complete' || trainingLines.length === 0) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 select-none">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md p-6 sm:p-8 rounded-2xl bg-[#0E131F] border border-white/10 shadow-2xl flex flex-col items-center gap-5 text-center"
        >
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-400/20 text-amber-300 border border-amber-400/30">
            <Trophy size={36} weight="fill" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-white">Repertoire Mastered!</h2>
            <p className="text-xs sm:text-sm text-gray-400 mt-1">
              {repertoireName || 'Repertoire'} · All {trainingLines.length} variations completed
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 w-full py-2">
            <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10">
              <p className="text-2xl font-bold font-mono text-emerald-400">{linesCompleted}</p>
              <p className="text-[10px] uppercase font-bold text-gray-400 mt-0.5">Lines</p>
            </div>
            <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10">
              <p className="text-2xl font-bold font-mono text-blue-400">{sessionAccuracy}%</p>
              <p className="text-[10px] uppercase font-bold text-gray-400 mt-0.5">Accuracy</p>
            </div>
            <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10">
              <p className="text-2xl font-bold font-mono text-amber-400">{maxStreak}</p>
              <p className="text-[10px] uppercase font-bold text-gray-400 mt-0.5">Best Streak</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onComplete}
            className="w-full py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-extrabold text-sm transition-transform active:scale-[0.98] cursor-pointer shadow-lg"
          >
            Return to Repertoire
          </button>
        </motion.div>
      </div>
    );
  }

  // =========================================================================
  // VIEW: FULL-SCREEN IMMERSIVE TRAINING SESSION (ChessAtlas Exact Style)
  // =========================================================================
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#0B0F18] text-white select-none overflow-hidden">
      {/* Top Session Progress Bar */}
      <div className="h-1.5 w-full bg-white/10 shrink-0">
        <div
          className="h-full bg-emerald-500 transition-all duration-500 ease-out"
          style={{ width: `${sessionProgressPct}%` }}
        />
      </div>

      {/* Top Header Bar */}
      <header className="px-4 sm:px-6 py-3 border-b border-white/[0.08] bg-[#0E131F] flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1 rounded-lg shrink-0">
            <Target size={14} weight="duotone" />
            <span>
              Line {currentLineIndex + 1} / {trainingLines.length}
            </span>
          </div>

          {detectedOpening?.eco && (
            <span className="hidden sm:inline-flex items-center rounded-md bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[11px] font-mono font-extrabold text-amber-300 shrink-0">
              {detectedOpening.eco}
            </span>
          )}

          <div className="min-w-0 flex-1">
            <h2 className="text-xs sm:text-sm font-extrabold text-white truncate">
              {detectedOpening?.name || activeLine?.title || chapterTitle || repertoireName || 'Repertoire Line'}
            </h2>
            <p className="text-[11px] text-gray-400 truncate">
              {repertoireName ? `${repertoireName} · ` : ''}
              {activeLine?.title || chapterTitle || 'Main Line'}
            </p>
          </div>
        </div>

        {/* Center/Right Controls: Coverage + Mode Switcher + SRS + Streak + Exit */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {/* Chapter Coverage Pill */}
          <div
            className="hidden md:flex items-center gap-1.5 text-[11px] font-mono font-bold bg-emerald-500/10 text-emerald-300 border border-emerald-500/25 px-2.5 py-1 rounded-lg"
            title={`${chapterCoverage.learned} / ${chapterCoverage.total} repertoire positions prepped`}
          >
            <Layers className="h-3 w-3 text-emerald-400" />
            <span>{chapterCoverage.coveragePct}% covered</span>
          </div>

          {/* Guided Learn vs Recall Review Mode Toggle (ChessAtlas mode switcher) */}
          <div className="flex items-center gap-0.5 rounded-lg border border-white/10 bg-white/5 p-0.5 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setTrainingMode('learn')}
              className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                trainingMode === 'learn'
                  ? 'bg-emerald-500 text-stone-950 shadow-sm'
                  : 'text-gray-400 hover:text-white'
              }`}
              title="Guided mode with move arrows"
            >
              Learn
            </button>
            <button
              type="button"
              onClick={() => setTrainingMode('review')}
              className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                trainingMode !== 'learn'
                  ? 'bg-amber-400 text-stone-950 shadow-sm'
                  : 'text-gray-400 hover:text-white'
              }`}
              title="Recall mode from memory"
            >
              Review
            </button>
          </div>

          {/* SRS Schedule Settings pill */}
          {onOpenSrsSettings && (
            <button
              type="button"
              onClick={onOpenSrsSettings}
              className="hidden sm:flex items-center gap-1.5 text-[11px] font-bold bg-white/5 hover:bg-white/10 text-gray-300 border border-white/10 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
              title="Configure SRS 1/3/7/14/30 day intervals"
            >
              <SlidersHorizontal className="h-3 w-3 text-amber-400" />
              <span>
                {srsSettings.mode === 'steps'
                  ? `SRS ${srsSettings.stepsDays.join('·')}d`
                  : 'FSRS-6'}
              </span>
            </button>
          )}

          {/* Streak Flame Badge */}
          <div className="flex items-center gap-1 text-xs font-bold font-mono bg-amber-500/15 text-amber-300 border border-amber-500/30 px-2.5 py-1 rounded-full shadow-inner">
            <Fire size={15} weight="fill" className="text-amber-400 animate-pulse" />
            <span>{streak}</span>
          </div>

          {/* Floating XP Animation */}
          <AnimatePresence>
            {floatingXP && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.8 }}
                animate={{ opacity: 1, y: -8, scale: 1.1 }}
                exit={{ opacity: 0, y: -20 }}
                className="pointer-events-none text-emerald-400 font-black text-sm font-mono drop-shadow-[0_0_8px_rgba(52,211,153,0.8)]"
              >
                +{floatingXP.amount} XP
              </motion.div>
            )}
          </AnimatePresence>

          <button
            type="button"
            onClick={onComplete}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors ml-1"
            title="Exit Training (Escape)"
          >
            <X size={18} />
          </button>
        </div>
      </header>

      {/* Main Responsive Layout: ChessBoard Left/Center + Training Panel Right */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row items-center justify-center p-3 sm:p-5 lg:p-6 gap-4 lg:gap-8 overflow-y-auto">
        {/* Left Column: Board + Material Bars */}
        <div className="flex flex-col items-center justify-center w-full max-w-[560px] gap-2.5">
          {/* Top Player Material Bar */}
          {boardMaterial && (
            <MaterialDifferenceBar
              material={orientation === 'white' ? boardMaterial.black : boardMaterial.white}
              pieceColor={orientation === 'white' ? 'white' : 'black'}
              playerName={orientation === 'white' ? 'Opponent (Black)' : 'You (Black)'}
              className="w-full px-1"
            />
          )}

          {/* Interactive ChessBoard Container */}
          <div className="aspect-square relative w-full rounded-2xl overflow-hidden border border-white/10 shadow-2xl bg-[#141B29]">
            <ChessBoard
              fen={displayedFen}
              orientation={orientation}
              onMove={canUserPlay ? handleMove : undefined}
              interactive={canUserPlay}
              lastMove={lastMoveHighlight}
              arrows={effectiveArrows}
              correctSquares={correctSquares}
              incorrectSquares={incorrectSquares}
              alternativeSquares={alternativeSquares}
              dimmed={previewMoveIdx !== null}
            />

            {/* Floating "Back to current position" pill when previewing historical breadcrumb move (ChessAtlas Kr) */}
            {previewMoveIdx !== null && (
              <div className="absolute top-3 inset-x-0 z-40 flex justify-center pointer-events-none">
                <button
                  type="button"
                  onClick={() => setPreviewMoveIdx(null)}
                  className="pointer-events-auto flex items-center gap-1.5 rounded-full bg-stone-950/90 hover:bg-stone-900 border border-white/20 px-4 py-1.5 text-xs font-bold text-white shadow-xl transition-transform active:scale-95 cursor-pointer"
                >
                  <ArrowCounterClockwise size={14} className="text-amber-400" />
                  <span>Back to current position</span>
                </button>
              </div>
            )}
          </div>

          {/* Bottom Player Material Bar */}
          {boardMaterial && (
            <MaterialDifferenceBar
              material={orientation === 'white' ? boardMaterial.white : boardMaterial.black}
              pieceColor={orientation === 'white' ? 'black' : 'white'}
              playerName={orientation === 'white' ? 'You (White)' : 'Opponent (White)'}
              className="w-full px-1"
            />
          )}
        </div>

        {/* Right Column: Repertoire Prep Studio Panel */}
        <div className="w-full lg:w-[460px] rounded-2xl border border-white/10 bg-[#0E131F] p-4 sm:p-5 flex flex-col justify-between gap-3.5 shadow-xl">
          <div className="flex flex-col gap-3.5">
            {/* Chapter Prep Coverage Strip */}
            <div className="px-3.5 py-2.5 rounded-xl bg-white/[0.025] border border-white/[0.08] flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-bold text-gray-300 flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Chapter Prep Coverage</span>
                </span>
                <span className="font-mono font-bold text-white">
                  {chapterCoverage.learned}/{chapterCoverage.total}{' '}
                  <span className="text-emerald-400">({chapterCoverage.coveragePct}%)</span>
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-black/50 overflow-hidden flex">
                {chapterCoverage.total > 0 && (
                  <>
                    <div
                      className="h-full bg-emerald-500 transition-all duration-300"
                      style={{
                        width: `${(chapterCoverage.mastered / chapterCoverage.total) * 100}%`,
                      }}
                    />
                    <div
                      className="h-full bg-amber-400 transition-all duration-300"
                      style={{
                        width: `${(chapterCoverage.due / chapterCoverage.total) * 100}%`,
                      }}
                    />
                  </>
                )}
              </div>
              <div className="flex items-center justify-between text-[10px] font-mono text-gray-400">
                <span className="text-emerald-400/90">{chapterCoverage.mastered} Mastered</span>
                <span className="text-amber-300/90">{chapterCoverage.due} Due</span>
                <span>{chapterCoverage.unseen} New</span>
              </div>
            </div>

            {/* Opening Prep Coach Narration & Idea Box */}
            <div className="flex flex-col gap-2.5 p-3.5 rounded-xl bg-white/[0.03] border border-white/10">
              <div className="flex items-start gap-3">
                <div
                  className={`p-2 rounded-xl shrink-0 ${
                    coachExpression === 'happy'
                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                      : coachExpression === 'sad'
                      ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                      : coachExpression === 'thinking'
                      ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                      : 'bg-white/10 text-gray-300'
                  }`}
                >
                  {coachExpression === 'happy' ? (
                    <Smiley size={24} weight="fill" />
                  ) : coachExpression === 'sad' ? (
                    <SmileySad size={24} weight="fill" />
                  ) : (
                    <SmileyMeh size={24} weight="fill" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-0.5">
                    <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400">
                      {phase === 'retrying_missed' || phase === 'preparing_retry'
                        ? 'Missed Move Drill'
                        : trainingMode === 'learn'
                        ? 'Opening Prep Coach'
                        : 'Repertoire Recall'}
                    </span>
                    {phase === 'retrying_missed' && (
                      <span className="rounded bg-amber-500/20 border border-amber-500/30 px-1.5 py-0.5 text-[10px] font-mono font-bold text-amber-300">
                        Retry {retryQueueIdx + 1}/{missedSteps.length}
                      </span>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm font-semibold text-white leading-relaxed">
                    {phase === 'preparing_retry' ? (
                      <span className="text-amber-300">
                        Let&apos;s reinforce {missedSteps.length} tricky move{missedSteps.length > 1 ? 's' : ''} before wrapping up this line!
                      </span>
                    ) : alternativeMoveBanner ? (
                      <span className="text-amber-300">{alternativeMoveBanner}</span>
                    ) : wrongMoveFeedback ? (
                      <span className="text-rose-300">{wrongMoveFeedback}</span>
                    ) : phase === 'line_complete' ? (
                      <span className="text-emerald-300">
                        Variation prepped! Every move in this line is saved to memory.
                      </span>
                    ) : phase === 'retrying_missed' ? (
                      <span className="text-amber-200">
                        Recall your prepared repertoire move for this position.
                      </span>
                    ) : phase === 'opponent_thinking' ? (
                      <span className="text-blue-300">
                        Opponent is responding with {orientation === 'white' ? 'Black' : 'White'}...
                      </span>
                    ) : isUserTurn ? (
                      <span>
                        {trainingMode === 'learn' && expectedMove ? (
                          <>
                            Prep move: Play{' '}
                            <strong className="font-mono text-emerald-400">
                              {expectedMove.san}
                              {currentMoveContext.nag ? currentMoveContext.nag : ''}
                            </strong>{' '}
                            <span className="text-gray-400 font-normal">
                              (step {stepIndex + 1}/{activeLine?.moves.length || 1})
                            </span>
                          </>
                        ) : (
                          <>
                            Your turn: Recall {orientation}&apos;s prep move{' '}
                            <span className="text-gray-400 font-normal">
                              (step {stepIndex + 1}/{activeLine?.moves.length || 1})
                            </span>
                          </>
                        )}
                      </span>
                    ) : (
                      <span>Preparing next position...</span>
                    )}
                  </p>
                </div>
              </div>

              {/* Prep Idea / Repertoire Note / Opening Book Context */}
              {(() => {
                const { canRevealMoveNote, edgeComment, targetComment, positionComment, bookSummary } =
                  currentMoveContext;
                const moveNote = canRevealMoveNote ? edgeComment || targetComment : '';
                if (moveNote) {
                  return (
                    <div className="px-2.5 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-start gap-2 text-[11px] text-emerald-100 leading-relaxed">
                      <BookOpen className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{moveNote}</span>
                    </div>
                  );
                }
                if (positionComment) {
                  return (
                    <div className="px-2.5 py-2 rounded-lg bg-white/[0.04] border border-white/10 flex items-start gap-2 text-[11px] text-gray-200 leading-relaxed">
                      <BookOpen className="h-3.5 w-3.5 text-amber-400 shrink-0 mt-0.5" />
                      <span>{positionComment}</span>
                    </div>
                  );
                }
                if (canRevealMoveNote && bookSummary) {
                  return (
                    <div className="px-2.5 py-1.5 rounded-lg bg-black/30 border border-white/[0.06] flex items-center justify-between gap-2 text-[11px] font-mono text-gray-300">
                      <span className="flex items-center gap-1.5 truncate">
                        <BookOpen className="h-3.5 w-3.5 text-blue-400 shrink-0" />
                        <span className="truncate">
                          Book: <strong className="text-white">{bookSummary.san}</strong> ({bookSummary.popularityPct}%)
                        </span>
                      </span>
                      <span className="shrink-0 text-[10px] text-gray-400">
                        {bookSummary.whitePct}%W / {bookSummary.drawPct}%D / {bookSummary.blackPct}%B
                      </span>
                    </div>
                  );
                }
                if (detectedOpening) {
                  return (
                    <div className="px-2.5 py-1.5 rounded-lg bg-black/30 border border-white/[0.06] flex items-center gap-2 text-[11px] text-gray-300">
                      <BookOpen className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                      <span className="truncate">
                        <strong className="font-mono text-amber-300">{detectedOpening.eco}</strong> ·{' '}
                        {detectedOpening.name}
                      </span>
                    </div>
                  );
                }
                return null;
              })()}
            </div>

            {/* Prepared Branches Strip when at a branching node */}
            {siblingBranches.length > 1 && (
              <div className="px-3 py-2 rounded-xl bg-white/[0.025] border border-white/[0.08] flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-[10px] uppercase tracking-wider font-bold text-gray-400">
                  <span className="flex items-center gap-1.5">
                    <GitBranch className="h-3 w-3 text-amber-400" />
                    <span>Branches at this position ({siblingBranches.length})</span>
                  </span>
                  <span className="text-[10px] font-normal normal-case text-gray-500">Click to switch line</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {siblingBranches.map((branch) => {
                    const canSwitch = !branch.isActiveLineMove && branch.lineIndex >= 0;
                    return (
                      <button
                        key={`${branch.san}-${branch.uci}`}
                        type="button"
                        disabled={!canSwitch}
                        onClick={() => {
                          if (canSwitch) loadLine(branch.lineIndex);
                        }}
                        className={`px-2 py-0.5 rounded-md font-mono text-[11px] font-bold transition-colors ${
                          branch.isActiveLineMove
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                            : canSwitch
                            ? 'bg-white/5 hover:bg-amber-500/20 text-gray-300 hover:text-amber-200 border border-white/10 cursor-pointer'
                            : 'bg-white/5 text-gray-500 border border-white/5'
                        }`}
                        title={
                          branch.isActiveLineMove
                            ? 'Current line move'
                            : canSwitch
                            ? `Switch to variation with ${branch.san}`
                            : branch.san
                        }
                      >
                        {branch.san}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Alternative Repertoire Move Banner (ChessAtlas Ca in useVariationPage-DuKpsf-3.js) */}
            {alternativeMoveBanner && (
              <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-500/35 flex items-center gap-2 text-xs text-amber-200 font-medium">
                <Sparkle size={16} weight="fill" className="text-amber-400 shrink-0" />
                <span>{alternativeMoveBanner}</span>
              </div>
            )}

            {/* Preparing Missed-Move Retry Progress Card (ChessAtlas preparing_retry) */}
            {phase === 'preparing_retry' && (
              <div className="p-3.5 rounded-xl bg-amber-500/15 border border-amber-500/35 flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs font-bold text-amber-300">
                  <span>Preparing missed moves drill...</span>
                  <span className="font-mono">{missedSteps.length} to review</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-black/40 overflow-hidden">
                  <motion.div
                    initial={{ width: '0%' }}
                    animate={{ width: '100%' }}
                    transition={{ duration: 1.35, ease: 'linear' }}
                    className="h-full bg-amber-400 rounded-full"
                  />
                </div>
              </div>
            )}

            {/* 2-Tab Prep Body: Move Trail | Mini Variation Tree (Lines) */}
            <div className="flex flex-col gap-2">
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-black/40 border border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setRightPanelTab('trail')}
                  className={`py-1.5 px-2.5 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    rightPanelTab === 'trail'
                      ? 'bg-white/10 text-white shadow-sm'
                      : 'text-gray-400 hover:text-gray-200'
                  }`}
                >
                  <span>Move Trail</span>
                  <span className="font-mono text-[10px] text-gray-400">
                    {stepIndex}/{activeLine?.moves.length || 0}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setRightPanelTab('tree')}
                  className={`py-1.5 px-2.5 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    rightPanelTab === 'tree'
                      ? 'bg-white/10 text-white shadow-sm'
                      : 'text-gray-400 hover:text-gray-200'
                  }`}
                >
                  <GitBranch className="h-3 w-3 text-emerald-400" />
                  <span>Lines ({trainingLines.length})</span>
                </button>
              </div>

              {rightPanelTab === 'trail' ? (
                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-1 p-2.5 rounded-xl bg-black/30 border border-white/[0.06] text-xs font-mono min-h-[60px] max-h-[160px] overflow-y-auto">
                    {playedMoves.length === 0 ? (
                      <span className="text-gray-500 text-xs italic px-1">
                        Starting position — make the first move or watch opponent open
                      </span>
                    ) : (
                      playedMoves.map((m, idx) => {
                        const isPreviewed = previewMoveIdx === idx;
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setPreviewMoveIdx(isPreviewed ? null : idx)}
                            className={`inline-flex items-center px-2 py-0.5 rounded-md font-semibold text-xs transition-all cursor-pointer ${
                              isPreviewed
                                ? 'bg-amber-400 text-stone-950 ring-2 ring-amber-300 shadow-sm'
                                : m.turn === orientation
                                ? m.isCorrect
                                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/30'
                                  : 'bg-amber-500/20 text-amber-300 border border-amber-500/30 hover:bg-amber-500/30'
                                : 'bg-blue-500/15 text-blue-300 border border-blue-500/25 hover:bg-blue-500/25'
                            }`}
                            title="Click to preview this position on the board"
                          >
                            {m.turn === 'white' ? `${Math.floor(idx / 2) + 1}. ` : ''}
                            {m.san}
                          </button>
                        );
                      })
                    )}
                  </div>

                  {/* SRS next-review feedback */}
                  {lastSrsFeedback && (
                    <div className="px-3 py-1.5 rounded-lg bg-white/[0.03] border border-white/10 flex items-center justify-between text-[11px] font-mono text-gray-300">
                      <span>Spaced Repetition</span>
                      <span className="font-bold text-amber-300">{lastSrsFeedback}</span>
                    </div>
                  )}

                  {/* Hint Box (if active) */}
                  {showingHint && expectedMove && (
                    <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center gap-2 text-xs text-emerald-300 font-mono">
                      <Lightbulb size={16} className="text-emerald-400 shrink-0" />
                      <span>
                        Hint: Prepared move is <strong>{expectedMove.san}</strong>
                      </span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="max-h-[240px] overflow-y-auto flex flex-col gap-1.5 pr-0.5">
                  {trainingLines.map((line, idx) => {
                    const stats = lineCoverageList[idx] || {
                      learned: 0,
                      total: 0,
                      pct: 0,
                      isDue: false,
                      isMastered: false,
                    };
                    const isActive = idx === currentLineIndex;
                    return (
                      <button
                        key={line.id || idx}
                        type="button"
                        onClick={() => loadLine(idx)}
                        className={`w-full text-left p-2.5 rounded-xl border transition-colors cursor-pointer flex flex-col gap-1 ${
                          isActive
                            ? 'bg-emerald-500/15 border-emerald-500/40'
                            : 'bg-black/30 hover:bg-white/[0.05] border-white/[0.07]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-[10px] font-mono text-gray-500 shrink-0">
                              #{idx + 1}
                            </span>
                            <span className="text-xs font-bold text-white truncate">
                              {line.title}
                            </span>
                            {line.isMainLine && (
                              <span className="rounded bg-amber-500/20 border border-amber-500/30 px-1.5 py-0.2 text-[9px] font-bold uppercase text-amber-300 shrink-0">
                                Main
                              </span>
                            )}
                          </div>
                          <span
                            className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded shrink-0 ${
                              stats.isMastered
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : stats.isDue
                                ? 'bg-amber-500/20 text-amber-300'
                                : 'bg-white/5 text-gray-400'
                            }`}
                          >
                            {stats.isMastered
                              ? 'Mastered'
                              : stats.isDue
                              ? 'Due'
                              : `${stats.pct}%`}
                          </span>
                        </div>
                        <p className="text-[11px] font-mono text-gray-400 truncate">
                          {line.formattedMoves}
                        </p>
                        <div className="h-1 w-full rounded-full bg-black/50 overflow-hidden">
                          <div
                            className={`h-full transition-all duration-300 ${
                              stats.isMastered
                                ? 'bg-emerald-500'
                                : stats.isDue
                                ? 'bg-amber-400'
                                : 'bg-blue-400'
                            }`}
                            style={{ width: `${stats.pct}%` }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Action CTAs and Navigation */}
          <div className="flex flex-col gap-2 pt-2 border-t border-white/[0.08]">
            {phase === 'line_complete' ? (
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={handleNextLine}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 py-3.5 text-sm font-extrabold text-stone-950 transition-transform active:scale-[0.98] cursor-pointer shadow-lg"
                >
                  <span>Next Variation (Space)</span>
                  <ArrowRight size={18} weight="bold" />
                </button>
                <button
                  type="button"
                  onClick={handleRestartLine}
                  className="w-full flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 py-2.5 text-xs font-bold text-gray-300 hover:text-white transition-colors cursor-pointer"
                >
                  <ArrowCounterClockwise size={15} />
                  <span>Drill Again (R)</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleShowHint}
                  disabled={!canUserPlay || showingHint}
                  className="flex-1 flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 py-2.5 text-xs font-bold text-gray-300 hover:text-white transition-colors disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
                >
                  <Lightbulb size={16} className="text-amber-400" />
                  <span>Hint (H)</span>
                </button>

                <button
                  type="button"
                  onClick={handleShowSolution}
                  disabled={!canUserPlay}
                  className="flex-1 flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 py-2.5 text-xs font-bold text-gray-300 hover:text-white transition-colors disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
                >
                  <Eye size={16} className="text-blue-400" />
                  <span>Solution (S)</span>
                </button>

                <button
                  type="button"
                  onClick={handleRestartLine}
                  className="p-2.5 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white transition-colors cursor-pointer"
                  title="Restart Line (R)"
                >
                  <ArrowCounterClockwise size={16} />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
