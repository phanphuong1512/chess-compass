'use client';

import React from 'react';

interface IconProps {
  className?: string;
}

export function Flame3DIcon({ className = 'h-7 w-7' }: IconProps) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <path
        d="M18 4C18 4 27 11.5 27 20.5C27 26.8 22.8 31.5 18 31.5C13.2 31.5 9 26.8 9 20.5C9 15.5 12 11.8 13.5 10.5C13.5 13 15 14.5 15 14.5C15 14.5 15.8 8.5 18 4Z"
        fill="#c2410c"
        transform="translate(0, 1.5)"
      />
      <path
        d="M18 4C18 4 27 11.5 27 20.5C27 26.8 22.8 31.5 18 31.5C13.2 31.5 9 26.8 9 20.5C9 15.5 12 11.8 13.5 10.5C13.5 13 15 14.5 15 14.5C15 14.5 15.8 8.5 18 4Z"
        fill="#f97316"
      />
      <path
        d="M18 13.5C18 13.5 22.8 17.5 22.8 22.5C22.8 26.2 20.6 29 18 29C15.4 29 13.2 26.2 13.2 22.5C13.2 19.5 15 17.2 16 16.5C16 18 17 18.8 17 18.8C17 18.8 17.2 15.5 18 13.5Z"
        fill="#fde047"
      />
    </svg>
  );
}

export function Trophy3DIcon({ className = 'h-7 w-7' }: IconProps) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <rect x="11" y="27" width="14" height="4" rx="1.5" fill="#92400e" />
      <rect x="11" y="25.5" width="14" height="4" rx="1.5" fill="#f59e0b" />
      <rect x="16" y="20" width="4" height="6" fill="#d97706" />
      <path
        d="M10 7H26V14.5C26 19 22.5 22 18 22C13.5 22 10 19 10 14.5V7Z"
        fill="#b45309"
        transform="translate(0, 1.5)"
      />
      <path d="M10 7H26V14.5C26 19 22.5 22 18 22C13.5 22 10 19 10 14.5V7Z" fill="#fbbf24" />
      <path
        d="M10 9H6.5C5.7 9 5 9.7 5 10.5V12.5C5 14.7 6.8 16.5 9 16.5H10"
        stroke="#f59e0b"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M26 9H29.5C30.3 9 31 9.7 31 10.5V12.5C31 14.7 29.2 16.5 27 16.5H26"
        stroke="#f59e0b"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path d="M13.5 10.5H22.5V14C22.5 16.5 20.5 18.5 18 18.5C15.5 18.5 13.5 16.5 13.5 14V10.5Z" fill="#fef3c7" fillOpacity="0.45" />
    </svg>
  );
}

export function Search3DIcon({ className = 'h-7 w-7' }: IconProps) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <path d="M22.5 22.5L29.5 29.5" stroke="#0369a1" strokeWidth="4.5" strokeLinecap="round" transform="translate(0, 1.5)" />
      <path d="M22.5 22.5L29.5 29.5" stroke="#38bdf8" strokeWidth="4" strokeLinecap="round" />
      <circle cx="15.5" cy="15.5" r="9.5" fill="#0284c7" transform="translate(0, 1.5)" />
      <circle cx="15.5" cy="15.5" r="9.5" fill="#38bdf8" />
      <circle cx="15.5" cy="15.5" r="6.2" fill="#e0f2fe" />
      <path d="M12.2 12.8C13.1 11.6 14.5 11 16 11" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function Book3DIcon({ className = 'h-7 w-7' }: IconProps) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <rect x="6" y="7" width="24" height="23" rx="4" fill="#b45309" transform="translate(0, 1.5)" />
      <rect x="6" y="7" width="24" height="23" rx="4" fill="#f59e0b" />
      <rect x="6" y="7" width="5.5" height="23" rx="2.5" fill="#d97706" />
      <rect x="14.5" y="12" width="11" height="3" rx="1.5" fill="#fef3c7" />
      <rect x="14.5" y="17.5" width="8" height="2.5" rx="1.25" fill="#fde68a" />
    </svg>
  );
}

export function Target3DIcon({ className = 'h-7 w-7' }: IconProps) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <circle cx="18" cy="18" r="12" fill="#15803d" transform="translate(0, 1.5)" />
      <circle cx="18" cy="18" r="12" fill="#22c55e" />
      <circle cx="18" cy="18" r="8" fill="#fef2f2" />
      <circle cx="18" cy="18" r="4" fill="#ef4444" />
    </svg>
  );
}

export function Swords3DIcon({ className = 'h-7 w-7' }: IconProps) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <path d="M8 28L25 11L28 8L25 11M11 21L15 25" stroke="#475569" strokeWidth="3.5" strokeLinecap="round" transform="translate(0, 1.5)" />
      <path d="M8 28L27 9" stroke="#cbd5e1" strokeWidth="3" strokeLinecap="round" />
      <path d="M28 28L9 9" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" />
      <path d="M10 22L14 26M26 22L22 26" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function Blunder3DIcon({ className = 'h-7 w-7' }: IconProps) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <circle cx="18" cy="18" r="13" fill="#991b1b" transform="translate(0, 1.5)" />
      <circle cx="18" cy="18" r="13" fill="#ef4444" />
      <circle cx="18" cy="18" r="9.5" fill="#fca5a5" fillOpacity="0.22" />
      <path d="M14.5 11.5V19.5M21.5 11.5V19.5" stroke="#ffffff" strokeWidth="2.8" strokeLinecap="round" />
      <circle cx="14.5" cy="24" r="1.6" fill="#ffffff" />
      <circle cx="21.5" cy="24" r="1.6" fill="#ffffff" />
    </svg>
  );
}

