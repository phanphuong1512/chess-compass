/**
 * The Chess Compass mark: a compass rose whose left half is a knight (ear and north point, neck and south
 * point). No background; the knight follows the text colour, so it works on both themes. The icons in
 * public/ are this drawing (home-screen icons on charcoal, since phones need a filled square).
 */
export default function BrandMark({ size = 28, className = '' }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={`shrink-0 ${className}`} aria-hidden="true">
      <path
        fillRule="evenodd"
        d="M36 0V32L28 38L20 40.5L15 41L12 45.5L8 45L3 39.5L5 33L12 23L17 15L26 10.5L28 3L31 8ZM15.5 25.5L22 26.5L24 20.5Z"
        fill="currentColor"
      />
      <path d="M36 32V64L21 56L22 47L28 38Z" fill="currentColor" opacity="0.72" />
      <path d="M36 0L45 23L36 32Z" fill="#9bd05f" />
      <path d="M64 32L45 23L36 32ZM36 64L45 41L36 32Z" fill="#74ab3d" />
      <path d="M64 32L45 41L36 32Z" fill="#4a7523" />
    </svg>
  );
}
