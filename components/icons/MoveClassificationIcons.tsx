'use client';

import React from 'react';
import { useI18n } from '@/components/i18n/I18nProvider';

interface IconProps {
  size?: number;
  className?: string;
}

/**
 * Chess.com-style Move Classification Badges.
 * Pure vector SVG with authentic colors, micro-gradients, and tactile shadows.
 * Zero emojis, zero system-dependent rendering bugs.
 */

// 1. Brilliant (!!) — Cyan / Turquoise with double exclamation
export function BrilliantIcon({ size = 20, className = '' }: IconProps) {
  const { t } = useI18n();
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={`shrink-0 drop-shadow-xs ${className}`}
      role="img" aria-label={t('Brilliant move')}
    >
      <circle cx="12" cy="13.5" r="10.5" fill="#09534F" />
      <circle cx="12" cy="11" r="10.5" fill="#1BACA6" />
      <circle cx="12" cy="11" r="10.5" fill="url(#brilliant-grad)" />
      <circle cx="12" cy="12" r="10.5" stroke="rgba(255,255,255,0.25)" strokeWidth="0.75" />
      {/* Exclamation 1 */}
      <path d="M8.2 6.5L8.7 12.5H10L10.5 6.5H8.2Z" fill="#FFFFFF" />
      <circle cx="9.35" cy="15.2" r="1.15" fill="#FFFFFF" />
      {/* Exclamation 2 */}
      <path d="M13.5 6.5L14 12.5H15.3L15.8 6.5H13.5Z" fill="#FFFFFF" />
      <circle cx="14.65" cy="15.2" r="1.15" fill="#FFFFFF" />
      <defs>
        <radialGradient id="brilliant-grad" cx="0" cy="0" r="1" gradientTransform="translate(12 8) scale(14)">
          <stop stopColor="#2DD4BF" stopOpacity="0.45" />
          <stop offset="1" stopColor="#1BACA6" stopOpacity="0" />
        </radialGradient>
      </defs>
    </svg>
  );
}

// 2. Great (!) — Deep Blue with single exclamation
export function GreatIcon({ size = 20, className = '' }: IconProps) {
  const { t } = useI18n();
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={`shrink-0 drop-shadow-xs ${className}`}
      role="img" aria-label={t('Great move')}
    >
      <circle cx="12" cy="13.5" r="10.5" fill="#25435E" />
      <circle cx="12" cy="11" r="10.5" fill="#5C8BB4" />
      <circle cx="12" cy="12" r="10.5" stroke="rgba(255,255,255,0.25)" strokeWidth="0.75" />
      <path d="M10.8 6L11.2 12.8H12.8L13.2 6H10.8Z" fill="#FFFFFF" />
      <circle cx="12" cy="15.8" r="1.3" fill="#FFFFFF" />
    </svg>
  );
}

