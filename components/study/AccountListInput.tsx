'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Check, FileUp, Loader2, Plus, Radio, Trophy, X } from 'lucide-react';
import { useI18n } from '@/components/i18n/I18nProvider';
import { PlatformLogo } from '@/components/icons/PlatformIcons';
import { checkAccountExists, type AccountCheck } from '@/lib/api/accountExists';
import type { OpponentPlatform } from '@/lib/chess/opponentScout';
import type { ImportedGame } from '@/types/chess';
import PgnSourcePanel from '@/components/study/PgnSourcePanel';
import {
  MAX_ACCOUNTS,
  accountKey,
  addAccount,
  isValidUsername,
  parseAccounts,
  platformLabel,
  removeAccount,
  type PlayerAccount,
} from '@/lib/chess/playerAccounts';

const PLATFORMS: OpponentPlatform[] = ['chesscom', 'lichess'];
type Drafts = Record<OpponentPlatform, string>;
type Status = 'checking' | AccountCheck;
type PgnKind = 'pgn' | 'broadcast' | 'otb';
type SourceTile = OpponentPlatform | PgnKind;

/** A PGN file's games and the player whose games are used. */
export interface PgnSource {
  /** Where the games came from; a file when absent. */
  kind?: 'file' | 'broadcast' | 'otb';
  fileName: string;
  games: ImportedGame[];
  players: Array<{ name: string; games: number }>;
  player: string;
}

/**
 * Accounts of one player, per platform: the ones added with "Add another account" (`accounts`)
 * plus the name in each platform's field (`drafts`). A name is checked against the platform when
 * it is committed: Enter, leaving the field, or switching platform.
 */
function splitAccounts(list: PlayerAccount[]) {
  // The last saved account of each platform goes back into its field; the rest are chips.
  const nextDrafts: Drafts = { chesscom: '', lichess: '' };
  const chips: PlayerAccount[] = [];
  for (let i = list.length - 1; i >= 0; i--) {
    const a = list[i];
    if (!nextDrafts[a.platform]) nextDrafts[a.platform] = a.username;
    else chips.unshift(a);
  }
  return { nextDrafts, chips };
}

