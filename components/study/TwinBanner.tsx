'use client';

import React, { useMemo, useState } from 'react';
import Link from '@/components/ui/IntentLink';
import { Lock, Swords } from 'lucide-react';
import { useI18n } from '@/components/i18n/I18nProvider';
import { useAuth } from '@/lib/auth/useAuth';
import TwinSetupDialog from './TwinSetupDialog';
import SparringDialog, { type SparringSetup } from './SparringDialog';
import { buildTwinProfile, sampleBook } from '@/lib/chess/twin';
import type { IndexedOpponentSample, OpponentGameSummary } from '@/lib/chess/opponentScout';

/**
 * "Play against X's Twin": a bot built from the scouted player's own games. Premium.
 * `attached`: drawn as the bottom strip of the report's player card instead of a card of its own.
 */
export default function TwinBanner({ sample, games, attached = false }: { sample: IndexedOpponentSample; games: OpponentGameSummary[]; attached?: boolean }) {
  const { t, num } = useI18n();
  const { user } = useAuth();
  const [userColor, setUserColor] = useState<'white' | 'black' | null>(null);
  const [choosing, setChoosing] = useState(false);
  /** Elo added to their real level in the setup dialog; with a change the rating error model is used. */
  const [delta, setDelta] = useState(0);
  const name = sample.opponent.username;
  // Engine-scanned games carry evaluations, so the profile is rebuilt when they arrive.
  const profile = useMemo(() => buildTwinProfile({ games, opponent: sample.opponent }), [games, sample.opponent]);
  const asWhite = games.filter((g) => g.side === 'w').length;

  const setup = useMemo<SparringSetup | null>(() => {
    if (!userColor) return null;
    const played =
      delta === 0
        ? profile
        : {
            ...profile,
            rating: (profile.rating ?? 1500) + delta,
            // Their own errors are their real level; a stronger or weaker Twin errs like that rating instead.
            losses: { opening: [], middlegame: [], endgame: [] },
            errorSource: 'rating' as const,
          };
    const twinSide = userColor === 'white' ? 'b' : 'w';
    return {
      title: t("{name}'s Twin", { name }),
      subtitle: t('Their own moves while the game stays in positions they reached; after that, engine moves picked to match their errors and style.'),
      userColor,
      profile: played,
      bookFor: (fen) => sampleBook(sample, twinSide, fen),
      bookLabel: (m, total) => t('Played in {n} of {total} of their games from here', { n: m.count, total }),
    };
  }, [userColor, delta, profile, sample, name, t]);

  const locked = user?.limited === true;
  const btn = 'inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors';

  return (
    <section aria-labelledby="twin-title" className={`flex flex-col gap-3 sm:flex-row sm:items-center ${attached ? 'bg-sunken px-4 py-3.5 sm:px-5' : 'rounded-xl border border-line bg-surface px-4 py-3.5'}`}>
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
        <Link data-cta="premium-twin" href="/pricing" className={`${btn} border border-line-strong text-fg hover:border-ink`}>
          <Lock className="h-3.5 w-3.5 text-warn" aria-hidden="true" />
          {t('Premium feature')}
        </Link>
      ) : (
        <button type="button" onClick={() => setChoosing(true)} disabled={games.length === 0} className={`${btn} bg-ink px-5 text-on-ink hover:bg-ink-strong disabled:opacity-40`}>
          {t('Play the Twin')}
        </button>
      )}
      {choosing && (
        <TwinSetupDialog
          name={name}
          rating={profile.rating}
          games={games.length}
          canWhite={games.length - asWhite > 0}
          canBlack={asWhite > 0}
          onClose={() => setChoosing(false)}
          onStart={(c, d) => {
            setChoosing(false);
            setDelta(d);
            setUserColor(c);
          }}
        />
      )}
      {setup && <SparringDialog setup={setup} onClose={() => setUserColor(null)} />}
    </section>
  );
}
