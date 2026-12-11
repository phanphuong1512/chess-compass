'use client';

import { useI18n } from '@/components/i18n/I18nProvider';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { Eye, Puzzle, X } from 'lucide-react';
import { ChessKnightIcon } from '@/components/icons/ChessPieceIcons';
import { ProgressRing } from './ChapterBrowser';
import MasterGamesDialog from './MasterGamesDialog';
import type { RepertoireLine } from '@/lib/chess/repertoireTree';
import {
  addToProgress,
  loadCachedGames,
  loadExtrasProgress,
  masterQueryFens,
  MASTER_GAMES_MAX,
  mergeRoundRobin,
  parseTopGame,
  puzzleOpeningKey,
  repertoireFamily,
  saveCachedGames,
  TACTICS_GOAL,
  type ExtrasProgress,
  type MasterGameRef,
} from '@/lib/chess/repertoireExtras';

const PuzzlesView = dynamic(() => import('./PuzzlesView'));

interface Props {
  repertoireId: string;
  color: 'white' | 'black';
  lines: RepertoireLine[];
  chapterFens: string[];
  prepared: (fen: string) => string[];
}

/** Master Games and Tactics cards, shown after a repertoire's chapters. */
export default function RepertoireExtraCards({ repertoireId, color, lines, chapterFens, prepared }: Props) {
  const { t, tp } = useI18n();
  const [progress, setProgress] = useState<ExtrasProgress>({ read: [], solved: [] });
  const [games, setGames] = useState<MasterGameRef[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<'masters' | 'tactics' | null>(null);

  useEffect(() => setProgress(loadExtrasProgress(localStorage, repertoireId)), [repertoireId]);

  const family = useMemo(() => repertoireFamily(lines), [lines]);
  const fens = useMemo(() => masterQueryFens(lines, chapterFens), [lines, chapterFens]);
  const signature = fens.join('|');

  useEffect(() => {
    const fens = signature ? signature.split('|') : [];
    if (fens.length === 0) return;
    const cached = loadCachedGames(localStorage, repertoireId, signature);
    if (cached) {
      setGames(cached);
      return;
    }
    let live = true;
    setLoading(true);
    setError(null);
    Promise.all(
      fens.map(async (fen) => {
        const qs = new URLSearchParams({ fen, mode: 'masters', topGames: '15', moves: '0' });
        const res = await fetch(`/api/lichess/explorer?${qs}`);
        if (!res.ok) throw new Error(String(res.status));
        const body = (await res.json()) as { topGames?: unknown[] };
        return (body.topGames ?? []).map(parseTopGame).filter((g): g is MasterGameRef => g !== null);
      })
    )
      .then((perPosition) => {
        if (!live) return;
        const merged = mergeRoundRobin(perPosition, MASTER_GAMES_MAX);
        setGames(merged);
        saveCachedGames(localStorage, repertoireId, signature, merged);
      })
      .catch(() => live && setError(t('Could not load master games from Lichess.')))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [signature, repertoireId, t]);

  const markRead = useCallback((id: string) => setProgress(addToProgress(localStorage, repertoireId, 'read', id)), [repertoireId]);
  const markSolved = useCallback((id: string) => setProgress(addToProgress(localStorage, repertoireId, 'solved', id)), [repertoireId]);

  const readCount = progress.read.filter((id) => games.some((g) => g.id === id)).length;
  const solvedCount = Math.min(TACTICS_GOAL, progress.solved.length);
  const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0);

  const source = useMemo(
    () =>
      family
        ? {
            url: `/api/puzzles/next?opening=${encodeURIComponent(puzzleOpeningKey(family))}`,
            title: t('Tactics: {name}', { name: family }),
            subtitle: t('Puzzles from real games of this opening, from the Lichess puzzle database.'),
          }
        : undefined,
    [family, t]
  );

  if (lines.length === 0) return null;

  const card = 'flex flex-col gap-3 rounded-xl border border-line bg-surface p-4 transition-colors hover:border-ink/50';
  const tile = 'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-sunken text-fg';
  const btn = 'inline-flex items-center gap-1.5 rounded-lg border border-line-strong px-3 py-1.5 text-xs font-semibold text-fg transition-colors hover:border-ink hover:text-ink';

  return (
    <>
      <article className={card}>
        <div className="flex items-start gap-3">
          <span className={tile} aria-hidden="true">
            <ChessKnightIcon color="white" size={22} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs text-fg-3">{t('Lichess Masters database')}</p>
            <h3 className="text-base font-bold leading-snug text-fg">{t('Master games')}</h3>
            <p className="mt-0.5 text-xs text-fg-2 tabular-nums">
              {loading && games.length === 0 ? t('Loading…') : error && games.length === 0 ? error : t('{read}/{total} games read', { read: readCount, total: games.length })}
            </p>
          </div>
          <ProgressRing percent={pct(readCount, games.length)} label={t('{n}% read', { n: pct(readCount, games.length) })} />
        </div>
        <div>
          <button type="button" onClick={() => setOpen('masters')} disabled={games.length === 0 && !loading} className={`${btn} disabled:opacity-50`}>
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            {t('Read')}
          </button>
        </div>
      </article>

      {source && family && (
        <article className={card}>
          <div className="flex items-start gap-3">
            <span className={tile} aria-hidden="true">
              <Puzzle className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs text-fg-3">{family}</p>
              <h3 className="text-base font-bold leading-snug text-fg">{t('Tactics')}</h3>
              <p className="mt-0.5 text-xs text-fg-2 tabular-nums">{t('{solved}/{total} puzzles solved', { solved: solvedCount, total: TACTICS_GOAL })}</p>
            </div>
            <ProgressRing percent={pct(solvedCount, TACTICS_GOAL)} label={t('{n}% solved', { n: pct(solvedCount, TACTICS_GOAL) })} />
          </div>
          <div>
            <button type="button" onClick={() => setOpen('tactics')} className="inline-flex items-center gap-1.5 rounded-lg border border-ink bg-ink px-3 py-1.5 text-xs font-semibold text-on-ink transition-colors hover:bg-ink-strong">
              <Puzzle className="h-3.5 w-3.5" aria-hidden="true" />
              {t('Train')}
              <span className="ml-0.5 min-w-5 rounded-full bg-on-ink/20 px-1.5 text-center text-2xs font-bold leading-4 tabular-nums text-on-ink">
                {Math.max(0, TACTICS_GOAL - solvedCount)}
              </span>
            </button>
          </div>
        </article>
      )}

      {open === 'masters' && (
        <MasterGamesDialog
          title={t('Master games')}
          color={color}
          games={games}
          loading={loading}
          error={error}
          read={progress.read}
          prepared={prepared}
          onRead={markRead}
          onClose={() => setOpen(null)}
        />
      )}
      {open === 'tactics' && source && (
        <TacticsDialog onClose={() => setOpen(null)} label={tp(solvedCount, '{n} solved', '{n} solved')}>
          <PuzzlesView source={source} onSolved={markSolved} />
        </TacticsDialog>
      )}
    </>
  );
}

function TacticsDialog({ children, onClose, label }: { children: React.ReactNode; onClose: () => void; label: string }) {
  const { t } = useI18n();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[120] overflow-y-auto bg-canvas px-4 pb-5 pt-14 sm:px-6" role="dialog" aria-modal="true" aria-label={label}>
      <button type="button" onClick={onClose} aria-label={t('Close')} className="fixed right-4 top-3 z-10 rounded-lg border border-line bg-surface p-1.5 text-fg-2 hover:bg-fg/5 hover:text-fg">
        <X size={18} aria-hidden="true" />
      </button>
      {children}
    </div>
  );
}
