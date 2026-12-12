import type { MouseEvent } from 'react';
import type { MoveClassification, MoveReviewItem } from '@/lib/chess/gameReview';

const VIEW_W = 800;
const PAD_X = 12;
const PAD_Y = 8;
/** Scores beyond ±8 pawns are drawn at the edge. */
const CAP_CP = 800;

const ERROR_DOT: Partial<Record<MoveClassification, string>> = {
  blunder: '#E11D48',
  mistake: '#F97316',
  miss: '#EF4444',
  inaccuracy: '#EAB308',
};

/** White's evaluation after every move as a filled curve, errors as dots; click to jump to a move. */
export default function EvalChart({
  moves,
  currentPly,
  onSelectPly,
  height = 72,
}: {
  moves: MoveReviewItem[];
  currentPly: number;
  onSelectPly: (ply: number) => void;
  height?: number;
}) {
  const n = moves.length;
  if (n === 0) return null;

  const innerW = VIEW_W - PAD_X * 2;
  const halfH = (height - PAD_Y * 2) / 2;
  const midY = PAD_Y + halfH;
  const pts = moves.map((m, i) => {
    const cp = Math.max(-CAP_CP, Math.min(CAP_CP, m.evalAfterCp || 0));
    return { x: PAD_X + (i / Math.max(1, n - 1)) * innerW, y: midY - (cp / CAP_CP) * halfH, grade: m.classification };
  });
  const line = pts.map((p, i) => `${i ? 'L' : 'M'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const area = `${line} L ${pts[n - 1].x.toFixed(1)} ${midY} L ${pts[0].x.toFixed(1)} ${midY} Z`;
  const cursor = currentPly > 0 && currentPly <= n ? pts[currentPly - 1] : null;

  const pick = (e: MouseEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    onSelectPly(Math.min(n, Math.max(1, Math.round(((e.clientX - box.left) / box.width) * n))));
  };

  return (
    <div className="relative w-full cursor-pointer select-none overflow-hidden">
      <svg viewBox={`0 0 ${VIEW_W} ${height}`} preserveAspectRatio="none" className="block w-full" style={{ height }} onClick={pick}>
        <line x1={PAD_X} y1={midY} x2={VIEW_W - PAD_X} y2={midY} stroke="var(--line-strong)" strokeWidth="1.5" strokeDasharray="4 3" />
        <path d={area} fill="var(--win)" fillOpacity="0.2" />
        <path d={line} fill="none" stroke="var(--win)" strokeWidth="2" strokeLinejoin="round" />
        {pts.map((p, i) =>
          ERROR_DOT[p.grade] ? (
            <circle key={i} cx={p.x} cy={p.y} r={p.grade === 'blunder' ? 4 : 3.5} fill={ERROR_DOT[p.grade]} stroke="var(--surface)" strokeWidth="1.5" />
          ) : null
        )}
        {cursor && <line x1={cursor.x} y1={PAD_Y} x2={cursor.x} y2={height - PAD_Y} stroke="var(--ink)" strokeWidth="2.5" />}
      </svg>
    </div>
  );
}
