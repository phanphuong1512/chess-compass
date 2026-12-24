'use client';

import { useBoardPrefs } from './useBoardPrefs';
import { useI18n } from '@/components/i18n/I18nProvider';
import { tk } from '@/lib/i18n';
import React, { useEffect, useLayoutEffect, useRef, useState, useCallback, useMemo } from 'react';
import { usePathname } from 'next/navigation';
import { Chess, type Square, type Move } from 'chess.js';
import { nearestBadge, splitArrowBadge, spreadBadges } from '@/lib/chess/arrowBadgeLayout';
import { ClassificationIcon } from '@/components/icons/MoveClassificationIcons';
import { Chessground } from 'chessground';
import type { Api } from 'chessground/api';
import type { Config } from 'chessground/config';
import type { DrawShape } from 'chessground/draw';
import type { Key } from 'chessground/types';
import { motion, AnimatePresence } from 'framer-motion';
import { boardSize, BOARD_DEFAULT_MAX, dragBoardSize, parseStoredSize } from '@/lib/chess/boardSize';
import { motionStyleById } from '@/lib/board/prefs';
import { landingOn, playLanding } from '@/lib/board/motionEffect';
import { playMoveSound, playCaptureSound, playErrorSound, soundForChange } from '@/lib/chess/audio';

import type { BoardArrowBadgeTone } from '@/lib/chess/builderArrows';

const NO_ARROWS: Array<{
  from: string;
  to: string;
  color: string;
  badge?: string;
  badgeTone?: BoardArrowBadgeTone;
  label?: string;
}> = [];
const NO_CIRCLES: NonNullable<ChessBoardProps['circles']> = [];
const NO_TINT: string[] = [];

export interface ClassificationBadge {
  square: string;
  color: string;
  glyph?: string;
  icon?: string;
  classification?: string;
}

export interface BoardHeatmapTag {
  square: string;
  label: string;
  color: string;
}

interface ChessBoardProps {
  fen: string;
  onMove?: (move: { from: string; to: string; san: string; promotion?: string }) => void;
  onSelectSquare?: (square: string | null) => void;
  orientation?: 'white' | 'black';
  interactive?: boolean;
  lastMove?: { from: string; to: string } | null;
  arrows?: Array<{
    from: string;
    to: string;
    color: string;
    badge?: string;
    badgeTone?: BoardArrowBadgeTone;
    label?: string;
  }>;
  /** Squares circled on the board (lessons, line plans); blue unless a colour is given. */
  circles?: Array<string | { square: string; color: 'red' | 'blue' | 'green' }>;
  /** Squares softly tinted: the space a piece controls in a lesson. */
  tinted?: string[];
  /** Squares filled strongly: what the plan is about. */
  keySquares?: string[];
  showCoordinates?: boolean;
  classificationBadge?: ClassificationBadge | null;
  pieceBadges?: ClassificationBadge[] | null;
  heatmapTags?: BoardHeatmapTag[] | null;
  correctSquares?: [string, string] | null;
  incorrectSquares?: [string, string] | null;
  alternativeSquares?: [string, string] | null;
  dimmed?: boolean;
  /** Wooden knock on every move, the user's and the ones the page plays. Default on. */
  sound?: boolean;
  /** Corner handle to resize the board; the size is remembered per page. Default on. */
  resizable?: boolean;
  /** Largest size before the user resizes it. Default 640. */
  maxSize?: number;
  /** The size the user dragged the board to (null when it follows its column), so a parent can centre the board with its side bars. */
  onChosenSize?: (size: number | null) => void;
  /** Unclamped container used as the max room when the parent narrows a wrapper around the board on `onChosenSize`. */
  boundsRef?: React.RefObject<HTMLElement | null>;
  /** Horizontal pixels reserved inside `boundsRef` beside the board (eval bar, gaps, tools). */
  boundsInset?: number;
  /** Keep the board inside the window, leaving this many pixels below it. */
  fitViewport?: number;
  /** Where a board smaller than its column sits. 'start' keeps it against an eval bar; 'end' is centred on phones and against the right edge from lg up. */
  align?: 'center' | 'start' | 'end';
}

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

