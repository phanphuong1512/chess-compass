import type { MouseEvent } from 'react';
import { CLASSIFICATION_META, type MoveClassification, type MoveReviewItem } from '@/lib/chess/gameReview';

const VIEW_W = 800;
const PAD_X = 12;
const PAD_Y = 10;
/** Scores beyond ±8 pawns are drawn at the edge. */
const CAP_CP = 800;

/** Grades worth a dot on the curve. */
const MARKED = new Set<MoveClassification>(['brilliant', 'great', 'blunder', 'mistake', 'miss']);

/** Evaluation curve with phase dividers (Opening / Middlegame / Endgame) and error/highlight markers. */
export default function EvalChart({
  moves,
  currentPly,
  onSelectPly,
  height = 84,
  middlegameStartPly,
  endgameStartPly,
  openingLabel = 'Opening',
  middlegameLabel = 'Middlegame',
  endgameLabel = 'Endgame',
}: {
  moves: MoveReviewItem[];
  currentPly: number;
  onSelectPly: (ply: number) => void;
  height?: number;
  middlegameStartPly?: number | null;
  endgameStartPly?: number | null;
  openingLabel?: string;
  middlegameLabel?: string;
  endgameLabel?: string;
}) {
  const n = moves.length;
  if (n === 0) return null;

  const innerW = VIEW_W - PAD_X * 2;
  const halfH = (height - PAD_Y * 2) / 2;
  const midY = PAD_Y + halfH;
  const xForPly = (idx0: number) => PAD_X + (idx0 / Math.max(1, n - 1)) * innerW;

  const pts = moves.map((m, i) => {
    const cp = Math.max(-CAP_CP, Math.min(CAP_CP, m.evalAfterCp || 0));
    return {
      x: xForPly(i),
      y: midY - (cp / CAP_CP) * halfH,
      grade: m.classification,
      ply: i + 1,
    };
  });
  const line = pts.map((p, i) => `${i ? 'L' : 'M'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const area = `${line} L ${pts[n - 1].x.toFixed(1)} ${midY} L ${pts[0].x.toFixed(1)} ${midY} Z`;
  const cursor = currentPly > 0 && currentPly <= n ? pts[currentPly - 1] : null;

  const mgX = middlegameStartPly && middlegameStartPly > 1 && middlegameStartPly < n ? xForPly(middlegameStartPly - 1) : null;
  const egX = endgameStartPly && endgameStartPly > 1 && endgameStartPly < n ? xForPly(endgameStartPly - 1) : null;

  const pick = (e: MouseEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    onSelectPly(Math.min(n, Math.max(1, Math.round(((e.clientX - box.left) / box.width) * n))));
  };

  return (
    <div className="relative w-full cursor-pointer select-none overflow-hidden rounded-xl border border-line bg-canvas">
      <svg
        viewBox={`0 0 ${VIEW_W} ${height}`}
        preserveAspectRatio="none"
        className="block w-full"
        style={{ height }}
        onClick={pick}
      >
        <line
          x1={PAD_X}
          y1={midY}
          x2={VIEW_W - PAD_X}
          y2={midY}
          stroke="var(--line-strong)"
          strokeWidth="1.25"
          strokeDasharray="4 4"
        />
        {/* Phase vertical dividers */}
        {mgX !== null && (
          <line x1={mgX} y1={0} x2={mgX} y2={height} stroke="var(--line-strong)" strokeWidth="1" strokeDasharray="3 3" />
        )}
        {egX !== null && (
          <line x1={egX} y1={0} x2={egX} y2={height} stroke="var(--line-strong)" strokeWidth="1" strokeDasharray="3 3" />
        )}

        <path d={area} fill="var(--warn)" fillOpacity="0.16" />
        <path d={line} fill="none" stroke="var(--warn)" strokeWidth="2.25" strokeLinejoin="round" />

        {pts.map((p) => {
          if (!MARKED.has(p.grade)) return null;
          return (
            <circle
              key={p.ply}
              cx={p.x}
              cy={p.y}
              r={p.grade === 'blunder' || p.grade === 'brilliant' ? 4.5 : 3.75}
              fill={CLASSIFICATION_META[p.grade].dotColor}
              stroke="var(--surface)"
              strokeWidth="1.5"
            />
          );
        })}

        {cursor && (
          <>
            <line
              x1={cursor.x}
              y1={0}
              x2={cursor.x}
              y2={height}
              stroke="var(--fg)"
              strokeOpacity="0.7"
              strokeWidth="2"
            />
            <circle cx={cursor.x} cy={cursor.y} r="4.5" fill="var(--fg)" stroke="var(--canvas)" strokeWidth="1.5" />
          </>
        )}
      </svg>

      {/* Each phase is named under the point where it starts; a phase too short for its name goes without. */}
      <div className="relative h-5 border-t border-line text-2xs font-semibold text-fg-2" aria-hidden="true">
        {[
          { x: 0, end: mgX ?? egX ?? VIEW_W, label: openingLabel },
          { x: mgX, end: egX ?? VIEW_W, label: middlegameLabel },
          { x: egX, end: VIEW_W, label: endgameLabel },
        ].map(({ x, end, label }) =>
          x === null || end - x < VIEW_W * 0.15 ? null : (
            <span key={label} className="absolute top-0.5 truncate pl-2" style={{ left: `${(x / VIEW_W) * 100}%`, maxWidth: `${((end - x) / VIEW_W) * 100}%` }}>
              {label}
            </span>
          )
        )}
      </div>
    </div>
  );
}
