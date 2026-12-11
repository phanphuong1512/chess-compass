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

/**
 * Official Chess.com brand mark (multi-tone green pawn), from chess.com's own favicon.svg:
 * dark #5D9948 body, light #81B64C left face and head, #B2E068 highlight. viewBox 0 0 45 45.
 * Clip ids come from useId so several icons on one page do not clash.
 */
export function ChessComLogoIcon({
  size = 20,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  const id = `cc${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <svg role="img" aria-label="Chess.com" viewBox="0 0 45 45" width={size} height={size} className={className}>
      <g transform="translate(7.136 -.188)">
        <clipPath id={`${id}a`}>
          <path
            transform="matrix(1 0 0 -1 0 45)"
            d="M25.773 12.567c-7.338 5.595-6.523 10.45-6.616 12.447h4.474c.523.971.788 1.871.788 2.993l-5.072 3.341a7.011 7.011 0 0 1 2.912 5.691 7.029 7.029 0 0 1-4.393 6.517c-.814.33-6.56-18.542-6.56-18.542a41.217 41.217 0 0 1-.023-1.679c0-1.874 4.607-1.59 4.362-3.247-.368-2.476-.445-4.356-2.577-10.306-1.44-4.015-11.035 0-11.72-1.97C.87 6.44.616 4.901.616 3.245c0-.177.386-2.833 14.617-2.833 14.23 0 14.614 2.656 14.614 2.833 0 4.036-1.507 7.363-4.075 9.321"
            fillRule="evenodd"
          />
        </clipPath>
        <g clipPath={`url(#${id}a)`}>
          <path d="M -4.383 -3.56 L 34.847 -3.56 L 34.847 49.587 L -4.383 49.587 L -4.383 -3.56 Z" fill="#5D9948" />
        </g>
        <clipPath id={`${id}c`}>
          <path
            transform="matrix(1 0 0 -1 0 45)"
            d="M14.974 10.057c.79 3.6 1.493 7.437 1.92 9.734.532 2.868-3.821 3.38-5.608 3.644-.082-2.448-.765-6.424-6.593-10.867-1.572-1.2-2.743-2.91-3.418-4.982C2.848 6.819 4.949 6.36 8.184 6.36c2.077 0 5.923-.25 6.79 3.696"
            fillRule="evenodd"
          />
        </clipPath>
        <g clipPath={`url(#${id}c)`}>
          <path d="M -3.725 16.565 L 21.938 16.565 L 21.938 43.643 L -3.725 43.643 L -3.725 16.565 Z" fill="#81B64C" />
        </g>
        <clipPath id={`${id}e`}>
          <path
            transform="matrix(1 0 0 -1 0 45)"
            d="M18.03 25.014c.688 1.79.6 2.993.6 2.993l-2.873 3.341c3.054 1.304 4.893 3.755 4.893 6.61a7.013 7.013 0 0 1-2.766 5.59 7.027 7.027 0 0 1-9.679-6.508 7.014 7.014 0 0 1 2.912-5.692l-5.072-3.34c0-1.122.265-2.022.79-2.994H18.03Z"
            fillRule="evenodd"
          />
        </clipPath>
        <g clipPath={`url(#${id}e)`}>
          <path d="M 1.045 -4.066 L 25.65 -4.066 L 25.65 24.986 L 1.045 24.986 L 1.045 -4.066 Z" fill="#81B64C" />
        </g>
        <clipPath id={`${id}g`}>
          <path
            transform="matrix(1 0 0 -1 0 45)"
            d="M14.828 42.633c4.053-.629-1.863-5.33-3.73-5.108-1.777.21-.069 5.7 3.73 5.108"
            fillRule="evenodd"
          />
        </clipPath>
        <g clipPath={`url(#${id}g)`}>
          <path d="M 5.393 -2.678 L 21.218 -2.678 L 21.218 12.482 L 5.393 12.482 L 5.393 -2.678 Z" fill="#B2E068" />
        </g>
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
