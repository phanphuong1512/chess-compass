/**
 * The Chess Compass mark: a king whose cross is a four-point compass star. No background; the king follows
 * the text colour, so it works on both themes. The icons in public/ are this drawing (home-screen icons on
 * charcoal, since phones need a filled square). It always stands beside the name and is raised a little:
 * the star is light and the crown heavy, so the geometric centre looks too low.
 */
export default function BrandMark({ size = 28, className = '' }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={`shrink-0 -translate-y-[12%] ${className}`} aria-hidden="true">
      <path d="M32 41L25 32L8 24L15 50H32ZM32 53H14L11 64H32Z" fill="currentColor" />
      <path d="M32 41L39 32L56 24L49 50H32ZM32 53H50L53 64H32Z" fill="currentColor" opacity="0.72" />
      <path d="M32 0V19H13L27 14ZM51 19H32L37 14Z" fill="#9bd05f" />
      <path d="M32 0V19L37 14ZM32 38V19L27 24Z" fill="#74ab3d" />
      <path d="M51 19H32V38L37 24ZM13 19H32L27 24Z" fill="#4a7523" />
    </svg>
  );
}
