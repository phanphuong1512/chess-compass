'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Lock, Swords } from 'lucide-react';
import { useI18n } from '@/components/i18n/I18nProvider';
import { useAuth } from '@/lib/auth/useAuth';
import SparringDialog, { type SparringSetup } from './SparringDialog';
import { buildTwinProfile, sampleBook } from '@/lib/chess/twin';
import type { IndexedOpponentSample, OpponentGameSummary } from '@/lib/chess/opponentScout';

/** "Play against X's Twin": a bot built from the scouted player's own games. Premium. */
export default function TwinBanner({ sample, games }: { sample: IndexedOpponentSample; games: OpponentGameSummary[] }) {
  const { t, num } = useI18n();
  const { user } = useAuth();
  const [userColor, setUserColor] = useState<'white' | 'black' | null>(null);
  const name = sample.opponent.username;
  // Engine-scanned games carry evaluations, so the profile is rebuilt when they arrive.
  const profile = useMemo(() => buildTwinProfile({ games, opponent: sample.opponent }), [games, sample.opponent]);
  const asWhite = games.filter((g) => g.side === 'w').length;

  const setup = useMemo<SparringSetup | null>(() => {
    if (!userColor) return null;
    const twinSide = userColor === 'white' ? 'b' : 'w';
    return {
      title: t("{name}'s Twin", { name }),
      subtitle: t('Their own moves while the game stays in positions they reached; after that, engine moves picked to match their errors and style.'),
      userColor,
      profile,
      bookFor: (fen) => sampleBook(sample, twinSide, fen),
      bookLabel: (m, total) => t('Played in {n} of {total} of their games from here', { n: m.count, total }),
    };
  }, [userColor, games, profile, sample, name, t]);

  const locked = user?.limited === true;
  const btn = 'inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors';

  return (
    <section aria-labelledby="twin-title" className="flex flex-col gap-3 rounded-xl border border-line bg-surface px-4 py-3.5 sm:flex-row sm:items-center">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-ink/10 text-ink" aria-hidden="true">
        <Swords className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <h3 id="twin-title" className="text-sm font-semibold text-fg">
          {t("Play against {name}'s Twin", { name })}
        </h3>
        <p className="text-xs text-fg-2">{t('A bot that plays their real openings, at their level and in their style.')}</p>
      </div>
      <div className="shrink-0 text-xs text-fg-3 sm:text-right">
        {t('Based on')} <span className="font-narrow text-lg font-bold text-fg tabular-nums">{num(games.length)}</span> {t('games')}
        <span className="block text-2xs">
          {profile.errorSource === 'measured' ? t('Errors measured from their games') : t('Errors from their rating')}
        </span>
      </div>
      {locked ? (
        <Link href="/pricing" className={`${btn} border border-line-strong text-fg hover:border-ink`}>
          <Lock className="h-3.5 w-3.5 text-warn" aria-hidden="true" />
          {t('Premium feature')}
        </Link>
      ) : (
        <div className="flex gap-2">
          <button type="button" onClick={() => setUserColor('white')} disabled={games.length - asWhite === 0} className={`${btn} bg-ink text-on-ink hover:bg-ink-strong disabled:opacity-40`}>
            {t('Play as White')}
          </button>
          <button type="button" onClick={() => setUserColor('black')} disabled={asWhite === 0} className={`${btn} border border-line-strong text-fg hover:border-ink disabled:opacity-40`}>
            {t('Play as Black')}
          </button>
        </div>
      )}
      {setup && <SparringDialog setup={setup} onClose={() => setUserColor(null)} />}
    </section>
  );
}
