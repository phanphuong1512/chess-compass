/**
 * The Chess Compass mark: a solid knight with a compass needle, on a green tile with the bottom lip of the
 * site's buttons. The icons in public/ are this drawing; the 16 px favicon leaves the needle out.
 */
export default function BrandMark({ size = 28, className = '' }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={`shrink-0 ${className}`} aria-hidden="true">
      <rect width="64" height="64" rx="15" fill="#3d6119" />
      <rect width="64" height="60" rx="15" fill="#6a9f35" />
      <path
        d="M20 46C20 39 24.5 35.5 28.5 30C25.5 31.6 22.5 32.6 20.3 34.6C17.6 37 13.2 34.6 12.6 31.2C12.1 28.2 15.2 25.2 17 21C18.6 17.2 21 14 25 12.2L25.2 5.6L31.6 10C43.5 11.2 50 21 50 33.5C50 38.5 49 42.5 48 46Z"
        fill="#fff"
      />
      <rect x="15.5" y="48.5" width="37" height="6.5" rx="2.6" fill="#fff" />
      <circle cx="23.8" cy="20.4" r="2.1" fill="#3d6119" />
      <path d="M45.5 16.5L41 33L34 26Z" fill="#3d6119" />
      <path d="M29.5 42.5L34 26L41 33Z" fill="#a4cb7a" />
    </svg>
  );
}
