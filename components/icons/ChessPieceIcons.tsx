import React from 'react';

interface ChessPieceIconProps {
  color?: 'white' | 'black';
  size?: number;
  className?: string;
}

/**
 * Clean SVG Chess Piece Icons for high-craft UI badges and scoresheets.
 * Avoids raw unicode font inconsistencies and emoji fallback slop.
 */
export function ChessPawnIcon({ color = 'white', size = 16, className = '' }: ChessPieceIconProps) {
  const isWhite = color === 'white';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 select-none ${className}`}
    >
      <circle
        cx="12"
        cy="6.5"
        r="3"
        fill={isWhite ? '#F8FAFC' : '#1E293B'}
        stroke={isWhite ? '#94A3B8' : '#64748B'}
        strokeWidth="1.5"
      />
      <path
        d="M9.5 11C9.5 9.89543 10.6193 9 12 9C13.3807 9 14.5 9.89543 14.5 11C14.5 13.5 16 16.5 16.5 18H7.5C8 16.5 9.5 13.5 9.5 11Z"
        fill={isWhite ? '#F8FAFC' : '#1E293B'}
        stroke={isWhite ? '#94A3B8' : '#64748B'}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <rect
        x="6"
        y="18"
        width="12"
        height="2.5"
        rx="1"
        fill={isWhite ? '#E2E8F0' : '#0F172A'}
        stroke={isWhite ? '#94A3B8' : '#64748B'}
        strokeWidth="1.5"
      />
    </svg>
  );
}

export function ChessKnightIcon({ color = 'white', size = 16, className = '' }: ChessPieceIconProps) {
  const isWhite = color === 'white';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 select-none ${className}`}
    >
      <path
        d="M17 19H7C7.5 17 8.5 15.5 10 14.5C8.5 13 8 10 8 10C8 9 9 7.5 10 7C9.5 6 10 4.5 11.5 4C13 3.5 14.5 4.5 15 5.5C16.5 6 17.5 7.5 17 9.5C16.5 11 15 11.5 15 11.5C16.5 12.5 17 14 17 15.5C17 17 16.5 18 17 19Z"
        fill={isWhite ? '#F8FAFC' : '#1E293B'}
        stroke={isWhite ? '#94A3B8' : '#64748B'}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="11.5" cy="7" r="1" fill={isWhite ? '#0F172A' : '#F8FAFC'} />
      <rect
        x="6"
        y="19"
        width="12"
        height="2"
        rx="0.8"
        fill={isWhite ? '#E2E8F0' : '#0F172A'}
        stroke={isWhite ? '#94A3B8' : '#64748B'}
        strokeWidth="1.2"
      />
    </svg>
  );
}

