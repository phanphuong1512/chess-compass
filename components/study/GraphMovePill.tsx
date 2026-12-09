'use client';

import { useI18n } from '@/components/i18n/I18nProvider';
import React from 'react';
import { Flag } from 'lucide-react';
import { SanMoveFigurine } from '@/components/icons/ChessPieceIcons';

/*
 * One look for every line graph (the compact graph under the board and the full Graph view):
 * a white move is a light pill, a black move a dark pill, the current move is filled with ink,
 * moves on the selected line get an ink outline, and edges share one stroke.
 */

export const GRAPH_EDGE_IDLE = 'var(--line-strong)';
export const GRAPH_EDGE_ACTIVE = 'var(--ink)';
export function graphEdgeWidth(active: boolean): number {
  return active ? 2 : 1.5;
}

export type GraphMoveStatus = 'learned' | 'due' | 'new' | null | undefined;

interface PillProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  san: string;
  moveNumber: number;
  isWhite: boolean;
  current?: boolean;
  onPath?: boolean;
  status?: GraphMoveStatus;
  /** An opponent reply the repertoire has no answer to yet. */
  gap?: boolean;
  size?: 'sm' | 'md';
}

export function GraphMovePill({
  san,
  moveNumber,
  isWhite,
  current = false,
  onPath = false,
  status,
  gap = false,
  size = 'sm',
  className = '',
  ...rest
}: PillProps) {
  const { t } = useI18n();
  const side = isWhite
    ? 'bg-move-w text-move-w-fg border-move-w-fg/20 hover:border-move-w-fg/45'
    : 'bg-move-b text-move-b-fg border-move-b-fg/20 hover:border-move-b-fg/45';
  const state = current
    ? 'bg-ink text-on-ink border-ink ring-2 ring-ink/35'
    : onPath
      ? `${side} !border-ink ring-1 ring-ink`
      : side;
  const prefix = isWhite ? `${moveNumber}.` : `${moveNumber}…`;
  return (
    <button
      type="button"
      title={`${isWhite ? `${moveNumber}.` : `${moveNumber}...`}${san}`}
      {...rest}
      className={`flex h-full w-full items-center justify-center gap-1 truncate rounded-md border px-1.5 font-semibold tabular-nums transition-colors cursor-pointer select-none ${
        size === 'md' ? 'text-xs' : 'text-2xs'
      } ${state} ${className}`}
    >
      <span className="shrink-0 opacity-65">{prefix}</span>
      <SanMoveFigurine san={san} color={isWhite ? 'white' : 'black'} size={size === 'md' ? 13 : 10} />
      {gap ? (
        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-loss" title={t('Unprepared reply')} />
      ) : status === 'learned' ? (
        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-win" title={t('Learned')} />
      ) : status === 'due' ? (
        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-warn" title={t('Due for review')} />
      ) : null}
    </button>
  );
}

/** The start position node of a line graph. */
export function GraphRootMarker({
  current = false,
  className = '',
  ...rest
}: { current?: boolean } & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'>) {
  const { t } = useI18n();
  return (
    <button
      type="button"
      title={t('Starting position')}
      {...rest}
      className={`flex h-full w-full items-center justify-center rounded-md border border-ink bg-ink text-on-ink transition-colors cursor-pointer hover:bg-ink-strong ${
        current ? 'ring-2 ring-ink/35' : ''
      } ${className}`}
    >
      <Flag className="h-3/5 max-h-4 w-auto" aria-hidden="true" />
    </button>
  );
}