export function LeaguePiece3DIcon({
  tier,
  className = 'h-6 w-6',
}: {
  tier: string;
  className?: string;
}) {
  const t = tier.toLowerCase();
  const kind: 'pawn' | 'knight' | 'bishop' | 'rook' | 'queen' | 'king' =
    t.includes('diamond') || t.includes('king') || t.includes('grand')
      ? 'king'
      : t.includes('emerald') || t.includes('queen') || t.includes('master')
      ? 'queen'
      : t.includes('platinum') || t.includes('rook')
      ? 'rook'
      : t.includes('gold') || t.includes('bishop')
      ? 'bishop'
      : t.includes('silver') || t.includes('knight')
      ? 'knight'
      : 'pawn';

  const palette =
    kind === 'king'
      ? { base: '#0284c7', body: '#38bdf8', hi: '#e0f2fe', trim: '#bae6fd' }
      : kind === 'queen'
      ? { base: '#15803d', body: '#22c55e', hi: '#dcfce7', trim: '#86efac' }
      : kind === 'rook'
      ? { base: '#4338ca', body: '#818cf8', hi: '#e0e7ff', trim: '#c7d2fe' }
      : kind === 'bishop'
      ? { base: '#b45309', body: '#fbbf24', hi: '#fef3c7', trim: '#fde68a' }
      : kind === 'knight'
      ? { base: '#475569', body: '#94a3b8', hi: '#f1f5f9', trim: '#cbd5e1' }
      : { base: '#9a3412', body: '#ea580c', hi: '#ffedd5', trim: '#fdba74' };

  const shapePath =
    kind === 'king'
      ? 'M16.8 4H19.2V6.5H21.5V8.8H19.2V11C22.2 11.7 24.5 14 24.5 17C24.5 19.3 23 21.2 21 22L23 26.5H13L15 22C13 21.2 11.5 19.3 11.5 17C11.5 14 13.8 11.7 16.8 11V8.8H14.5V6.5H16.8V4Z'
      : kind === 'queen'
      ? 'M8.5 11.5L12.5 17.5L15 10.5L18 16.5L21 10.5L23.5 17.5L27.5 11.5L24.5 23.5H11.5L8.5 11.5ZM12 23.5H24L25 26.5H11L12 23.5Z'
      : kind === 'rook'
      ? 'M11 8H14.2V11H16.4V8H19.6V11H21.8V8H25V13.5L23 15.5V23.5L24.5 26.5H11.5L13 23.5V15.5L11 13.5V8Z'
      : kind === 'bishop'
      ? 'M18 5.5C19.2 5.5 20.2 6.5 20.2 7.7C20.2 8.4 19.9 9 19.4 9.4C22 10.8 23.5 13.5 23.5 16.5C23.5 19 22 21.2 20 22.2L22.5 26.5H13.5L16 22.2C14 21.2 12.5 19 12.5 16.5C12.5 13.5 14 10.8 16.6 9.4C16.1 9 15.8 8.4 15.8 7.7C15.8 6.5 16.8 5.5 18 5.5Z'
      : kind === 'knight'
      ? 'M12.5 26.5L14 19.5C12.5 18.8 11 17.2 10.5 15.5L13.5 12.5C12.5 10.5 13.2 8 15.5 7L17.5 5.5L19.5 8C22.8 8.8 25 11.8 25 15.5C25 19.5 23 23 23.5 26.5H12.5Z'
      : 'M18 7C20.5 7 22.5 9 22.5 11.5C22.5 13.1 21.7 14.5 20.4 15.3C21.5 16 22 17.2 21.5 18.5L23.5 26.5H12.5L14.5 18.5C14 17.2 14.5 16 15.6 15.3C14.3 14.5 13.5 13.1 13.5 11.5C13.5 9 15.5 7 18 7Z';

  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      {/* 3D Pedestal */}
      <rect x="8.5" y="27.5" width="19" height="4.5" rx="2" fill={palette.base} transform="translate(0, 1.5)" />
      <rect x="8.5" y="27.5" width="19" height="4.5" rx="2" fill={palette.body} />
      <rect x="10.5" y="28.3" width="15" height="1.2" rx="0.6" fill={palette.hi} fillOpacity="0.45" />
      {/* 3D Extruded Piece Shadow */}
      <path d={shapePath} fill={palette.base} transform="translate(0, 1.8)" />
      {/* Main Piece Body */}
      <path d={shapePath} fill={palette.body} />
      {/* Specular Highlight */}
      <path
        d={shapePath}
        fill={palette.hi}
        fillOpacity="0.22"
        transform="translate(-0.7, -0.7) scale(0.95)"
        style={{ transformOrigin: '18px 18px' }}
      />
      {kind === 'bishop' && (
        <path d="M16 13.5L20 17.5M20 13.5L16 17.5" stroke={palette.hi} strokeWidth="1.8" strokeLinecap="round" />
      )}
      {kind === 'queen' && (
        <>
          <circle cx="8.5" cy="10.5" r="1.5" fill={palette.hi} />
          <circle cx="15" cy="9.5" r="1.5" fill={palette.hi} />
          <circle cx="21" cy="9.5" r="1.5" fill={palette.hi} />
          <circle cx="27.5" cy="10.5" r="1.5" fill={palette.hi} />
        </>
      )}
    </svg>
  );
}