// 3. Best (★) — Engine Green with solid 5-point star
export function BestIcon({ size = 20, className = '' }: IconProps) {
  const { t } = useI18n();
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={`shrink-0 drop-shadow-xs ${className}`}
      role="img" aria-label={t('Best move')}
    >
      <circle cx="12" cy="13.5" r="10.5" fill="#3E611E" />
      <circle cx="12" cy="11" r="10.5" fill="#81B64C" />
      <circle cx="12" cy="12" r="10.5" stroke="rgba(255,255,255,0.25)" strokeWidth="0.75" />
      <path
        d="M12 5.2L13.9 9.6L18.6 10.1L15.1 13.3L16.1 18L12 15.6L7.9 18L8.9 13.3L5.4 10.1L10.1 9.6L12 5.2Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

// 4. Excellent — Light Green with crisp upward chevron/arrow
export function ExcellentIcon({ size = 20, className = '' }: IconProps) {
  const { t } = useI18n();
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={`shrink-0 drop-shadow-xs ${className}`}
      role="img" aria-label={t('Excellent move')}
    >
      <circle cx="12" cy="13.5" r="10.5" fill="#49641E" />
      <circle cx="12" cy="11" r="10.5" fill="#96BC4B" />
      <circle cx="12" cy="12" r="10.5" stroke="rgba(255,255,255,0.25)" strokeWidth="0.75" />
      <path
        d="M8.5 11.5V16.8H6.8V11.5H8.5ZM10 16.8H14.6C15.3 16.8 15.9 16.4 16.1 15.7L17.2 12.2C17.4 11.4 16.8 10.6 16 10.6H13.3L13.8 8C13.9 7.4 13.5 6.8 12.9 6.7C12.5 6.6 12.1 6.8 11.9 7.1L9.6 11.1V16.8H10Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

// 5. Good — Muted Olive/Green with clean checkmark
export function GoodIcon({ size = 20, className = '' }: IconProps) {
  const { t } = useI18n();
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={`shrink-0 drop-shadow-xs ${className}`}
      role="img" aria-label={t('Good move')}
    >
      <circle cx="12" cy="13.5" r="10.5" fill="#48603F" />
      <circle cx="12" cy="11" r="10.5" fill="#98BC8A" />
      <circle cx="12" cy="12" r="10.5" stroke="rgba(255,255,255,0.25)" strokeWidth="0.75" />
      <path
        d="M7.5 12.5L10.5 15.5L16.5 9.5"
        stroke="#FFFFFF"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// 6. Book — Leather Brown with open theoretical book vector
export function BookIcon({ size = 20, className = '' }: IconProps) {
  const { t } = useI18n();
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={`shrink-0 drop-shadow-xs ${className}`}
      role="img" aria-label={t('Book move')}
    >
      <circle cx="12" cy="13.5" r="10.5" fill="#574429" />
      <circle cx="12" cy="11" r="10.5" fill="#A88B5E" />
      <circle cx="12" cy="12" r="10.5" stroke="rgba(255,255,255,0.25)" strokeWidth="0.75" />
      {/* Book pages */}
      <path
        d="M6.4 7.5C8 6.7 9.8 6.7 11.1 7.6V15.6C9.8 14.7 8 14.7 6.4 15.5V7.5Z"
        fill="#FFFFFF"
      />
      <path
        d="M12.9 7.6C14.2 6.7 16 6.7 17.6 7.5V15.5C16 14.7 14.2 14.7 12.9 15.6V7.6Z"
        fill="#FFFFFF"
      />
      <line x1="12" y1="8.3" x2="12" y2="16.3" stroke="#FFFFFF" strokeWidth="1.4" />
    </svg>
  );
}

// 7. Inaccuracy (?!) — Amber Gold with ?!
export function InaccuracyIcon({ size = 20, className = '' }: IconProps) {
  const { t } = useI18n();
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={`shrink-0 drop-shadow-xs ${className}`}
      role="img" aria-label={t('Inaccuracy')}
    >
      <circle cx="12" cy="13.5" r="10.5" fill="#855805" />
      <circle cx="12" cy="11" r="10.5" fill="#E6A318" />
      <circle cx="12" cy="12" r="10.5" stroke="rgba(255,255,255,0.25)" strokeWidth="0.75" />
      {/* Optically centered ?! */}
      <path
        d="M7.2 9.4C7.2 7.9 8.3 7 9.7 7C11.1 7 12.1 7.9 12.1 9.1C12.1 10.3 11.1 10.9 10.3 11.4C9.8 11.7 9.6 12.1 9.6 12.8V13.4"
        stroke="#FFFFFF"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <circle cx="9.6" cy="16.4" r="1.25" fill="#FFFFFF" />
      <path
        d="M15.4 7.1V13.4"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="15.4" cy="16.4" r="1.25" fill="#FFFFFF" />
    </svg>
  );
}

// 8. Mistake (?) — Warm Orange with single ?
export function MistakeIcon({ size = 20, className = '' }: IconProps) {
  const { t } = useI18n();
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={`shrink-0 drop-shadow-xs ${className}`}
      role="img" aria-label={t('Mistake')}
    >
      <circle cx="12" cy="13.5" r="10.5" fill="#854B0C" />
      <circle cx="12" cy="11" r="10.5" fill="#E58F2A" />
      <circle cx="12" cy="12" r="10.5" stroke="rgba(255,255,255,0.25)" strokeWidth="0.75" />
      {/* Optically centered ? */}
      <path
        d="M9.4 9.2C9.4 7.6 10.6 6.6 12.1 6.6C13.6 6.6 14.7 7.6 14.7 8.9C14.7 10.2 13.6 10.9 12.7 11.4C12.1 11.8 11.9 12.2 11.9 13V13.6"
        stroke="#FFFFFF"
        strokeWidth="2.3"
        strokeLinecap="round"
      />
      <circle cx="11.9" cy="16.8" r="1.35" fill="#FFFFFF" />
    </svg>
  );
}

// 9. Miss — Tactical Coral/Red with crosshair target
export function MissIcon({ size = 20, className = '' }: IconProps) {
  const { t } = useI18n();
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={`shrink-0 drop-shadow-xs ${className}`}
      role="img" aria-label={t('Missed opportunity')}
    >
      <circle cx="12" cy="13.5" r="10.5" fill="#661311" />
      <circle cx="12" cy="11" r="10.5" fill="#CA3431" />
      <circle cx="12" cy="12" r="10.5" stroke="rgba(255,255,255,0.25)" strokeWidth="0.75" />
      {/* Target ring */}
      <circle cx="12" cy="12" r="4.2" stroke="#FFFFFF" strokeWidth="1.8" />
      {/* Reticle tick marks */}
      <line x1="12" y1="5.2" x2="12" y2="7.8" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="12" y1="16.2" x2="12" y2="18.8" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="5.2" y1="12" x2="7.8" y2="12" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="16.2" y1="12" x2="18.8" y2="12" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

// 10. Blunder (??) — Deep Crimson Red with double ??
export function BlunderIcon({ size = 20, className = '' }: IconProps) {
  const { t } = useI18n();
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={`shrink-0 drop-shadow-xs ${className}`}
      role="img" aria-label={t('Blunder')}
    >
      <circle cx="12" cy="13.5" r="10.5" fill="#661311" />
      <circle cx="12" cy="11" r="10.5" fill="#CA3431" />
      <circle cx="12" cy="12" r="10.5" stroke="rgba(255,255,255,0.25)" strokeWidth="0.75" />
      {/* Optically centered ?? */}
      <path
        d="M6.8 9.4C6.8 7.9 7.8 7 9.1 7C10.4 7 11.3 7.9 11.3 9.1C11.3 10.2 10.4 10.8 9.6 11.3C9.2 11.6 9 12 9 12.7V13.3"
        stroke="#FFFFFF"
        strokeWidth="2.0"
        strokeLinecap="round"
      />
      <circle cx="9" cy="16.3" r="1.2" fill="#FFFFFF" />
      <path
        d="M12.7 9.4C12.7 7.9 13.7 7 15 7C16.3 7 17.2 7.9 17.2 9.1C17.2 10.2 16.3 10.8 15.5 11.3C15.1 11.6 14.9 12 14.9 12.7V13.3"
        stroke="#FFFFFF"
        strokeWidth="2.0"
        strokeLinecap="round"
      />
      <circle cx="14.9" cy="16.3" r="1.2" fill="#FFFFFF" />
    </svg>
  );
}

