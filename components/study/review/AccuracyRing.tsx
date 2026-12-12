const RADIUS = 34;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** A ring filled to the accuracy, with the figure in the middle. */
export default function AccuracyRing({
  accuracy,
  shown,
  className = 'size-20 sm:size-24',
}: {
  accuracy?: number | null;
  /** Text in the middle instead of "87.5%". */
  shown?: string;
  className?: string;
}) {
  const pct = accuracy == null ? null : Math.min(100, Math.max(0, accuracy));
  return (
    <svg viewBox="0 0 84 84" className={className} role="img">
      <circle cx="42" cy="42" r={RADIUS} fill="none" stroke="currentColor" strokeOpacity={0.15} strokeWidth="8" />
      {pct != null && (
        <circle
          cx="42"
          cy="42"
          r={RADIUS}
          fill="none"
          stroke="currentColor"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - pct / 100)}
          transform="rotate(-90 42 42)"
          className="text-win transition duration-700 ease-out"
        />
      )}
      <text x="42" y="47" textAnchor="middle" dominantBaseline="middle" className="fill-fg font-mono text-base font-extrabold">
        {shown ?? (pct != null ? `${pct.toFixed(1)}%` : '-')}
      </text>
    </svg>
  );
}