export function ChessBishopIcon({ color = 'white', size = 16, className = '' }: ChessPieceIconProps) {
  const isWhite = color === 'white';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 select-none ${className}`}
    >
      <circle cx="12" cy="4" r="1.5" fill={isWhite ? '#F8FAFC' : '#1E293B'} stroke={isWhite ? '#94A3B8' : '#64748B'} strokeWidth="1" />
      <path
        d="M12 5.5C9.5 5.5 8 8 8 11.5C8 14 9.5 16.5 10 18H14C14.5 16.5 16 14 16 11.5C16 8 14.5 5.5 12 5.5Z"
        fill={isWhite ? '#F8FAFC' : '#1E293B'}
        stroke={isWhite ? '#94A3B8' : '#64748B'}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <line x1="12" y1="8" x2="12" y2="13" stroke={isWhite ? '#94A3B8' : '#64748B'} strokeWidth="1.5" strokeLinecap="round" />
      <line x1="10" y1="10" x2="14" y2="10" stroke={isWhite ? '#94A3B8' : '#64748B'} strokeWidth="1.5" strokeLinecap="round" />
      <rect
        x="6"
        y="18"
        width="12"
        height="2.5"
        rx="1"
        fill={isWhite ? '#E2E8F0' : '#0F172A'}
        stroke={isWhite ? '#94A3B8' : '#64748B'}
        strokeWidth="1.5"
      />
    </svg>
  );
}

export function ChessRookIcon({ color = 'white', size = 16, className = '' }: ChessPieceIconProps) {
  const isWhite = color === 'white';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 select-none ${className}`}
    >
      <path
        d="M7 6V9H8.5V7.5H10.5V9H13.5V7.5H15.5V9H17V6H7Z"
        fill={isWhite ? '#F8FAFC' : '#1E293B'}
        stroke={isWhite ? '#94A3B8' : '#64748B'}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M8.5 9L9.5 18H14.5L15.5 9H8.5Z"
        fill={isWhite ? '#F8FAFC' : '#1E293B'}
        stroke={isWhite ? '#94A3B8' : '#64748B'}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <rect
        x="6"
        y="18"
        width="12"
        height="2.5"
        rx="1"
        fill={isWhite ? '#E2E8F0' : '#0F172A'}
        stroke={isWhite ? '#94A3B8' : '#64748B'}
        strokeWidth="1.5"
      />
    </svg>
  );
}

export function ChessQueenIcon({ color = 'white', size = 16, className = '' }: ChessPieceIconProps) {
  const isWhite = color === 'white';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 select-none ${className}`}
    >
      <circle cx="6" cy="7" r="1.2" fill={isWhite ? '#F8FAFC' : '#1E293B'} stroke={isWhite ? '#94A3B8' : '#64748B'} strokeWidth="1" />
      <circle cx="9" cy="5.5" r="1.2" fill={isWhite ? '#F8FAFC' : '#1E293B'} stroke={isWhite ? '#94A3B8' : '#64748B'} strokeWidth="1" />
      <circle cx="12" cy="5" r="1.2" fill={isWhite ? '#F8FAFC' : '#1E293B'} stroke={isWhite ? '#94A3B8' : '#64748B'} strokeWidth="1" />
      <circle cx="15" cy="5.5" r="1.2" fill={isWhite ? '#F8FAFC' : '#1E293B'} stroke={isWhite ? '#94A3B8' : '#64748B'} strokeWidth="1" />
      <circle cx="18" cy="7" r="1.2" fill={isWhite ? '#F8FAFC' : '#1E293B'} stroke={isWhite ? '#94A3B8' : '#64748B'} strokeWidth="1" />
      <path
        d="M6 8.5L8.5 13.5L12 8L15.5 13.5L18 8.5L16.5 18H7.5L6 8.5Z"
        fill={isWhite ? '#F8FAFC' : '#1E293B'}
        stroke={isWhite ? '#94A3B8' : '#64748B'}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <rect
        x="6"
        y="18"
        width="12"
        height="2.5"
        rx="1"
        fill={isWhite ? '#E2E8F0' : '#0F172A'}
        stroke={isWhite ? '#94A3B8' : '#64748B'}
        strokeWidth="1.5"
      />
    </svg>
  );
}

export function ChessKingIcon({ color = 'white', size = 16, className = '' }: ChessPieceIconProps) {
  const isWhite = color === 'white';
  const fill = isWhite ? '#F8F7F4' : '#1E1C1A';
  const stroke = isWhite ? '#262421' : '#E6E3DD';
  const detail = isWhite ? '#5C5852' : '#CFCCC5';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 select-none ${className}`}
    >
      {/* Cross finial */}
      <path
        d="M12 2.2V6.6M9.8 4.4H14.2"
        stroke={isWhite ? '#F8F7F4' : '#E6E3DD'}
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d="M12 2.2V6.6M9.8 4.4H14.2"
        stroke={stroke}
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      {/* Staunton double-lobed crown */}
      <path
        d="M12 8.2C10.5 6.4 6.2 6.7 5.2 9.4C4.4 11.6 6.1 14.2 8.1 15.6H15.9C17.9 14.2 19.6 11.6 18.8 9.4C17.8 6.7 13.5 6.4 12 8.2Z"
        fill={fill}
        stroke={stroke}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Central crown rib */}
      <path d="M12 8.2V15.5" stroke={detail} strokeWidth="1.35" strokeLinecap="round" />
      {/* Upper collar + pedestal base */}
      <path
        d="M7.6 15.6C9.8 14.9 14.2 14.9 16.4 15.6L17.3 18.3C14.7 17.4 9.3 17.4 6.7 18.3L7.6 15.6Z"
        fill={fill}
        stroke={stroke}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M6.2 18.3C9.2 17.4 14.8 17.4 17.8 18.3L18.2 20.4C15 19.5 9 19.5 5.8 20.4L6.2 18.3Z"
        fill={fill}
        stroke={stroke}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * High-craft Turn Indicator badge (replaces emoji circles like ⚪ and ⚫)
 */