// 11. Forced (→): the only legal move
export function ForcedIcon({ size = 20, className = '' }: IconProps) {
  const { t } = useI18n();
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={`shrink-0 drop-shadow-xs ${className}`}
      role="img" aria-label={t('Forced move')}
    >
      <circle cx="12" cy="13.5" r="10.5" fill="#3E611E" />
      <circle cx="12" cy="11" r="10.5" fill="#81B64C" />
      <circle cx="12" cy="12" r="10.5" stroke="rgba(255,255,255,0.25)" strokeWidth="0.75" />
      <path
        d="M7 12h9M13 8l4 4-4 4"
        stroke="#FFFFFF"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// Line training marks: same construction as the set above.
function LineMark({ size, className, label, top, base, children }: IconProps & { label: string; top: string; base: string; children: React.ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={`shrink-0 drop-shadow-xs ${className}`} role="img" aria-label={label}>
      <circle cx="12" cy="13.5" r="10.5" fill={base} />
      <circle cx="12" cy="11" r="10.5" fill={top} />
      <circle cx="12" cy="12" r="10.5" stroke="rgba(255,255,255,0.25)" strokeWidth="0.75" />
      {children}
    </svg>
  );
}

// 12. Correct: the line's move (white check on the Best green)
export function CorrectIcon({ size = 20, className = '' }: IconProps) {
  const { t } = useI18n();
  return (
    <LineMark size={size} className={className} label={t('Correct move')} top="#81B64C" base="#3E611E">
      <path d="M7 11.5l3.3 3.3L17 8.2" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </LineMark>
  );
}

// 13. Alternative: a known move from another line (forked path on muted blue)
export function AlternativeIcon({ size = 20, className = '' }: IconProps) {
  const { t } = useI18n();
  return (
    <LineMark size={size} className={className} label={t('Move from another line')} top="#5B8BB0" base="#2C4A63">
      <path d="M12 17.5V12M12 12L7.5 7.5M12 12l4.5-4.5M7.3 10.6V7.3h3.3M13.4 7.3h3.3v3.3" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </LineMark>
  );
}

// 14. Wrong: not this line's move (white cross on the Blunder red)
export function WrongIcon({ size = 20, className = '' }: IconProps) {
  const { t } = useI18n();
  return (
    <LineMark size={size} className={className} label={t('Wrong move')} top="#CA3431" base="#661311">
      <path d="M8.3 7.3l7.4 7.4M15.7 7.3l-7.4 7.4" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" />
    </LineMark>
  );
}

/**
 * Universal move classification icon dispatcher.
 */
export function ClassificationIcon({
  classification,
  size = 20,
  className = '',
}: {
  classification: string;
  size?: number;
  className?: string;
}) {
  switch (classification.toLowerCase()) {
    case 'brilliant':
      return <BrilliantIcon size={size} className={className} />;
    case 'great':
      return <GreatIcon size={size} className={className} />;
    case 'best':
      return <BestIcon size={size} className={className} />;
    case 'forced':
      return <ForcedIcon size={size} className={className} />;
    case 'excellent':
      return <ExcellentIcon size={size} className={className} />;
    case 'good':
      return <GoodIcon size={size} className={className} />;
    case 'book':
      return <BookIcon size={size} className={className} />;
    case 'inaccuracy':
      return <InaccuracyIcon size={size} className={className} />;
    case 'mistake':
      return <MistakeIcon size={size} className={className} />;
    case 'miss':
      return <MissIcon size={size} className={className} />;
    case 'blunder':
      return <BlunderIcon size={size} className={className} />;
    case 'correct':
      return <CorrectIcon size={size} className={className} />;
    case 'alternative':
      return <AlternativeIcon size={size} className={className} />;
    case 'wrong':
      return <WrongIcon size={size} className={className} />;
    default:
      return <GoodIcon size={size} className={className} />;
  }
}
