'use client';

import React from 'react';

interface IconProps {
  className?: string;
}

export function Flame3DIcon({ className = 'h-7 w-7' }: IconProps) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <path
        d="M18 4.5C21.5 8 29 13.5 29 21.5C29 28 24.1 32 18 32C11.9 32 7 28 7 21.5C7 15.5 11.2 11.5 13 10C13.2 12.2 14.5 13.5 14.5 13.5C14.5 13.5 15.5 7.5 18 4.5Z"
        fill="#c2410c"
        transform="translate(0, 1.5)"
      />
      <path
        d="M18 4.5C21.5 8 29 13.5 29 21.5C29 28 24.1 32 18 32C11.9 32 7 28 7 21.5C7 15.5 11.2 11.5 13 10C13.2 12.2 14.5 13.5 14.5 13.5C14.5 13.5 15.5 7.5 18 4.5Z"
        fill="#f97316"
      />
      <path
        d="M18 14C20.4 16.4 24.2 19.5 24.2 23.5C24.2 27.2 21.4 29.5 18 29.5C14.6 29.5 11.8 27.2 11.8 23.5C11.8 20.2 14 17.6 15.5 16.5C15.7 17.8 16.5 18.6 16.5 18.6C16.5 18.6 17 15.5 18 14Z"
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
      {/* ?? */}
      <path
        d="M11.6 13.8C11.6 12.1 12.8 11 14.3 11C15.8 11 16.9 12 16.9 13.4C16.9 14.7 15.8 15.4 15 16C14.5 16.4 14.3 16.8 14.3 17.6V18.3"
        stroke="#ffffff"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="14.3" cy="22.2" r="1.45" fill="#ffffff" />
      <path
        d="M19.3 13.8C19.3 12.1 20.5 11 22 11C23.5 11 24.6 12 24.6 13.4C24.6 14.7 23.5 15.4 22.7 16C22.2 16.4 22 16.8 22 17.6V18.3"
        stroke="#ffffff"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="22" cy="22.2" r="1.45" fill="#ffffff" />
    </svg>
  );
}

export function Middlegame3DIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <rect x="6" y="6" width="24" height="24" rx="6" fill="#6d28d9" transform="translate(0, 1.5)" />
      <rect x="6" y="6" width="24" height="24" rx="6" fill="#8b5cf6" />
      <path d="M12 24L22 14M22 14H15M22 14V21" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Endgame3DIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <rect x="6" y="6" width="24" height="24" rx="6" fill="#15803d" transform="translate(0, 1.5)" />
      <rect x="6" y="6" width="24" height="24" rx="6" fill="#22c55e" />
      <path d="M10.5 23.5H25.5L26.5 14L22 17.5L18 11.5L14 17.5L9.5 14L10.5 23.5Z" fill="#ffffff" />
    </svg>
  );
}

export function Puzzle3DIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <rect x="6" y="6" width="24" height="24" rx="6" fill="#c2410c" transform="translate(0, 1.5)" />
      <rect x="6" y="6" width="24" height="24" rx="6" fill="#f97316" />
      <path
        d="M13 13H16.5C16.5 11.6 17.4 10.7 18.5 10.7C19.6 10.7 20.5 11.6 20.5 13H24V16.5C25.4 16.5 26.3 17.4 26.3 18.5C26.3 19.6 25.4 20.5 24 20.5V24H13V13Z"
        fill="#fef3c7"
      />
    </svg>
  );
}

export function Stats3DIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <rect x="7" y="20" width="5.5" height="10" rx="2" fill="#0369a1" transform="translate(0, 1.3)" />
      <rect x="7" y="20" width="5.5" height="10" rx="2" fill="#38bdf8" />
      <rect x="15.25" y="13" width="5.5" height="17" rx="2" fill="#15803d" transform="translate(0, 1.3)" />
      <rect x="15.25" y="13" width="5.5" height="17" rx="2" fill="#4ade80" />
      <rect x="23.5" y="7" width="5.5" height="23" rx="2" fill="#b45309" transform="translate(0, 1.3)" />
      <rect x="23.5" y="7" width="5.5" height="23" rx="2" fill="#fbbf24" />
    </svg>
  );
}

