import React, { useId } from 'react';

/**
 * Official Lichess brand mark (continuous-line knight silhouette, viewBox 0 0 24 24).
 */
export function LichessLogoIcon({
  size = 20,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      role="img"
      aria-label="Lichess"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="currentColor"
      className={className}
    >
      <path d="M10.457 6.161a.237.237 0 0 0-.296.165c-.8 2.785 2.819 5.579 5.214 7.428.653.504 1.216.939 1.591 1.292 1.745 1.642 2.564 2.851 2.733 3.178a.24.24 0 0 0 .275.122c.047-.013 4.726-1.3 3.934-4.574a.257.257 0 0 0-.023-.06L18.204 3.407 18.93.295a.24.24 0 0 0-.262-.293c-1.7.201-3.115.435-4.5 1.425-4.844-.323-8.718.9-11.213 3.539C.334 7.737-.246 11.515.085 14.128c.763 5.655 5.191 8.631 9.081 9.532.993.229 1.974.34 2.923.34 3.344 0 6.297-1.381 7.946-3.85a.24.24 0 0 0-.372-.3c-3.411 3.527-9.002 4.134-13.296 1.444-4.485-2.81-6.202-8.41-3.91-12.749C4.741 4.221 8.801 2.362 13.888 3.31c.056.01.115 0 .165-.029l.335-.197c.926-.546 1.961-1.157 2.873-1.279l-.694 1.993a.243.243 0 0 0 .02.202l6.082 10.192c-.193 2.028-1.706 2.506-2.226 2.611-.287-.645-.814-1.364-2.306-2.803-.422-.407-1.21-.941-2.124-1.56-2.364-1.601-5.937-4.02-5.391-5.984a.239.239 0 0 0-.165-.295z" />
    </svg>
  );
}

const CHESSCOM_PAWN =
  'M12 0a3.85 3.85 0 0 0-3.875 3.846A3.84 3.84 0 0 0 9.73 6.969l-2.79 1.85c0 .622.144 1.114.434 1.649H9.83c-.014.245-.014.549-.014.925 0 .025.003.048.006.071-.064 1.353-.507 3.472-3.62 5.842-.816.625-1.423 1.495-1.806 2.533a.33.33 0 0 0-.045.084 8.124 8.124 0 0 0-.39 2.516c0 .1.216 1.561 8.038 1.561s8.038-1.46 8.038-1.561c0-2.227-.824-4.048-2.24-5.133-4.034-3.08-3.586-5.74-3.644-6.838h2.458c.29-.535.434-1.027.434-1.649l-2.79-1.836a3.86 3.86 0 0 0 1.604-3.123A3.873 3.873 0 0 0 13.445.275c-.004-.002-.01.004-.015.004A3.76 3.76 0 0 0 12 0Z';

/**
 * Chess.com brand mark: the green pawn in its two tones, light on the left and a darker shade on
 * the right side and the base, as in the official logo (viewBox 0 0 24 24).
 */
export function ChessComLogoIcon({
  size = 20,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  const clipId = `cc-pawn-${useId().replace(/:/g, '')}`;
  return (
    <svg role="img" aria-label="Chess.com" viewBox="0 0 24 24" width={size} height={size} className={className}>
      <defs>
        <clipPath id={clipId}>
          <path d={CHESSCOM_PAWN} />
        </clipPath>
      </defs>
      <path d={CHESSCOM_PAWN} fill="#81B64C" />
      <g clipPath={`url(#${clipId})`} fill="#5D9948">
        <rect x="12.9" y="0" width="12" height="24" />
        <rect x="0" y="21.3" width="24" height="3" />
      </g>
    </svg>
  );
}

/**
 * Renders the matching official Lichess or Chess.com brand mark.
 */
export function PlatformLogo({
  platform,
  size = 16,
  className = '',
}: {
  platform: 'lichess' | 'chesscom';
  size?: number;
  className?: string;
}) {
  return platform === 'chesscom' ? (
    <ChessComLogoIcon size={size} className={className} />
  ) : (
    <LichessLogoIcon size={size} className={className} />
  );
}

/**
 * Crisp vector coach mascot for the New User Game Import hero card.
 */
export function OnboardingCoachMascot({
  size = 64,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Body */}
      <ellipse cx="32" cy="39" rx="16" ry="18" fill="#526582" />
      <ellipse cx="32" cy="43" rx="11" ry="12" fill="#7D91AE" />
      {/* Wings */}
      <path d="M16 33C11 36 10 44 15 49C17 45 18 40 18 35L16 33Z" fill="#3F516B" />
      <path d="M48 33C53 36 54 44 49 49C47 45 46 40 46 35L48 33Z" fill="#3F516B" />
      {/* Crown tuft */}
      <path d="M27 17L30 11L32 16L35 10L37 17Z" fill="#465A78" />
      {/* Head */}
      <circle cx="32" cy="24" r="13" fill="#5B7090" />
      {/* Glasses / eyes */}
      <circle cx="26.5" cy="24" r="5" fill="#1E293B" stroke="#E2E8F0" strokeWidth="1.6" />
      <circle cx="37.5" cy="24" r="5" fill="#1E293B" stroke="#E2E8F0" strokeWidth="1.6" />
      <line x1="31.5" y1="24" x2="32.5" y2="24" stroke="#E2E8F0" strokeWidth="1.6" />
      <circle cx="27.2" cy="23.5" r="2.1" fill="#F8FAFC" />
      <circle cx="38.2" cy="23.5" r="2.1" fill="#F8FAFC" />
      <circle cx="27.7" cy="23.5" r="1" fill="#0F172A" />
      <circle cx="38.7" cy="23.5" r="1" fill="#0F172A" />
      {/* Beak */}
      <path d="M29.5 27.5L34.5 27.5L32 31.5Z" fill="#F59E0B" />
      {/* Checkered scarf */}
      <rect x="20" y="33" width="24" height="5.5" rx="2.75" fill="#F59E0B" />
      <rect x="24" y="33" width="4" height="5.5" fill="#FDE68A" />
      <rect x="32" y="33" width="4" height="5.5" fill="#FDE68A" />
      <rect x="38" y="33" width="3.5" height="5.5" fill="#D97706" />
      <path d="M36 38.5H42V46.5L39 44.5L36 46.5V38.5Z" fill="#F59E0B" />
      <rect x="36" y="40.5" width="6" height="2" fill="#FDE68A" />
      {/* Feet */}
      <path d="M26 56L24 60M26 56L26.5 60.5M26 56L29 60" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" />
      <path d="M38 56L35 60M38 56L37.5 60.5M38 56L40 60" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