export function useAccountList(storageKey: string | null, fallback?: () => PlayerAccount[]) {
  const [accounts, setAccounts] = useState<PlayerAccount[]>([]);
  const [drafts, setDrafts] = useState<Drafts>({ chesscom: '', lichess: '' });
  const [committed, setCommitted] = useState<Drafts>({ chesscom: '', lichess: '' });
  const [platform, setPlatform] = useState<OpponentPlatform>('chesscom');
  const [tile, setTile] = useState<SourceTile>('chesscom');
  const [pgn, setPgnState] = useState<PgnSource | null>(null);
  const [status, setStatus] = useState<Record<string, Status>>({});
  const asked = useRef(new Set<string>());
  // State, not a ref: saving must wait until the loaded list has rendered, or it would save [] first.
  const [loaded, setLoaded] = useState(false);
  const fallbackRef = useRef(fallback);

  const verify = useCallback((list: PlayerAccount[]) => {
    for (const account of list) {
      const key = accountKey(account);
      if (asked.current.has(key)) continue;
      asked.current.add(key);
      setStatus((s) => ({ ...s, [key]: 'checking' }));
      checkAccountExists(account.platform, account.username).then((result) =>
        setStatus((s) => ({ ...s, [key]: result }))
      );
    }
  }, []);

  useEffect(() => {
    let list: PlayerAccount[] = [];
    if (storageKey) {
      try {
        list = parseAccounts(JSON.parse(localStorage.getItem(storageKey) || 'null'));
      } catch {}
    }
    if (list.length === 0 && fallbackRef.current) list = fallbackRef.current();
    const { nextDrafts, chips } = splitAccounts(list);
    setAccounts(chips);
    setDrafts(nextDrafts);
    setCommitted(nextDrafts);
    if (list.length > 0) {
      setPlatform(nextDrafts.chesscom ? 'chesscom' : 'lichess');
      setTile(nextDrafts.chesscom ? 'chesscom' : 'lichess');
    }
    verify(list);
    setLoaded(true);
  }, [storageKey, verify]);

  const replace = useCallback(
    (list: PlayerAccount[]) => {
      const { nextDrafts, chips } = splitAccounts(list);
      setPgnState(null);
      setAccounts(chips);
      setDrafts(nextDrafts);
      setCommitted(nextDrafts);
      if (list.length > 0) {
        const primary = nextDrafts.chesscom ? 'chesscom' : 'lichess';
        setPlatform(primary);
        setTile(primary);
      }
      verify(list);
      setLoaded(true);
    },
    [verify]
  );

  /** Every account the form would load: chips plus valid field names, minus names known not to exist. */
  const all = useMemo(() => {
    let list = accounts;
    for (const p of PLATFORMS) list = addAccount(list, { platform: p, username: drafts[p] });
    return list.filter((a) => status[accountKey(a)] !== 'missing');
  }, [accounts, drafts, status]);

  useEffect(() => {
    if (!loaded || !storageKey) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(all));
    } catch {}
  }, [all, loaded, storageKey]);

  const draftValid = (p: OpponentPlatform) => isValidUsername(drafts[p]);

  /** Marks a platform's field as entered and checks the name. */
  const commit = useCallback(
    (p: OpponentPlatform) => {
      const name = drafts[p].trim();
      setCommitted((c) => ({ ...c, [p]: name }));
      if (isValidUsername(name)) verify([{ platform: p, username: name }]);
    },
    [drafts, verify]
  );

  return {
    accounts,
    drafts,
    committed,
    platform,
    status,
    all,
    statusOf: (a: PlayerAccount): Status | undefined => status[accountKey(a)],
    setDraft: (p: OpponentPlatform, v: string) => setDrafts((d) => ({ ...d, [p]: v })),
    commit,
    tile,
    selectPlatform: (p: OpponentPlatform) => {
      if (p === tile) return;
      commit(platform);
      setPlatform(p);
      setTile(p);
    },
    selectPgn: (kind: PgnKind = 'pgn') => {
      commit(platform);
      setTile(kind);
    },
    /** Games of a PGN file and the player picked in it; null until a file is read. */
    pgn,
    setPgn: (next: PgnSource | null) => setPgnState(next),
    /** "Add another account": the field's name becomes a chip and the field is emptied. */
    addAnother: (p: OpponentPlatform): boolean => {
      if (!draftValid(p) || all.length >= MAX_ACCOUNTS) return false;
      const account = { platform: p, username: drafts[p].trim() };
      verify([account]);
      setAccounts((list) => addAccount(list, account));
      setDrafts((d) => ({ ...d, [p]: '' }));
      setCommitted((c) => ({ ...c, [p]: '' }));
      return true;
    },
    remove: (key: string) => setAccounts((list) => removeAccount(list, key)),
    /** The accounts to load; checks any field name that was not checked yet. */
    resolve: (): PlayerAccount[] => {
      for (const p of PLATFORMS) if (drafts[p].trim() !== committed[p]) commit(p);
      return all;
    },
    reset: () => {
      setPgnState(null);
      setAccounts([]);
      setDrafts({ chesscom: '', lichess: '' });
      setCommitted({ chesscom: '', lichess: '' });
    },
    replace,
    ready: all.length > 0 || Boolean(pgn?.player),
  };
}

export type AccountList = ReturnType<typeof useAccountList>;

/** The small mark in a tile's or field's corner: spinner while checking, tick once found. */
function StatusMark({ status, className = '' }: { status: Status | undefined; className?: string }) {
  const { t } = useI18n();
  if (status === 'checking')
    return <Loader2 className={`h-3.5 w-3.5 animate-spin text-fg-3 ${className}`} aria-label={t('Checking…')} />;
  if (status === 'ok') return <Check className={`h-3.5 w-3.5 text-win ${className}`} aria-label={t('Account found')} />;
  if (status === 'missing')
    return <AlertCircle className={`h-3.5 w-3.5 text-loss ${className}`} aria-label={t('Account not found')} />;
  return null;
}

/** One status for a group of accounts: checking wins, then missing, then all found. */
function groupStatus(list: Array<Status | undefined>): Status | undefined {
  if (list.length === 0) return undefined;
  if (list.includes('checking')) return 'checking';
  if (list.includes('missing')) return 'missing';
  if (list.every((s) => s === 'ok')) return 'ok';
  return undefined;
}

