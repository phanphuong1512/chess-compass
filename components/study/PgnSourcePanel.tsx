'use client';

import React, { useRef, useState } from 'react';
import { FileText, FileUp, Loader2, Radio, Trophy, X } from 'lucide-react';
import { useI18n } from '@/components/i18n/I18nProvider';
import { errorText } from '@/lib/i18n';
import { fetchChessResultsGames } from '@/lib/api/chessResults';
import { MAX_PGN_BYTES, gamesFromPgnText, playersInGames } from '@/lib/chess/pgnGames';
import { eventNameOf, fetchBroadcastPgn, parseBroadcastUrl } from '@/lib/api/lichessBroadcast';
import type { PgnSource } from '@/components/study/AccountListInput';

/** Shared look of the two rows every source panel has, so switching sources never moves the form. */
const CARD = 'flex h-[3.875rem] items-center gap-3 rounded-xl border bg-sunken px-3';
const ROW = 'flex h-9 items-center gap-2';

/**
 * Games from a PGN file (picked, dropped or pasted), a Lichess broadcast link or a chess-results.com search, then the
 * player whose games are used. Always two rows high, whatever its state.
 */
export default function PgnSourcePanel({
  mode,
  value,
  onChange,
  disabled,
}: {
  mode: 'file' | 'broadcast' | 'otb';
  value: PgnSource | null;
  onChange: (next: PgnSource | null) => void;
  disabled?: boolean;
}) {
  const { t, tp } = useI18n();
  const fileRef = useRef<HTMLInputElement>(null);
  const [pasted, setPasted] = useState('');
  const [link, setLink] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const read = (text: string, fileName: string, kind: 'file' | 'broadcast') => {
    const games = gamesFromPgnText(text);
    if (games.length === 0) {
      setError(t('No finished games were found in this PGN.'));
      return;
    }
    const players = playersInGames(games);
    setError(null);
    setPasted('');
    onChange({ kind, fileName, games, players, player: players[0].name });
  };

  const readFile = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > MAX_PGN_BYTES) {
      setError(t('The file is larger than {n} MB.', { n: MAX_PGN_BYTES / 1024 / 1024 }));
      return;
    }
    read(await file.text(), file.name, 'file');
  };

  const searchOtb = async () => {
    setBusy(true);
    setError(null);
    try {
      const games = await fetchChessResultsGames(link);
      const players = playersInGames(games);
      // A search by name can find several people; the list starts with the one who played most.
      onChange({ kind: 'otb', fileName: 'chess-results.com', games, players, player: players[0].name });
    } catch (err) {
      setError(errorText(err, t, 'chess-results.com did not answer. Try again in a minute.'));
    } finally {
      setBusy(false);
    }
  };

  const loadBroadcast = async () => {
    const ref = parseBroadcastUrl(link);
    if (!ref) {
      setError(t('Paste a lichess.org/broadcast/… link.'));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const text = await fetchBroadcastPgn(ref);
      read(text, eventNameOf(text)?.split(' | ')[0] ?? t('Broadcast'), 'broadcast');
    } catch (err) {
      setError(errorText(err, t, 'Could not load the broadcast.'));
    } finally {
      setBusy(false);
    }
  };

  const Icon = { broadcast: Radio, otb: Trophy, file: FileText }[mode];
  const load = mode === 'otb' ? searchOtb : loadBroadcast;

  // A loaded source of this kind: its name, size, and the player to use.
  if (value && (value.kind ?? 'file') === mode) {
    return (
      <div className="space-y-2">
        <div className={`${CARD} border-win/40`}>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line bg-surface">
            <Icon className="h-4 w-4 text-fg-2" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-fg" translate="no">{value.fileName}</p>
            <p className="text-xs tabular-nums text-fg-2">
              {tp(value.games.length, '{n} game', '{n} games')} · {t('filters apply to online accounts only')}
            </p>
          </div>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChange(null)}
            className="rounded p-1 text-fg-3 transition-colors hover:bg-loss/20 hover:text-loss"
            aria-label={mode === 'file' ? t('Remove the PGN file') : mode === 'otb' ? t('Search for another player') : t('Remove the broadcast')}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <label className={ROW}>
          <span className="shrink-0 text-xs font-medium text-fg-2">{t('Player')}</span>
          <select
            value={value.player}
            disabled={disabled}
            onChange={(e) => onChange({ ...value, player: e.target.value })}
            className="h-9 min-w-0 flex-1 rounded-lg border border-line-strong bg-surface px-2.5 text-sm text-fg focus:border-ink"
          >
            {value.players.map((p) => (
              <option key={p.name} value={p.name}>
                {p.name} · {tp(p.games, '{n} game', '{n} games')}
              </option>
            ))}
          </select>
        </label>
      </div>
    );
  }

  if (mode !== 'file') {
    return (
      // Not a <form>: this panel sits inside the page's form, and Enter is handled on the field.
      <div className="space-y-2">
        <label className={`${CARD} ${error ? 'border-loss/60' : 'border-line focus-within:border-ink'}`}>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line bg-surface">
            <Icon className="h-4 w-4 text-fg-2" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className={`block truncate text-2xs font-semibold ${error ? 'text-loss' : 'text-fg-2'}`} role={error ? 'alert' : undefined}>
              {error ?? (mode === 'otb' ? t('Player on chess-results.com') : t('Lichess broadcast link'))}
            </span>
            <input
              value={link}
              onChange={(e) => {
                setLink(e.target.value);
                setError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  load();
                }
              }}
              disabled={disabled || busy}
              placeholder={mode === 'otb' ? t('FIDE ID, or Nguyen Van A') : 'lichess.org/broadcast/…'}
              autoComplete="off"
              spellCheck={false}
              style={{ outline: 'none' }}
              className="w-full bg-transparent text-base font-semibold text-fg outline-none placeholder:font-normal placeholder:text-fg-3"
            />
          </span>
          <button
            type="button"
            onClick={load}
            disabled={disabled || busy || !link.trim()}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-line px-3 text-xs font-semibold text-fg transition-colors hover:bg-surface disabled:opacity-50"
          >
            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
            {mode === 'otb' ? t('Search') : t('Load')}
          </button>
        </label>
        <p className={`${ROW} text-xs text-fg-3`}>{mode === 'otb' ? t('Over-the-board tournament games. Family name first; a FIDE ID is exact.') : t('Every finished game of every round is used; pick the player next.')}</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        disabled={disabled}
        onClick={() => fileRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          readFile(e.dataTransfer.files?.[0]);
        }}
        className={`${CARD} w-full border-dashed text-left ${dragging ? 'border-ink bg-ink/[0.06]' : error ? 'border-loss/60' : 'border-line-strong hover:border-ink'}`}
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line bg-surface">
          <FileUp className="h-4 w-4 text-fg-2" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-fg">{t('Choose a PGN file or drop it here')}</span>
          <span className={`block truncate text-xs ${error ? 'text-loss' : 'text-fg-3'}`} role={error ? 'alert' : undefined}>
            {error ?? t('Games exported from Chess.com, Lichess, ChessBase or a tournament')}
          </span>
        </span>
      </button>
      <input
        ref={fileRef}
        type="file"
        accept=".pgn,application/x-chess-pgn,text/plain"
        className="hidden"
        onChange={(e) => {
          readFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <div className={ROW}>
        <textarea
          value={pasted}
          onChange={(e) => setPasted(e.target.value)}
          disabled={disabled}
          rows={1}
          placeholder={t('…or paste PGN here')}
          aria-label={t('Paste PGN')}
          className="h-9 min-w-0 flex-1 resize-none rounded-lg border border-line bg-sunken px-3 py-2 font-mono text-xs leading-5 text-fg placeholder:font-sans placeholder:text-fg-3 focus:border-ink"
        />
        <button
          type="button"
          disabled={disabled || !pasted.trim()}
          onClick={() => read(pasted, t('Pasted PGN'), 'file')}
          className="h-9 shrink-0 rounded-lg border border-line px-3 text-xs font-semibold text-fg transition-colors hover:bg-sunken disabled:opacity-50"
        >
          {t('Use pasted PGN')}
        </button>
      </div>
    </div>
  );
}
