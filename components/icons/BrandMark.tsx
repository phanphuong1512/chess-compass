/**
 * The Chess Compass mark: a knight whose neck and mane run into the point of a compass needle. No
 * background; the head follows the text colour, so it works on both themes. The icons in public/ are this
 * drawing (home-screen icons on charcoal, since phones need a filled square).
 */
export default function BrandMark({ size = 28, className = '' }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={`shrink-0 ${className}`} aria-hidden="true">
      <path
        fillRule="evenodd"
        d="M29.5 2L33 10.5C37 12.5 39.5 16 40.5 21C39 29 34.5 34.5 27 37.5C22.5 39.2 19.5 40 17 42.5C15.5 44 13 45 10.5 44L5.8 40.2C5 36.5 7.5 32.5 10.5 28.5C13 21.5 18 14.5 26.5 10.5ZM18 24.6C22.5 25.6 25.8 24 27 21.2C23.5 21 20.5 22 18 24.6Z"
        fill="currentColor"
      />
      <path d="M41.5 23.5C40.5 31 36 36.5 29.5 39.8C26.5 46 27 54 32 63C38 52 43.5 38 41.5 23.5Z" fill="currentColor" opacity="0.6" />
      <path d="M36 9.5C47 11 55.5 20.5 55 32C54.5 45 43 53 32.8 63C40 50 46.5 36 43 21.5C42 16.5 39.5 12.5 36 9.5Z" fill="#9bd05f" />
      <path d="M44 12C53 16 58.5 24 57.5 34C56 47.5 44 53 32.8 63C44.5 50.5 52.5 40 51.5 28C51 21.5 48 16 44 12Z" fill="#4a7523" />
    </svg>
  );
}