/** Chips for a list of accounts, each with its platform mark; removable when `onRemove` is given. */
export function AccountChips({
  accounts,
  onRemove,
  statusOf,
  disabled,
}: {
  accounts: PlayerAccount[];
  onRemove?: (key: string) => void;
  statusOf?: (a: PlayerAccount) => Status | undefined;
  disabled?: boolean;
}) {
  const { t } = useI18n();
  if (accounts.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label={t('Accounts')}>
      {accounts.map((a) => {
        const status = statusOf?.(a);
        return (
          <li
            key={accountKey(a)}
            className={`inline-flex items-center gap-1.5 rounded-lg border bg-sunken py-1 text-xs ${onRemove ? 'pl-2 pr-1' : 'px-2'} ${
              status === 'missing' ? 'border-loss/50' : 'border-line'
            }`}
          >
            <PlatformLogo platform={a.platform} size={13} />
            <span className={`font-semibold ${status === 'missing' ? 'text-loss line-through' : 'text-fg'}`} translate="no">
              {a.username}
            </span>
            {!onRemove && <span className="text-fg-3">{platformLabel(a.platform)}</span>}
            {status && status !== 'ok' && <StatusMark status={status} />}
            {onRemove && (
              <button
                type="button"
                disabled={disabled}
                onClick={() => onRemove(accountKey(a))}
                className="rounded p-0.5 text-fg-3 transition-colors hover:bg-loss/20 hover:text-loss disabled:opacity-50"
                aria-label={t('Remove {name}', { name: a.username })}
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

const PLACEHOLDERS: Record<OpponentPlatform, string> = { chesscom: 'e.g. hikaru', lichess: 'e.g. DrNykterstein' };

/**
 * Platform tiles (each names its accounts and shows a spinner or tick), the selected platform's
 * added accounts as chips, its username field, and "Add another account".
 */
export default function AccountListInput({
  list,
  disabled,
  allowPgn = false,
}: {
  list: AccountList;
  disabled?: boolean;
  /** Offer a PGN file as a third source next to the two platforms. */
  allowPgn?: boolean;
  name?: string;
}) {
  const { t } = useI18n();
  const inputRef = useRef<HTMLInputElement>(null);
  const p = list.platform;
  const draft = list.drafts[p];
  const draftName = draft.trim();
  const draftAccount = { platform: p, username: draftName };
  const draftStatus = draftName && list.committed[p] === draftName ? list.statusOf(draftAccount) : undefined;
  const chips = list.accounts.filter((a) => a.platform === p);
  const full = list.all.length >= MAX_ACCOUNTS;
  const invalid = list.committed[p] === draftName && draftName !== '' && !isValidUsername(draftName);

  const tileClass = (selected: boolean) =>
    `relative flex ${allowPgn ? 'h-[5.25rem]' : 'aspect-square'} flex-col items-center justify-center gap-1 rounded-xl border px-0.5 sm:px-1.5 text-center transition-colors disabled:opacity-60 sm:aspect-auto sm:h-[calc(5.5rem+clamp(0px,(100vh_-_740px)/6,2.5rem))] ${
      selected ? 'border-ink bg-ink/[0.06]' : 'border-line bg-surface hover:border-line-strong'
    }`;
  const tileName = (name: string, more: number) => (
    <span className="max-w-full truncate text-2xs text-fg-2 sm:text-xs" translate="no">
      {name}
      {more > 0 && <span className="tabular-nums text-fg-3"> +{more}</span>}
    </span>
  );
  const pgnTile = (kind: PgnKind) => {
    const loaded = list.pgn && (list.pgn.kind ?? 'file') === (kind === 'pgn' ? 'file' : kind) ? list.pgn : null;
    const Icon = { pgn: FileUp, broadcast: Radio, otb: Trophy }[kind];
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={() => list.selectPgn(kind)}
        aria-pressed={list.tile === kind}
        className={tileClass(list.tile === kind)}
      >
        {loaded && <Check className="absolute right-2 top-2 h-3.5 w-3.5 text-win" aria-label={t('Games loaded')} />}
        <Icon className="h-[22px] w-[22px] text-fg-2" aria-hidden="true" />
        <span className="max-w-full truncate text-xs font-semibold text-fg sm:text-sm">{kind === 'pgn' ? t('PGN file') : kind === 'otb' ? t('Over the board') : t('Broadcast')}</span>
        {loaded ? tileName(loaded.player, 0) : <Plus className="h-4 w-4 text-fg-3" aria-hidden="true" />}
      </button>
    );
  };

  // Error text replaces the field's small label, so a message never adds a line.
  const fieldNote =
    draftStatus === 'missing'
      ? t(p === 'chesscom' ? 'Chess.com player "{name}" was not found.' : 'Lichess user "{name}" was not found.', { name: draftName })
      : invalid
        ? t('Usernames use only letters, digits, - and _.')
        : null;

  return (
    <div className="min-w-0 space-y-3 sm:space-y-5">
      <div className={`grid gap-2 ${allowPgn ? 'grid-cols-3 sm:grid-cols-5' : 'grid-cols-2'}`} role="group" aria-label={t('Source')}>
        {PLATFORMS.map((tile) => {
          const names = [
            ...list.accounts.filter((a) => a.platform === tile),
            ...(list.committed[tile] && isValidUsername(list.committed[tile]) ? [{ platform: tile, username: list.committed[tile] }] : []),
          ];
          const status = groupStatus(names.map((a) => list.statusOf(a)));
          const selected = tile === list.tile;
          return (
            <button
              key={tile}
              type="button"
              disabled={disabled}
              onClick={() => {
                list.selectPlatform(tile);
                requestAnimationFrame(() => inputRef.current?.focus());
              }}
              aria-pressed={selected}
              className={tileClass(selected)}
            >
              <StatusMark status={status} className="absolute right-2 top-2" />
              <PlatformLogo platform={tile} size={22} />
              <span className="max-w-full truncate text-2xs font-semibold text-fg min-[400px]:text-xs sm:text-sm">{platformLabel(tile)}</span>
              {names.length > 0 ? tileName(names[0].username, names.length - 1) : <Plus className="h-4 w-4 text-fg-3" aria-hidden="true" />}
            </button>
          );
        })}
        {allowPgn && pgnTile('pgn')}
        {allowPgn && pgnTile('otb')}
        {allowPgn && pgnTile('broadcast')}
      </div>

      {/* Every source panel is exactly two rows high, so switching tiles never moves what is below. */}
      <div className="h-[6.375rem] sm:h-[calc(6.375rem+clamp(0px,(100vh_-_740px)/12,1.25rem))]">
        {list.tile === 'pgn' || list.tile === 'broadcast' || list.tile === 'otb' ? (
          <PgnSourcePanel key={list.tile} mode={list.tile === 'pgn' ? 'file' : list.tile} value={list.pgn} onChange={list.setPgn} disabled={disabled} />
        ) : (
          <div className="space-y-2">
            <label
              className={`flex h-[4.25rem] sm:h-[calc(4.25rem+clamp(0px,(100vh_-_740px)/12,1.25rem))] items-center gap-3 rounded-xl border bg-sunken px-3 transition-colors ${
                fieldNote ? 'border-loss/60' : draftStatus === 'ok' ? 'border-win/40 focus-within:border-ink' : 'border-line focus-within:border-ink'
              }`}
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line bg-surface">
                <PlatformLogo platform={p} size={18} />
              </span>
              <span className="min-w-0 flex-1">
                <span className={`block truncate text-2xs font-semibold ${fieldNote ? 'text-loss' : 'text-fg-2'}`} role={fieldNote ? 'alert' : undefined}>
                  {fieldNote ?? t(p === 'chesscom' ? 'Chess.com username' : 'Lichess username')}
                </span>
                <input
                  ref={inputRef}
                  value={draft}
                  onChange={(e) => list.setDraft(p, e.target.value)}
                  onBlur={() => list.commit(p)}
                  onKeyDown={(e) => {
                    // The first Enter checks the name; Enter on a checked name submits the form.
                    if (e.key === 'Enter' && draftName !== list.committed[p]) {
                      e.preventDefault();
                      list.commit(p);
                    }
                  }}
                  placeholder={full && !draft ? t('Up to {n} accounts', { n: MAX_ACCOUNTS }) : t(PLACEHOLDERS[p])}
                  disabled={disabled || (full && !draft)}
                  autoComplete="off"
                  spellCheck={false}
                  // The field's card shows focus (its border); the global focus ring would draw a second box.
                  style={{ outline: 'none' }}
                  className="w-full bg-transparent text-base font-semibold text-fg outline-none placeholder:font-normal placeholder:text-fg-3 disabled:opacity-60"
                />
              </span>
              {draftStatus && (
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${
                    draftStatus === 'ok' ? 'border-win/40 bg-win/10' : draftStatus === 'missing' ? 'border-loss/40 bg-loss/10' : 'border-line'
                  }`}
                >
                  <StatusMark status={draftStatus} />
                </span>
              )}
            </label>

            {/* "Add another account" and the accounts already added share one row; it scrolls sideways when long. */}
            <div className="flex h-9 items-center gap-2 overflow-x-auto">
              <button
                type="button"
                onClick={() => {
                  if (list.addAnother(p)) inputRef.current?.focus();
                }}
                disabled={disabled || full || !isValidUsername(draft)}
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-1 py-1 text-sm font-semibold text-fg transition-colors hover:text-ink disabled:text-fg-3 disabled:hover:text-fg-3"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                {t('Add another account')}
              </button>
              {chips.length > 0 && (
                <div className="shrink-0 [&_ul]:flex-nowrap">
                  <AccountChips accounts={chips} onRemove={list.remove} statusOf={list.statusOf} disabled={disabled} />
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
