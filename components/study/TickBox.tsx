'use client';

import React from 'react';
import { Check, Minus } from 'lucide-react';

export type TickState = 'on' | 'off' | 'some';

const box = (state: TickState) =>
  `flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
    state === 'off' ? 'border-line-strong bg-canvas' : 'border-ink bg-ink text-on-ink'
  }`;

function Mark({ state }: { state: TickState }) {
  if (state === 'on') return <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />;
  if (state === 'some') return <Minus className="h-3 w-3" strokeWidth={3} aria-hidden="true" />;
  return null;
}

/**
 * The account checkbox used by every account picker. With `onClick` it is a real checkbox;
 * without, it only shows the state inside a row that is itself the control.
 */
export default function TickBox({ state, onClick, label }: { state: TickState; onClick?: () => void; label?: string }) {
  if (!onClick) {
    return (
      <span className={box(state)} aria-hidden="true">
        <Mark state={state} />
      </span>
    );
  }
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={state === 'on' ? true : state === 'off' ? false : 'mixed'}
      aria-label={label}
      onClick={onClick}
      className={box(state)}
    >
      <Mark state={state} />
    </button>
  );
}
