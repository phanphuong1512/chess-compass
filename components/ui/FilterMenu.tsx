'use client';

import React from 'react';
import { Check, ChevronDown, X } from 'lucide-react';

export interface FilterMenuOption<T extends string> {
  id: T;
  label: string;
  /** Drawn before the label, in the menu and on the button once chosen. */
  icon?: React.ReactNode;
  /** Small monospace hint at the right of the menu row, e.g. "1.e4 e5". */
  hint?: string;
}

interface FilterMenuProps<T extends string> {
  /** Button text while nothing is chosen, e.g. "Level". */
  label: string;
  /** First row of the menu, which clears the filter, e.g. "All levels". */
  allLabel: string;
  clearLabel: string;
  value: T | 'all';
  options: Array<FilterMenuOption<T>>;
  onChange: (value: T | 'all') => void;
}

/**
 * A compact single-choice filter: a quiet "Label ▾" button that opens a menu. Once a value is
 * chosen the button lights up with the value (its icon says which filter) and an × beside it to clear. Choosing the chosen
 * value again also clears it.
 */
export default function FilterMenu<T extends string>({
  label,
  allLabel,
  clearLabel,
  value,
  options,
  onChange,
}: FilterMenuProps<T>) {
  const [open, setOpen] = React.useState(false);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const buttonRef = React.useRef<HTMLButtonElement>(null);
  const itemRefs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const menuId = React.useId();
  const chosen = value === 'all' ? null : (options.find((o) => o.id === value) ?? null);
  const rows: Array<{
    id: T | 'all';
    label: string;
    icon?: React.ReactNode;
    hint?: string;
  }> = [{ id: 'all', label: allLabel }, ...options];

  React.useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointer);
    // Focus the chosen row (or the first) so arrows work straight away.
    const start = Math.max(
      0,
      rows.findIndex((r) => r.id === value),
    );
    itemRefs.current[start]?.focus();
    return () => document.removeEventListener('pointerdown', onPointer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const close = (refocus: boolean) => {
    setOpen(false);
    if (refocus) buttonRef.current?.focus();
  };

  const pick = (id: T | 'all') => {
    onChange(id !== 'all' && id === value ? 'all' : id);
    close(true);
  };

  const onMenuKey = (e: React.KeyboardEvent) => {
    const items = itemRefs.current.filter(Boolean) as HTMLButtonElement[];
    const at = items.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const step = e.key === 'ArrowDown' ? 1 : -1;
      items[(at + step + items.length) % items.length]?.focus();
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      items[e.key === 'Home' ? 0 : items.length - 1]?.focus();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      close(true);
    } else if (e.key === 'Tab') {
      setOpen(false);
    }
  };

  return (
    <div ref={rootRef} className="relative inline-flex">
      <div
        className={`inline-flex h-9 items-center rounded-full border text-[13px] transition-colors ${
          chosen
            ? 'border-ink/60 bg-ink/12 text-fg'
            : 'border-line bg-transparent text-fg-2 hover:border-line-strong hover:text-fg'
        }`}
      >
        <button
          ref={buttonRef}
          type="button"
          aria-haspopup="menu"
          aria-label={chosen ? `${label}: ${chosen.label}` : undefined}
          aria-expanded={open}
          aria-controls={open ? menuId : undefined}
          onClick={() => setOpen((o) => !o)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setOpen(true);
            }
          }}
          className={`inline-flex h-full items-center gap-2 rounded-full font-semibold ${chosen ? 'pl-3.5 pr-1.5' : 'px-3.5'}`}
        >
          {chosen ? (
            <>
              {chosen.icon}
              <span>{chosen.label}</span>
            </>
          ) : (
            <>
              <span>{label}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </>
          )}
        </button>
        {chosen && (
          <button
            type="button"
            onClick={() => onChange('all')}
            aria-label={`${clearLabel}: ${label}`}
            className="mr-1 inline-flex h-7 w-7 items-center justify-center rounded-full text-fg-2 transition-colors hover:bg-fg/10 hover:text-fg"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label={label}
          onKeyDown={onMenuKey}
          className="absolute left-0 top-full z-30 mt-2 min-w-56 overflow-hidden rounded-xl border border-line bg-raised p-1 shadow-xl shadow-black/30"
        >
          {rows.map((row, i) => {
            const checked = row.id === value;
            return (
              <React.Fragment key={row.id}>
                <button
                  ref={(el) => {
                    itemRefs.current[i] = el;
                  }}
                  type="button"
                  role="menuitemradio"
                  aria-checked={checked}
                  onClick={() => pick(row.id)}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] outline-none transition-colors hover:bg-fg/8 focus-visible:bg-fg/8 ${
                    checked ? 'font-bold text-fg' : 'font-medium text-fg-2'
                  }`}
                >
                  <span className="flex w-4 shrink-0 justify-center">
                    {checked && <Check className="h-3.5 w-3.5 text-ink" aria-hidden="true" />}
                  </span>
                  {row.icon}
                  <span className="flex-1 whitespace-nowrap">{row.label}</span>
                  {row.hint && (
                    <span className="whitespace-nowrap pl-3 font-mono text-[11px] text-fg-3">{row.hint}</span>
                  )}
                </button>
                {i === 0 && <div role="separator" className="mx-1.5 my-1 h-px bg-line" />}
              </React.Fragment>
            );
          })}
        </div>
      )}
    </div>
  );
}
