'use client';

import React from 'react';
import { Clock } from 'lucide-react';
import { LeaguePiece3DIcon } from '@/components/icons/Tactile3DIcons';
import { useI18n } from '@/components/i18n/I18nProvider';
import { LEAGUE_PIECE_SVG } from '@/components/icons/leaguePieceSvg';
import { LEAGUES } from '@/lib/progress/leagues';

/** Fill and outline per league: lit in its own colour when reached. */
export const LEAGUE_COLORS: Array<{ fill: string; line: string }> = [
  { fill: '#C9783F', line: '#6B3A17' },
  { fill: '#C9D1DB', line: '#5B6573' },
  { fill: '#E8B93A', line: '#7A5A0C' },
  { fill: '#8FD8DE', line: '#2F6F75' },
  { fill: '#3FC27F', line: '#16603A' },
  { fill: '#7BA8FF', line: '#24489A' },
];
const LOCKED = { fill: 'color-mix(in srgb, var(--fg) 12%, transparent)', line: 'color-mix(in srgb, var(--fg) 30%, transparent)' };

export function LeaguePiece({ league, lit, size }: { league: number; lit: boolean; size: number }) {
  const c = lit ? LEAGUE_COLORS[league] : LOCKED;
  return (
    <svg
      viewBox="0 0 45 45"
      width={size}
      height={size}
      aria-hidden="true"
      style={{ ['--piece-fill' as string]: c.fill, ['--piece-line' as string]: c.line }}
      dangerouslySetInnerHTML={{ __html: LEAGUE_PIECE_SVG[LEAGUES[league].piece] }}
    />
  );
}

function timeLeft(ms: number): { d: number; h: number; m: number } {
  const total = Math.max(0, Math.floor(ms / 60_000));
  return { d: Math.floor(total / 1440), h: Math.floor((total % 1440) / 60), m: total % 60 };
}

/** The league ladder: leagues reached are lit, the current one is marked; title and time left below. */
export default function LeagueStrip({ league, promoteCount, weekEndsAt, isTop }: { league: number; promoteCount: number; weekEndsAt: number; isTop: boolean }) {
  const { t } = useI18n();
  const [now, setNow] = React.useState(() => Date.now());
  React.useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);
  const left = timeLeft(weekEndsAt - now);
  const name = t(LEAGUES[league].name);
  return (
    <section aria-label={t('League')} className="rounded-2xl border border-line bg-surface px-4 pb-5 pt-4">
      <div className="overflow-x-auto [scrollbar-width:none]">
      <ol className="mx-auto flex w-max items-end gap-0.5 sm:gap-4">
        {LEAGUES.map((l, i) => {
          const current = i === league;
          return (
            <li key={l.id} className="flex w-[3.25rem] shrink-0 flex-col items-center sm:w-20" aria-current={current ? 'true' : undefined}>
              <span className={`transition-transform ${current ? 'scale-110' : ''} ${i <= league ? '' : 'opacity-45 grayscale'}`}>
                <LeaguePiece3DIcon tier={l.id} className={current ? 'h-12 w-12' : 'h-9 w-9'} />
              </span>
              <span className={`mt-1.5 whitespace-nowrap text-[11px] font-bold sm:text-xs ${current ? 'text-fg' : i < league ? 'text-fg-2' : 'text-fg-3'}`}>{t(l.name)}</span>
              <span className={`mt-1 h-0.5 w-6 rounded-full ${current ? 'bg-ink' : 'bg-transparent'}`} />
            </li>
          );
        })}
      </ol>
      </div>
      <div className="mt-3 text-center">
        <h2 className="font-narrow text-2xl font-bold text-fg">{t('{name} League', { name })}</h2>
        <p className="mt-0.5 text-sm text-fg-2">
          {isTop ? t('The top league. Stay active to keep your place.') : t('Top {n} move up to the next league', { n: promoteCount })}
        </p>
        <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-ink/10 px-3 py-1 text-xs font-bold tabular-nums text-fg">
          <Clock className="h-3.5 w-3.5 text-ink" aria-hidden="true" />
          {left.d > 0 ? t('{d} d {h} h left', { d: left.d, h: left.h }) : t('{h} h {m} min left', { h: left.h, m: left.m })}
        </p>
      </div>
    </section>
  );
}
