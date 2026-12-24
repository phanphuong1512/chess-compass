import React from 'react';

/**
 * The one heading of a page: title, a sentence on what it is for, and its actions. On phones the top bar
 * already shows the title, so here it is only kept for screen readers.
 */
export default function PageHeader({
  title,
  note,
  alwaysShow,
  children,
}: {
  title: string;
  note?: React.ReactNode;
  /** Show the title on phones too, when it differs from the top bar's. */
  alwaysShow?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <header className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      <div className="min-w-0">
        <h1 className={`font-narrow text-3xl font-bold leading-tight tracking-tight text-fg ${alwaysShow ? '' : 'max-md:sr-only'}`}>{title}</h1>
        {note && <p className="max-w-[65ch] text-sm text-fg-2 md:mt-1">{note}</p>}
      </div>
      {children}
    </header>
  );
}