const PROMOTION_LABEL = { q: tk('Promote to a queen'), r: tk('Promote to a rook'), b: tk('Promote to a bishop'), n: tk('Promote to a knight') } as const;

export default function ChessBoard({
  fen,
  onMove,
  onSelectSquare,
  orientation = 'white',
  interactive = true,
  lastMove = null,
  arrows = NO_ARROWS,
  circles = NO_CIRCLES,
  tinted = NO_TINT,
  keySquares = NO_TINT,
  showCoordinates = true,
  classificationBadge = null,
  pieceBadges = null,
  heatmapTags = null,
  correctSquares = null,
  incorrectSquares = null,
  alternativeSquares = null,
  dimmed = false,
  sound = true,
  resizable = true,
  maxSize = BOARD_DEFAULT_MAX,
  fitViewport,
  align = 'center',
  onChosenSize,
  boundsRef,
  boundsInset = 0,
}: ChessBoardProps) {
  const { t } = useI18n();
  const [boardPrefs] = useBoardPrefs();
  const motionStyle = motionStyleById(boardPrefs.motion);
  const motionRef = useRef(motionStyle);
  motionRef.current = motionStyle;
  // Placement last drawn, so a landing touch plays once per real move and not on a snap-back.
  const placementRef = useRef<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const outerRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname() || '/';
  const sizeKey = `cc_board_size:${pathname}`;
  const [room, setRoom] = useState<{ available: number; boundsAvailable: number | null; dpr: number } | null>(null);
  const [chosen, setChosen] = useState<number | null>(null);
  const dragRef = useRef<{ x: number; y: number; size: number } | null>(null);

  useEffect(() => {
    if (!resizable) return;
    try {
      setChosen(parseStoredSize(localStorage.getItem(sizeKey)));
    } catch {
      setChosen(null);
    }
  }, [resizable, sizeKey]);

  // The room the board may take: the width it is given (or its unclamped bounds container when
  // resized), and, when asked, the window height left below its top edge.
  useIsoLayoutEffect(() => {
    const el = outerRef.current;
    if (!el) return;
    const clampViewport = (width: number, boundsEl?: HTMLElement | null) => {
      let next = width;
      if (fitViewport !== undefined) {
        const top = el.getBoundingClientRect().top;
        next = Math.min(next, Math.max(0, window.innerHeight - top - fitViewport));
      }
      if (boundsEl && window.innerWidth >= 1024) {
        const elTop = el.getBoundingClientRect().top;
        const bRect = boundsEl.getBoundingClientRect();
        const usedAbove = Math.max(0, elTop - bRect.top);
        const maxH = Math.max(120, bRect.height - usedAbove - 52);
        next = Math.min(next, maxH);
      }
      return next;
    };
    const measure = () => {
      const boundsEl = boundsRef?.current ?? null;
      const available = clampViewport(el.clientWidth, boundsEl);
      const boundsAvailable = boundsEl
        ? clampViewport(Math.max(0, boundsEl.clientWidth - boundsInset), boundsEl)
        : null;
      const dpr = window.devicePixelRatio || 1;
      setRoom((prev) =>
        prev &&
        prev.available === available &&
        prev.boundsAvailable === boundsAvailable &&
        prev.dpr === dpr
          ? prev
          : { available, boundsAvailable, dpr }
      );
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    if (boundsRef?.current && boundsRef.current !== el) ro.observe(boundsRef.current);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [fitViewport, boundsRef, boundsInset]);

  const activeAvailable = room
    ? resizable && chosen !== null && room.boundsAvailable !== null
      ? room.boundsAvailable
      : room.available
    : null;
  const size =
    room && activeAvailable !== null
      ? boardSize({ available: activeAvailable, chosen: resizable ? chosen : null, defaultMax: maxSize, dpr: room.dpr })
      : null;

  useEffect(() => {
    if (!size) return;
    const raf = requestAnimationFrame(() => {
      groundRef.current?.redrawAll();
    });
    const tId = window.setTimeout(() => {
      groundRef.current?.redrawAll();
    }, 120);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(tId);
    };
  }, [size]);

  const reportedSize = resizable && chosen !== null && size ? size : null;
  useIsoLayoutEffect(() => {
    onChosenSize?.(reportedSize);
  }, [reportedSize, onChosenSize]);

  const saveChosen = (next: number | null) => {
    setChosen(next);
    try {
      if (next === null) localStorage.removeItem(sizeKey);
      else localStorage.setItem(sizeKey, String(Math.round(next)));
    } catch {
      // storage unavailable: the size lasts for this page only
    }
  };

  const onResizeStart = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!size) return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { x: e.clientX, y: e.clientY, size };
  };
  const onResizeMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d) return;
    setChosen(dragBoardSize(d.size, e.clientX - d.x, e.clientY - d.y));
  };
  const onResizeEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    dragRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (size) saveChosen(size);
  };
  const onResizeKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!size) return;
    const step = e.shiftKey ? 64 : 16;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') saveChosen(size + step);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') saveChosen(size - step);
    else if (e.key === 'Home') saveChosen(null);
    else return;
    e.preventDefault();
  };
  const groundRef = useRef<Api | null>(null);
  const [promotionPending, setPromotionPending] = useState<{ from: Key; dest: Key } | null>(null);

  // The position after the user's own move, kept on screen while the page leaves `fen` as it
  // is and turns the board off (a solved puzzle). While the board stays interactive the page
  // owns the position, so a move it did not accept snaps back, as on Lichess.
  const [ownMove, setOwnMove] = useState<{ base: string; fen: string; from: string; to: string } | null>(null);
  const [moveNonce, setMoveNonce] = useState(0);
  const shownFen = !interactive && ownMove && ownMove.base === fen ? ownMove.fen : fen;

  const chess = useMemo(() => {
    try {
      return new Chess(shownFen);
    } catch {
      return new Chess();
    }
  }, [shownFen]);

  // Sound for moves the page plays (opponent replies, stepping through a game). The user's own
  // move already knocked in handleAfterMove, so its echo through `fen` stays silent.
  const prevFenRef = useRef<string | null>(null);
  const ownFenRef = useRef<string | null>(null);
  const soundRef = useRef({ sound, hasLastMove: !!lastMove });
  soundRef.current = { sound, hasLastMove: !!lastMove };
  useEffect(() => {
    const prev = prevFenRef.current;
    prevFenRef.current = fen;
    const own = ownFenRef.current;
    ownFenRef.current = null;
    if (prev === null || !soundRef.current.sound || !soundRef.current.hasLastMove) return;
    if (own && own.split(' ')[0] === fen.split(' ')[0]) return;
    const kind = soundForChange(prev, fen);
    if (kind === 'capture') playCaptureSound();
    else if (kind === 'move') playMoveSound();
  }, [fen]);

  // Compute legal destination squares for the active turn
  const legalDests = useMemo(() => {
    if (!interactive) return new Map<Key, Key[]>();
    const dests = new Map<Key, Key[]>();
    const moves = chess.moves({ verbose: true }) as Move[];
    for (const m of moves) {
      const from = m.from as Key;
      const to = m.to as Key;
      const list = dests.get(from) || [];
      list.push(to);
      dests.set(from, list);
    }
    return dests;
  }, [chess, interactive]);

  // Convert arrow coordinates to Chessground DrawShape
  const autoShapes = useMemo((): DrawShape[] => {
    return arrows.map((a) => {
      let brush = 'green';
      if (a.color === 'red' || a.color.includes('red') || a.color.includes('EF4444')) brush = 'red';
      else if (a.color === 'blue' || a.color.includes('blue') || a.color.includes('3B82F6')) brush = 'blue';
      else if (a.color === 'purple' || a.color.includes('purple') || a.color.includes('A855F7') || a.color.includes('9333EA')) brush = 'purple';
      else if (a.color === 'yellow' || a.color.includes('yellow') || a.color.includes('EAB308') || a.color.includes('F59E0B')) brush = 'yellow';
      else if (a.color === 'grey' || a.color === 'paleGrey') brush = 'paleGrey';
      return {
        orig: a.from as Key,
        dest: a.to as Key,
        brush,
      } as DrawShape;
    }).concat(circles.map((c) => (typeof c === 'string' ? { orig: c as Key, brush: 'blue' } : { orig: c.square as Key, brush: c.color })));
  }, [arrows, circles]);

  const handleAfterMove = useCallback(
    (orig: Key, dest: Key) => {
      const piece = chess.get(orig as Square);
      const game = new Chess(chess.fen());
      const isPromotion = piece?.type === 'p' && (dest[1] === '8' || dest[1] === '1');

      if (isPromotion) {
        setPromotionPending({ from: orig, dest });
        return;
      }

      try {
        const move = game.move({
          from: orig as Square,
          to: dest as Square,
        });

        if (move) {
          if (sound) {
            if (move.captured) playCaptureSound();
            else playMoveSound();
          }
          ownFenRef.current = game.fen();
          setOwnMove({ base: fen, fen: game.fen(), from: move.from, to: move.to });
          setMoveNonce((n) => n + 1);

          onMove?.({
            from: move.from,
            to: move.to,
            san: move.san,
          });
        }
      } catch {
        playErrorSound();
        // Revert board
        groundRef.current?.set({ fen: chess.fen() });
      }
    },
    [chess, fen, onMove, sound]
  );

  const handlePromotion = useCallback(
    (piece: 'q' | 'r' | 'b' | 'n') => {
      if (!promotionPending) return;
      const game = new Chess(chess.fen());
      try {
        const move = game.move({
          from: promotionPending.from as Square,
          to: promotionPending.dest as Square,
          promotion: piece,
        });

        if (move) {
          if (sound) {
            if (move.captured) playCaptureSound();
            else playMoveSound();
          }
          ownFenRef.current = game.fen();
          setOwnMove({ base: fen, fen: game.fen(), from: move.from, to: move.to });
          setMoveNonce((n) => n + 1);

          onMove?.({
            from: move.from,
            to: move.to,
            san: move.san,
            promotion: piece,
          });
        }
      } catch {
        playErrorSound();
        groundRef.current?.set({ fen: chess.fen() });
      }
      setPromotionPending(null);
    },
    [promotionPending, chess, fen, onMove, sound]
  );

  // Initialize and update Chessground instance
  useEffect(() => {
    if (!containerRef.current) return;

    const turnColor = chess.turn() === 'w' ? 'white' : 'black';
    const check = chess.inCheck() ? turnColor : false;
    const shownLast = shownFen !== fen && ownMove ? ownMove : lastMove;
    const lastMoveArray = shownLast ? ([shownLast.from as Key, shownLast.to as Key] as [Key, Key]) : undefined;

    const config: Config = {
      fen: chess.fen(),
      orientation,
      turnColor,
      check,
      lastMove: lastMoveArray,
      coordinates: showCoordinates && boardPrefs.coordinates,
      animation: {
        enabled: motionStyle.durationMs > 0,
        duration: motionStyle.durationMs,
      },
      selectable: { enabled: true },
      draggable: { enabled: true, showGhost: true },
      highlight: { lastMove: true, check: true, custom: new Map([...tinted.map((s) => [s as Key, 'controlled'] as const), ...keySquares.map((s) => [s as Key, 'key-square'] as const)]) },
      movable: {
        free: false,
        color: interactive ? turnColor : undefined,
        dests: legalDests,
        showDests: true,
        events: {
          after: handleAfterMove,
        },
      },
      events: {
        move: (_orig, dest, captured) => {
          const m = motionRef.current;
          placementRef.current = groundRef.current?.getFen() ?? null;
          if (containerRef.current) playLanding(containerRef.current, dest, m.effect, !!captured, m.durationMs);
        },
        select: (key) => {
          onSelectSquare?.(key ?? null);
        },
      },
      drawable: {
        enabled: true,
        visible: true,
        autoShapes,
      },
    };

    const prevPlacement = placementRef.current;
    if (!groundRef.current) {
      groundRef.current = Chessground(containerRef.current, config);
    } else {
      groundRef.current.set(config);
    }
    const placement = chess.fen().split(' ')[0];
    placementRef.current = placement;
    if (prevPlacement && prevPlacement !== placement && shownLast && motionStyle.effect !== 'none') {
      const { landed, captured } = landingOn(prevPlacement, placement, shownLast.to);
      if (landed) playLanding(containerRef.current, shownLast.to, motionStyle.effect, captured, motionStyle.durationMs);
    }
  }, [chess, orientation, interactive, legalDests, lastMove, showCoordinates, boardPrefs.coordinates, motionStyle, autoShapes, tinted, keySquares, handleAfterMove, onSelectSquare, moveNonce, shownFen, fen, ownMove]);

  // Helper to convert algebraic square ("e4") to percentage CSS coordinates
  const getSquareStyle = useCallback(
    (square: string | undefined | null) => {
      if (!square || square.length < 2) return null;
      const file = square[0].toLowerCase();
      const rank = parseInt(square[1], 10);
      if (file < 'a' || file > 'h' || isNaN(rank) || rank < 1 || rank > 8) return null;

      const fileIdx = file.charCodeAt(0) - 97; // 0..7
      const rankIdx = rank - 1; // 0..7

      const col = orientation === 'white' ? fileIdx : 7 - fileIdx;
      const row = orientation === 'white' ? 7 - rankIdx : rankIdx;

      return {
        left: `${(col * 100) / 8}%`,
        top: `${(row * 100) / 8}%`,
        width: `${100 / 8}%`,
        height: `${100 / 8}%`,
      };
    },
    [orientation]
  );

  // Destination square badge overlay calculation
  const badgePosition = useMemo(
    () => getSquareStyle(classificationBadge?.square),
    [classificationBadge, getSquareStyle]
  );

  const [showEndBanner, setShowEndBanner] = useState(false);
  const hasEndBannerBadge = Boolean(pieceBadges && pieceBadges.length > 0);
  useEffect(() => {
    if (!hasEndBannerBadge) {
      setShowEndBanner(false);
      return;
    }
    setShowEndBanner(true);
    const id = window.setTimeout(() => setShowEndBanner(false), 1000);
    return () => window.clearTimeout(id);
  }, [hasEndBannerBadge, fen]);

  const getArrowBadgeStyle = useCallback(
    (from: string, to: string) => {
      const p1 = getSquareStyle(from);
      const p2 = getSquareStyle(to);
      if (!p1 || !p2) return null;
      const x1 = parseFloat(p1.left) + 6.25;
      const y1 = parseFloat(p1.top) + 6.25;
      const x2 = parseFloat(p2.left) + 6.25;
      const y2 = parseFloat(p2.top) + 6.25;
      const tPos = 0.62;
      return {
        left: `${x1 + (x2 - x1) * tPos}%`,
        top: `${y1 + (y2 - y1) * tPos}%`,
      };
    },
    [getSquareStyle]
  );

  const arrowBadges = useMemo(() => {
    const raw = arrows.flatMap((a) => {
      if (!a.badge) return [];
      const pos = getArrowBadgeStyle(a.from, a.to);
      if (!pos) return [];
      return [{ a, x: parseFloat(pos.left), y: parseFloat(pos.top), ...splitArrowBadge(a.badge) }];
    });
    const spread = spreadBadges(raw);
    return raw.map((r, i) => ({ ...r, ...spread[i] }));
  }, [arrows, getArrowBadgeStyle]);

  const [hoveredBadge, setHoveredBadge] = useState<number | null>(null);
  const trackBadgeHover = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.pointerType !== 'mouse' || arrowBadges.length < 2) return;
      const r = e.currentTarget.getBoundingClientRect();
      const hit = nearestBadge(arrowBadges, {
        x: ((e.clientX - r.left) / r.width) * 100,
        y: ((e.clientY - r.top) / r.height) * 100,
      });
      setHoveredBadge((prev) => (prev === hit ? prev : hit));
    },
    [arrowBadges]
  );

  // Clean up
  useEffect(() => {
    return () => {
      groundRef.current?.destroy();
      groundRef.current = null;
    };
  }, []);

  return (
    <div
      ref={outerRef}
      className="w-full min-w-0"
      // The board can move without a scroll or resize (a centred dialog growing), so chessground's
      // cached square bounds go stale and a click lands one square off. Re-measure on every press.
      onPointerDownCapture={() => groundRef.current?.state.dom.bounds.clear()}
      onTouchStartCapture={() => groundRef.current?.state.dom.bounds.clear()}
    >
    <div
      className={`relative ${align === 'center' ? 'mx-auto' : align === 'end' ? 'mx-auto lg:mr-0' : ''} group/board select-none transition-opacity duration-200 ${
        size ? '' : 'aspect-square w-full'
      } ${dimmed ? 'opacity-80' : ''}`}
      style={size ? { width: size, height: size } : { maxWidth: maxSize }}
      onPointerMove={trackBadgeHover}
      onPointerLeave={() => setHoveredBadge(null)}
    >
      {/* Chessground DOM container */}
      <div
        ref={containerRef}
        data-motion={motionStyle.effect}
        className="w-full h-full"
        style={{
          width: '100%',
          height: '100%',
        }}
      />

      {/* Square highlights for correct, wrong and alternative moves in training */}
      {correctSquares?.map((sq, idx) => {
        const pos = getSquareStyle(sq);
        if (!pos) return null;
        return (
          <div
            key={`correct-${sq}-${idx}`}
            className="pointer-events-none absolute z-20 bg-win/35 ring-2 ring-inset ring-win/70 transition"
            style={pos}
          />
        );
      })}
      {incorrectSquares?.map((sq, idx) => {
        const pos = getSquareStyle(sq);
        if (!pos) return null;
        return (
          <div
            key={`incorrect-${sq}-${idx}`}
            className="pointer-events-none absolute z-20 bg-loss/45 ring-2 ring-inset ring-loss/80 transition"
            style={pos}
          />
        );
      })}
      {alternativeSquares?.map((sq, idx) => {
        const pos = getSquareStyle(sq);
        if (!pos) return null;
        return (
          <div
            key={`alt-${sq}-${idx}`}
            className="pointer-events-none absolute z-20 bg-ink/40 ring-2 ring-inset ring-ink/80 transition"
            style={pos}
          />
        );
      })}

      {/* Destination square classification badge glyph */}
      {badgePosition && classificationBadge && (
        <>
          <div
            className="pointer-events-none absolute z-10"
            style={{
              left: badgePosition.left,
              top: badgePosition.top,
              width: badgePosition.width,
              height: badgePosition.height,
              backgroundColor: classificationBadge.color,
              opacity: 0.36,
            }}
          />
          <div
            className="pointer-events-none absolute z-30 flex items-start justify-end"
            style={{
              left: badgePosition.left,
              top: badgePosition.top,
              width: badgePosition.width,
              height: badgePosition.height,
            }}
          >
          {(() => {
            const g = (classificationBadge.classification ?? classificationBadge.glyph ?? '').toLowerCase();
            const known =
              g === 'book' ||
              g === 'brilliant' ||
              g === 'great' ||
              g === 'best' ||
              g === 'good' ||
              g === 'excellent' ||
              g === 'inaccuracy' ||
              g === 'mistake' ||
              g === 'blunder' ||
              g === 'miss' ||
              g === 'forced' ||
              g === 'correct' ||
              g === 'alternative' ||
              g === 'wrong'
                ? g
                : null;
            if (known) {
              return (
                <div
                  className="rounded-full"
                  style={{ transform: 'translate(35%, -35%)' }}
                >
                  <ClassificationIcon
                    classification={known}
                    size={36}
                  />
                </div>
              );
            }
            return (
              <div
                className="flex size-5 sm:size-6 items-center justify-center rounded-full font-black text-2xs sm:text-xs text-fg border border-fg/40 shadow-[0_2px_0_rgba(0,0,0,0.45)]"
                style={{ backgroundColor: classificationBadge.color, transform: 'translate(35%, -35%)' }}
              >
                {classificationBadge.glyph}
              </div>
            );
          })()}
        </div>
        </>
      )}

          {/* Badges on the kings once the game is over: crown, #, flag, clock or ½ */}
      {/* Badges on the kings once the game is over: crown, #, flag, clock or ½ */}
      {pieceBadges?.map((b, idx) => {
        const pos = getSquareStyle(b.square);
        if (!pos) return null;
        const isWin = b.icon === 'crown';
        const isMate = b.glyph === '#';
        const isFlag = b.icon === 'flag';
        const isClock = b.icon === 'clock';
        const isDraw = b.glyph === '½';
        const turnSide = fen.split(' ')[1] === 'w' ? 'w' : 'b';
        const bg = isWin ? 'var(--win)' : isDraw ? 'var(--draw)' : 'var(--loss)';
        const lip = isWin ? 'var(--win-lip)' : isDraw ? 'var(--draw-lip)' : 'var(--loss-lip)';
        return (
          <React.Fragment key={`piece-badge-${b.square}-${idx}`}>
            {(isWin || isMate || isFlag || isClock || (isDraw && showEndBanner)) && (
              <div
                className="pointer-events-none absolute z-10 transition-opacity duration-300"
                style={{
                  left: pos.left,
                  top: pos.top,
                  width: pos.width,
                  height: pos.height,
                  backgroundColor: bg,
                  opacity: 0.36,
                }}
              />
            )}
            <div
              className="pointer-events-none absolute z-30 flex items-start justify-end"
              style={pos}
            >
              {showEndBanner && (isWin || isMate || isDraw || isClock || isFlag) ? (
                <div
                  className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-extrabold tracking-tight shadow-md transition-all duration-300"
                  style={{ color: bg, transform: 'translate(25%, -45%)' }}
                >
                  {isWin ? 'Winner' : isDraw ? 'Draw' : isClock ? 'Timeout' : isFlag ? 'Resign' : 'Checkmate'}
                </div>
              ) : (
                <svg
                  width="32"
                  height="32"
                  viewBox="0 0 24 24"
                  fill="none"
                  className="shrink-0"
                  style={{ transform: 'translate(35%, -35%)' }}
                  aria-label={b.icon ?? b.glyph ?? ''}
                >
                  <circle cx="12" cy="13.5" r="10.5" fill={lip} />
                  <circle cx="12" cy="11" r="10.5" fill={bg} />
                  {isWin && (
                    <path
                      d="M6.8 14.8H17.2L18 8.6L14.8 11.4L12 7.2L9.2 11.4L6 8.6L6.8 14.8Z"
                      fill="#FFFFFF"
                    />
                  )}
                  {isFlag && (
                    <g stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="8" y1="6.5" x2="10.2" y2="16.2" />
                      <path d="M8.5 7.2C10.8 6.4 13.5 7.6 15.8 6.8L16.8 11.4C14.5 12.2 11.8 11 9.5 11.8Z" fill="#FFFFFF" stroke="none" />
                    </g>
                  )}
                  {isClock && (
                    <g stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round">
                      <circle cx="12" cy="11.2" r="4.8" />
                      <path d="M12 8.6V11.2L13.8 12.4" />
                    </g>
                  )}
                  {isMate && (
                    <g transform="rotate(-90 12 11)">
                      <path
                        d="M11.1 5.2H12.9V6.8H14.5V8.3H12.9V9.6C14.9 10.1 16.4 11.6 16.4 13.6C16.4 15.1 15.4 16.4 14 16.9L15.2 18.6H8.8L10 16.9C8.6 16.4 7.6 15.1 7.6 13.6C7.6 11.6 9.1 10.1 11.1 9.6V8.3H9.5V6.8H11.1V5.2Z"
                        fill={turnSide === 'b' ? '#111827' : '#FFFFFF'}
                      />
                    </g>
                  )}
                  {isDraw && (
                    <text x="12" y="11.5" textAnchor="middle" dominantBaseline="central" fill="#FFFFFF" fontWeight="800" fontSize="11">
                      ½
                    </text>
                  )}
                </svg>
              )}
            </div>
          </React.Fragment>
        );
      })}

      {/* Engine score labels on squares (heatmap) */}
      {heatmapTags?.map((tag) => {
        const pos = getSquareStyle(tag.square);
        if (!pos) return null;
        return (
          <div
            key={`heatmap-${tag.square}`}
            className="pointer-events-none absolute z-30 flex items-start justify-end p-0.5"
            style={pos}
          >
            <span
              className="rounded px-1 py-[1px] font-mono text-2xs sm:text-2xs font-black leading-none text-on-ink ring-1 ring-line/40"
              style={{ backgroundColor: tag.color }}
            >
              {tag.label}
            </span>
          </div>
        );
      })}

      {/* On-arrow labels: the value only, the full name on the label the pointer is near. */}
      {arrowBadges.map(({ a, x, y, name, short }, idx) => {
        const toneClass =
          a.badgeTone === 'popular'
            ? 'bg-warn text-on-mark border-black/25'
            : a.badgeTone === 'win' || a.badgeTone === 'both'
            ? 'bg-[#A855F7] text-white border-black/25'
            : a.badgeTone === 'repertoire'
            ? 'bg-win text-on-ink border-black/25'
            : a.badgeTone === 'engine'
            ? 'bg-[#3B82F6] text-white border-black/25'
            : 'bg-surface text-fg border-line-strong';
        const hot = hoveredBadge === idx;
        const full = name && (hot || arrowBadges.length === 1);
        return (
          <div
            key={`arrow-badge-${a.from}-${a.to}-${idx}`}
            className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 transition-opacity duration-150 ${
              hot ? 'z-40' : 'z-30'
            } ${hoveredBadge !== null && !hot ? 'opacity-40' : 'opacity-100'}`}
            style={{ left: `${x}%`, top: `${y}%` }}
          >
            <span
              className={`inline-block max-w-[16rem] truncate whitespace-nowrap rounded-full border px-1.5 py-[1px] text-2xs font-bold leading-tight tabular-nums shadow-sm ${toneClass} ${
                hot ? 'ring-2 ring-white/80 brightness-110' : ''
              }`}
            >
              {full ? `${name} · ${short}` : short}
            </span>
          </div>
        );
      })}

      {/* Interactive Promotion Dialog */}
      <AnimatePresence>
        {promotionPending && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="absolute inset-0 z-50 flex items-center justify-center bg-scrim"
          >
            <div className="flex gap-3 rounded-2xl bg-raised p-4 border border-fg/20 shadow-2xl">
              {(['q', 'r', 'b', 'n'] as const).map((p) => {
                const isWhite = chess.turn() === 'w';
                const roleClass = `${p === 'q' ? 'queen' : p === 'r' ? 'rook' : p === 'b' ? 'bishop' : 'knight'} ${isWhite ? 'white' : 'black'}`;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => handlePromotion(p)}
                    className="flex h-16 w-16 items-center justify-center rounded-xl bg-sunken p-2 transition-colors duration-150 hover:bg-fg/15 focus-visible:outline-2 focus-visible:outline-ink"
                    aria-label={t(PROMOTION_LABEL[p])}
                  >
                    {/* chessground styles only <piece> elements inside .cg-wrap, so render one */}
                    <div className="cg-wrap pointer-events-none relative h-12 w-12">
                      {React.createElement('piece', {
                        className: roleClass,
                        style: { width: '100%', height: '100%', transform: 'none', backgroundSize: 'contain', backgroundRepeat: 'no-repeat', backgroundPosition: 'center' },
                      })}
                    </div>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {resizable && size !== null && (
        <div
          role="slider"
          tabIndex={0}
          aria-label={t('Board size')}
          aria-valuenow={Math.round(size)}
          aria-valuemin={Math.min(160, room?.available ?? 160)}
          aria-valuemax={Math.round(room?.available ?? size)}
          title={t('Drag to resize the board. Double-click to reset.')}
          onPointerDown={onResizeStart}
          onPointerMove={onResizeMove}
          onPointerUp={onResizeEnd}
          onPointerCancel={onResizeEnd}
          onDoubleClick={() => saveChosen(null)}
          onKeyDown={onResizeKey}
          className="group hidden md:block absolute -bottom-3.5 -right-3.5 z-40 h-3.5 w-3.5 cursor-nwse-resize touch-none focus-visible:outline-offset-1"
        >
          {/* Sits just outside the board's bottom-right corner, so it never covers a square at any size:
              a small corner bracket that reads as "drag this corner". */}
          <svg
            viewBox="0 0 14 14"
            className="h-3.5 w-3.5 text-fg-3 opacity-50 transition-[opacity,color] group-hover/board:opacity-80 group-hover:!opacity-100 group-hover:text-ink group-focus-visible:!opacity-100 group-active:!opacity-100 group-active:text-ink"
            aria-hidden="true"
          >
            <path d="M2 12.5h10.5V2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      )}
    </div>
    </div>
  );
}