export function Dashboard3DIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <rect x="6" y="6" width="10.5" height="10.5" rx="3" fill="#15803d" transform="translate(0, 1.4)" />
      <rect x="6" y="6" width="10.5" height="10.5" rx="3" fill="#4ade80" />
      <rect x="19.5" y="6" width="10.5" height="10.5" rx="3" fill="#0369a1" transform="translate(0, 1.4)" />
      <rect x="19.5" y="6" width="10.5" height="10.5" rx="3" fill="#38bdf8" />
      <rect x="6" y="19.5" width="10.5" height="10.5" rx="3" fill="#b45309" transform="translate(0, 1.4)" />
      <rect x="6" y="19.5" width="10.5" height="10.5" rx="3" fill="#fbbf24" />
      <rect x="19.5" y="19.5" width="10.5" height="10.5" rx="3" fill="#6d28d9" transform="translate(0, 1.4)" />
      <rect x="19.5" y="19.5" width="10.5" height="10.5" rx="3" fill="#a78bfa" />
    </svg>
  );
}

export function Games3DIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <rect x="6" y="6" width="24" height="24" rx="5" fill="#334155" transform="translate(0, 1.5)" />
      <rect x="6" y="6" width="24" height="24" rx="5" fill="#64748b" />
      <rect x="9" y="9" width="9" height="9" rx="1.5" fill="#f8fafc" />
      <rect x="18" y="9" width="9" height="9" rx="1.5" fill="#1e293b" />
      <rect x="9" y="18" width="9" height="9" rx="1.5" fill="#1e293b" />
      <rect x="18" y="18" width="9" height="9" rx="1.5" fill="#f8fafc" />
    </svg>
  );
}

export function Profile3DIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <circle cx="18" cy="12" r="5.5" fill="#0369a1" transform="translate(0, 1.3)" />
      <circle cx="18" cy="12" r="5.5" fill="#38bdf8" />
      <path d="M8 29C8 23.5 12.5 20 18 20C23.5 20 28 23.5 28 29H8Z" fill="#0369a1" transform="translate(0, 1.3)" />
      <path d="M8 29C8 23.5 12.5 20 18 20C23.5 20 28 23.5 28 29H8Z" fill="#38bdf8" />
    </svg>
  );
}

export function Settings3DIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <circle cx="18" cy="18" r="11" fill="#475569" transform="translate(0, 1.4)" />
      <circle cx="18" cy="18" r="11" fill="#94a3b8" />
      <circle cx="18" cy="18" r="5" fill="#1e293b" />
      <circle cx="18" cy="18" r="2.2" fill="#e2e8f0" />
    </svg>
  );
}

export function Coach3DIcon({ className = 'h-6 w-6' }: IconProps) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <circle cx="18" cy="18" r="13" fill="#0369a1" transform="translate(0, 1.5)" />
      <circle cx="18" cy="18" r="13" fill="#0ea5e9" />
      <circle cx="18" cy="18" r="9.5" fill="#e0f2fe" />
      <path d="M22.5 13.5L19.5 19.5L13.5 22.5L16.5 16.5L22.5 13.5Z" fill="#f97316" />
      <path d="M22.5 13.5L19.5 19.5L16.5 16.5L22.5 13.5Z" fill="#ef4444" />
      <circle cx="18" cy="18" r="1.6" fill="#0f172a" />
    </svg>
  );
}

/** Lesson coach: a dark gunmetal compass with a red north needle, drawn without a tile behind it. */
export function CoachDarkIcon({ className = 'h-6 w-6' }: IconProps) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <circle cx="18" cy="18" r="15" fill="#05070a" transform="translate(0, 1.5)" />
      <circle cx="18" cy="18" r="15" fill="#1c2128" />
      <circle cx="18" cy="18" r="14.25" stroke="#5b6573" strokeWidth="1.1" />
      <circle cx="18" cy="18" r="11" fill="#0b0e12" />
      <circle cx="18" cy="18" r="11" stroke="#2a313b" strokeWidth="0.8" />
      <path d="M18 8.2V10.4M18 25.6V27.8M8.2 18H10.4M25.6 18H27.8" stroke="#8b95a3" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M24.5 11.5L19.8 19.8L16.2 16.2L24.5 11.5Z" fill="#ef4444" />
      <path d="M24.5 11.5L19.8 19.8L18 18L24.5 11.5Z" fill="#b91c1c" />
      <path d="M11.5 24.5L16.2 16.2L19.8 19.8L11.5 24.5Z" fill="#cbd5e1" />
      <path d="M11.5 24.5L16.2 16.2L18 18L11.5 24.5Z" fill="#94a3b8" />
      <circle cx="18" cy="18" r="2" fill="#e2e8f0" />
      <circle cx="18" cy="18" r="0.9" fill="#1c2128" />
    </svg>
  );
}