export function TurnIndicatorBadge({
  turn,
  label,
  className = '',
}: {
  turn: 'white' | 'black';
  label?: string;
  className?: string;
}) {
  const isWhite = turn === 'white';
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap px-2 py-0.5 rounded-full text-xs font-semibold ${
        isWhite
          ? 'bg-fg/10 text-fg border border-fg/20'
          : 'bg-surface/80 text-fg border border-fg/10'
      } ${className}`}
    >
      <span
        className={`h-2.5 w-2.5 rounded-full ${
          isWhite
            ? 'bg-radial border border-line shadow-[0_0_6px_rgba(255,255,255,0.4)]'
            : 'bg-surface border border-line-strong'
        }`}
      />
      {label || (isWhite ? 'White' : 'Black')}
    </span>
  );
}

function PieceGlyph({
  letter,
  color,
  size,
}: {
  letter: string;
  color: 'white' | 'black';
  size: number;
}) {
  switch (letter) {
    case 'N':
      return <ChessKnightIcon color={color} size={size} className="inline-block align-[-2px]" />;
    case 'B':
      return <ChessBishopIcon color={color} size={size} className="inline-block align-[-2px]" />;
    case 'R':
      return <ChessRookIcon color={color} size={size} className="inline-block align-[-2px]" />;
    case 'Q':
      return <ChessQueenIcon color={color} size={size} className="inline-block align-[-2px]" />;
    case 'K':
      return <ChessKingIcon color={color} size={size} className="inline-block align-[-2px]" />;
    default:
      return null;
  }
}

/**
 * Renders SAN notation with crisp SVG chess piece figurines matching ChessAtlas PV lines.
 */
export function SanMoveFigurine({
  san,
  color = 'white',
  size = 14,
  className = '',
}: {
  san: string;
  color?: 'white' | 'black';
  size?: number;
  className?: string;
}) {
  if (!san) return null;

  // Castling stays pure text
  if (san.startsWith('O-O')) {
    return <span className={`inline-flex items-center ${className}`}>{san}</span>;
  }

  const first = san[0];
  const isPiece = first === 'N' || first === 'B' || first === 'R' || first === 'Q' || first === 'K';
  const body = isPiece ? san.slice(1) : san;

  // Handle promotion suffix like "=Q", "=N", "=R", "=B"
  const promoMatch = body.match(/^(.*)=([NBRQ])(.*)$/);

  return (
    <span className={`inline-flex items-center gap-[1px] ${className}`}>
      {isPiece && <PieceGlyph letter={first} color={color} size={size} />}
      {promoMatch ? (
        <>
          <span>{promoMatch[1]}=</span>
          <PieceGlyph letter={promoMatch[2]} color={color} size={size} />
          {promoMatch[3] && <span>{promoMatch[3]}</span>}
        </>
      ) : (
        <span>{body}</span>
      )}
    </span>
  );
}
