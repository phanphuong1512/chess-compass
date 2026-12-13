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
  const palette =
    t.includes('grand') || t.includes('king') || t.includes('diamond')
      ? { base: '#b45309', body: '#fbbf24', hi: '#fef3c7' }
      : t.includes('master') || t.includes('queen') || t.includes('platinum')
      ? { base: '#6d28d9', body: '#a78bfa', hi: '#ede9fe' }
      : t.includes('rook') || t.includes('gold')
      ? { base: '#0369a1', body: '#38bdf8', hi: '#e0f2fe' }
      : t.includes('bishop') || t.includes('silver')
      ? { base: '#15803d', body: '#4ade80', hi: '#dcfce7' }
      : t.includes('knight') || t.includes('bronze')
      ? { base: '#c2410c', body: '#fb923c', hi: '#ffedd5' }
      : { base: '#475569', body: '#94a3b8', hi: '#f1f5f9' };

  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      {/* 3D Pedestal */}
      <rect x="8" y="27" width="20" height="4.5" rx="2" fill={palette.base} transform="translate(0, 1.2)" />
      <rect x="8" y="27" width="20" height="4.5" rx="2" fill={palette.body} />
      {/* Piece body */}
      <path
        d="M12 27L14.5 16.5C13 15.5 12 13.8 12 12C12 8.7 14.7 6 18 6C21.3 6 24 8.7 24 12C24 13.8 23 15.5 21.5 16.5L24 27H12Z"
        fill={palette.base}
        transform="translate(0, 1.2)"
      />
      <path
        d="M12 27L14.5 16.5C13 15.5 12 13.8 12 12C12 8.7 14.7 6 18 6C21.3 6 24 8.7 24 12C24 13.8 23 15.5 21.5 16.5L24 27H12Z"
        fill={palette.body}
      />
      <circle cx="16.5" cy="10.5" r="2.2" fill={palette.hi} fillOpacity="0.6" />
    </svg>
  );
}
