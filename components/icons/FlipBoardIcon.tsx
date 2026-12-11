import React from 'react';

/** Flip-board icon: two looped arrows, the top one pointing left and the bottom one right (Lucide stroke style). */
export function FlipBoardIcon({ className = 'h-4 w-4', ...rest }: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...rest}
    >
      <path d="m7 2-4 4 4 4" />
      <path d="M21 11v-1a4 4 0 0 0-4-4H3" />
      <path d="m17 22 4-4-4-4" />
      <path d="M3 13v1a4 4 0 0 0 4 4h14" />
    </svg>
  );
}