export function Premium3DIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <rect x="5" y="5" width="26" height="26" rx="7" fill="#b45309" transform="translate(0, 1.5)" />
      <rect x="5" y="5" width="26" height="26" rx="7" fill="#f59e0b" />
      <path d="M10 23.5H26L27.5 14L22.5 18L18 11.5L13.5 18L8.5 14L10 23.5Z" fill="#fef3c7" />
      <circle cx="18" cy="10.5" r="1.6" fill="#ffffff" />
      <circle cx="8.5" cy="13" r="1.4" fill="#fde68a" />
      <circle cx="27.5" cy="13" r="1.4" fill="#fde68a" />
    </svg>
  );
}

export function Moon3DIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <path d="M25.5 22.5C20.5 22.5 16.5 18.5 16.5 13.5C16.5 10.6 17.8 8 19.9 6.3C13.6 6.8 8.5 12.1 8.5 18.5C8.5 25.4 14.1 31 21 31C25.9 31 30.1 28.1 32 23.9C30 24.7 27.8 22.5 25.5 22.5Z" fill="#b45309" transform="translate(0, 1.4)" />
      <path d="M25.5 22.5C20.5 22.5 16.5 18.5 16.5 13.5C16.5 10.6 17.8 8 19.9 6.3C13.6 6.8 8.5 12.1 8.5 18.5C8.5 25.4 14.1 31 21 31C25.9 31 30.1 28.1 32 23.9C30 24.7 27.8 22.5 25.5 22.5Z" fill="#fbbf24" />
    </svg>
  );
}

export function Globe3DIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <circle cx="18" cy="18" r="12" fill="#0369a1" transform="translate(0, 1.4)" />
      <circle cx="18" cy="18" r="12" fill="#38bdf8" />
      <ellipse cx="18" cy="18" rx="5.5" ry="12" stroke="#e0f2fe" strokeWidth="1.8" />
      <path d="M6.5 18H29.5M8.5 12.5H27.5M8.5 23.5H27.5" stroke="#e0f2fe" strokeWidth="1.6" />
    </svg>
  );
}

export function Chat3DIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <path d="M6 10C6 7.8 7.8 6 10 6H26C28.2 6 30 7.8 30 10V22C30 24.2 28.2 26 26 26H15L9 31V26H10C7.8 26 6 24.2 6 22V10Z" fill="#15803d" transform="translate(0, 1.4)" />
      <path d="M6 10C6 7.8 7.8 6 10 6H26C28.2 6 30 7.8 30 10V22C30 24.2 28.2 26 26 26H15L9 31V26H10C7.8 26 6 24.2 6 22V10Z" fill="#4ade80" />
      <circle cx="13" cy="16" r="1.8" fill="#ffffff" />
      <circle cx="18" cy="16" r="1.8" fill="#ffffff" />
      <circle cx="23" cy="16" r="1.8" fill="#ffffff" />
    </svg>
  );
}

export function Logout3DIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <rect x="6" y="7" width="14" height="22" rx="4" fill="#991b1b" transform="translate(0, 1.4)" />
      <rect x="6" y="7" width="14" height="22" rx="4" fill="#ef4444" />
      <path d="M16 18H29M29 18L24.5 13.5M29 18L24.5 22.5" stroke="#fca5a5" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Library3DIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <rect x="6" y="7" width="7" height="22" rx="2" fill="#0369a1" transform="translate(0, 1.4)" />
      <rect x="6" y="7" width="7" height="22" rx="2" fill="#38bdf8" />
      <rect x="14.5" y="9" width="7" height="20" rx="2" fill="#15803d" transform="translate(0, 1.4)" />
      <rect x="14.5" y="9" width="7" height="20" rx="2" fill="#4ade80" />
      <rect x="23" y="6" width="7" height="23" rx="2" fill="#b45309" transform="translate(0, 1.4)" />
      <rect x="23" y="6" width="7" height="23" rx="2" fill="#fbbf24" />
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
