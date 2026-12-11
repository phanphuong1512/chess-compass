'use client';

import React, { useRef, useState } from 'react';
import { FileText, FileUp, X } from 'lucide-react';
import { useI18n } from '@/components/i18n/I18nProvider';
import { MAX_PGN_BYTES, gamesFromPgnText, playersInGames } from '@/lib/chess/pgnGames';
import type { PgnSource } from '@/components/study/AccountListInput';

/**
 * A PGN file as a source of games: pick a file (or paste PGN), then the player whose games are
 * used. Every finished game of that player in the file is included.
 */
export default function PgnSourcePanel({
  value,
  onChange,
  disabled,
}: {
  value: PgnSource | null;
  onChange: (next: PgnSource | null) => void;
  disabled?: boolean;
}) {
  const { t, tp } = useI18n();
  const fileRef = useRef<HTMLInputElement>(null);
  const [pasted, setPasted] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const read = (text: string, fileName: string) => {
    const games = gamesFromPgnText(text);
    if (games.length === 0) {
      setError(t('No finished games were found in this PGN.'));
      return;
    }
    const players = playersInGames(games);
    setError(null);
    setPasted('');
    onChange({ fileName, games, players, player: players[0].name });
  };

  const readFile = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > MAX_PGN_BYTES) {
      setError(t('The file is larger than {n} MB.', { n: MAX_PGN_BYTES / 1024 / 1024 }));
      return;
    }
    read(await file.text(), file.name);
  };

  if (value) {
    return (
      <div className="space-y-3 rounded-xl border border-win/40 bg-sunken p-3">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line bg-surface">
            <FileText className="h-4 w-4 text-fg-2" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-fg" translate="no">{value.fileName}</p>
            <p className="text-xs tabular-nums text-fg-2">{tp(value.games.length, '{n} game', '{n} games')}</p>
          </div>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChange(null)}
            className="rounded p-1 text-fg-3 transition-colors hover:bg-loss/20 hover:text-loss"
            aria-label={t('Remove the PGN file')}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <label className="block space-y-1">
          <span className="block text-2xs font-semibold text-fg-2">{t('Player in this file')}</span>
          <select
            value={value.player}
            disabled={disabled}
            onChange={(e) => onChange({ ...value, player: e.target.value })}
            className="w-full rounded-lg border border-line-strong bg-surface px-2.5 py-2 text-sm text-fg focus:border-ink"
          >
            {value.players.map((p) => (
              <option key={p.name} value={p.name}>
                {p.name} · {tp(p.games, '{n} game', '{n} games')}
              </option>
            ))}
          </select>
        </label>
        <p className="text-2xs text-fg-3">{t('Every game of this player in the file is used; the filters below apply to online accounts only.')}</p>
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
        className={`flex w-full flex-col items-center gap-1.5 rounded-xl border border-dashed px-4 py-5 text-center transition-colors ${
          dragging ? 'border-ink bg-ink/[0.06]' : 'border-line-strong bg-sunken hover:border-ink'
        }`}
      >
        <FileUp className="h-5 w-5 text-fg-2" aria-hidden="true" />
        <span className="text-sm font-semibold text-fg">{t('Choose a PGN file or drop it here')}</span>
        <span className="text-xs text-fg-3">{t('Games exported from Chess.com, Lichess, ChessBase or a tournament')}</span>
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
      <textarea
        value={pasted}
        onChange={(e) => setPasted(e.target.value)}
        disabled={disabled}
        rows={3}
        placeholder={t('…or paste PGN here')}
        aria-label={t('Paste PGN')}
        className="w-full resize-y rounded-xl border border-line bg-sunken px-3 py-2 font-mono text-xs text-fg placeholder:font-sans placeholder:text-fg-3 focus:border-ink"
      />
      {pasted.trim() && (
        <button
          type="button"
          disabled={disabled}
          onClick={() => read(pasted, t('Pasted PGN'))}
          className="rounded-lg border border-line px-3 py-1.5 text-xs font-semibold text-fg transition-colors hover:bg-sunken"
        >
          {t('Use pasted PGN')}
        </button>
      )}
      {error && (
        <p className="text-xs text-loss" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
