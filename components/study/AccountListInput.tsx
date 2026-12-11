'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import { useI18n } from '@/components/i18n/I18nProvider';
import { PlatformLogo } from '@/components/icons/PlatformIcons';
import type { OpponentPlatform } from '@/lib/chess/opponentScout';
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

/**
 * State for a list of accounts plus the one being typed. `resolve()` is what a submit uses:
 * the list with the typed name added, so typing one name and pressing Enter still works.
 */
export function useAccountList(storageKey: string | null, fallback?: () => PlayerAccount[]) {
  const [accounts, setAccounts] = useState<PlayerAccount[]>([]);
  const [platform, setPlatform] = useState<OpponentPlatform>('chesscom');
  const [draft, setDraft] = useState('');
  const [invalid, setInvalid] = useState(false);
  const loaded = useRef(false);
  const fallbackRef = useRef(fallback);

  useEffect(() => {
    let list: PlayerAccount[] = [];
    if (storageKey) {
      try {
        list = parseAccounts(JSON.parse(localStorage.getItem(storageKey) || 'null'));
      } catch {}
    }
    if (list.length === 0 && fallbackRef.current) list = fallbackRef.current();
    setAccounts(list);
    if (list.length > 0) setPlatform(list[list.length - 1].platform);
    loaded.current = true;
  }, [storageKey]);

  useEffect(() => {
    if (!loaded.current || !storageKey) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(accounts));
    } catch {}
  }, [accounts, storageKey]);

  const withDraft = useCallback(
    (list: PlayerAccount[]) => (draft.trim() ? addAccount(list, { platform, username: draft }) : list),
    [draft, platform]
  );

  /** Moves the typed name into the list. Returns false (and flags it) when it is not a valid name. */
  const addDraft = useCallback((): boolean => {
    if (!draft.trim()) return false;
    if (!isValidUsername(draft)) {
      setInvalid(true);
      return false;
    }
    setAccounts((list) => addAccount(list, { platform, username: draft }));
    setDraft('');
    setInvalid(false);
    return true;
  }, [draft, platform]);

  /** The accounts to load: the list plus the typed name, which is moved into the list. */
  const resolve = useCallback((): PlayerAccount[] => {
    if (draft.trim() && !isValidUsername(draft)) {
      setInvalid(true);
      return [];
    }
    const next = withDraft(accounts);
    if (next !== accounts) setAccounts(next);
    setDraft('');
    setInvalid(false);
    return next;
  }, [accounts, draft, withDraft]);

  return {
    accounts,
    setAccounts,
    platform,
    setPlatform,
    draft,
    setDraft: (v: string) => {
      setDraft(v);
      setInvalid(false);
    },
    invalid,
    addDraft,
    remove: (key: string) => setAccounts((list) => removeAccount(list, key)),
    resolve,
    /** Whether a submit would have at least one account. */
    ready: accounts.length > 0 || isValidUsername(draft),
  };
}

export type AccountList = ReturnType<typeof useAccountList>;

export function PlatformToggle({
  value,
  onChange,
  disabled,
}: {
  value: OpponentPlatform;
  onChange: (p: OpponentPlatform) => void;
  disabled?: boolean;
}) {
  const { t } = useI18n();
  return (
    <div className="grid shrink-0 grid-cols-2 rounded-lg bg-sunken p-0.5" role="group" aria-label={t('Platform')}>
      {(['chesscom', 'lichess'] as const).map((p) => (
        <button
          key={p}
          type="button"
          disabled={disabled}
          onClick={() => onChange(p)}
          aria-pressed={value === p}
          className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
            value === p ? 'bg-surface text-fg ring-1 ring-line' : 'text-fg-2 hover:text-fg'
          }`}
        >
          <PlatformLogo platform={p} size={13} />
          <span>{platformLabel(p)}</span>
        </button>
      ))}
    </div>
  );
}

/** Chips for a list of accounts, each with its platform mark; removable when `onRemove` is given. */
export function AccountChips({
  accounts,
  onRemove,
  disabled,
}: {
  accounts: PlayerAccount[];
  onRemove?: (key: string) => void;
  disabled?: boolean;
}) {
  const { t } = useI18n();
  if (accounts.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label={t('Accounts')}>
      {accounts.map((a) => (
        <li
          key={accountKey(a)}
          className={`inline-flex items-center gap-1.5 rounded-lg border border-line bg-sunken py-1 text-xs ${onRemove ? 'pl-2 pr-1' : 'px-2'}`}
        >
          <PlatformLogo platform={a.platform} size={13} />
          <span className="font-semibold text-fg" translate="no">{a.username}</span>
          <span className="text-fg-3">{platformLabel(a.platform)}</span>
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
      ))}
    </ul>
  );
}

/**
 * Platform toggle, username field with an add button, and the chips of the accounts added so far.
 * Enter submits the surrounding form (see `useAccountList().resolve`); the add button only adds.
 */
export default function AccountListInput({
  list,
  disabled,
  name = 'account',
}: {
  list: AccountList;
  disabled?: boolean;
  name?: string;
}) {
  const { t } = useI18n();
  const full = list.accounts.length >= MAX_ACCOUNTS;
  const placeholder =
    list.accounts.length > 0
      ? t('Add another account…')
      : t('{site} username…', { site: platformLabel(list.platform) });

  return (
    <div className="min-w-0 flex-1 space-y-2">
      <div className="flex flex-col gap-2 sm:flex-row">
        <PlatformToggle value={list.platform} onChange={list.setPlatform} disabled={disabled} />
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-3" aria-hidden="true" />
          <input
            value={list.draft}
            onChange={(e) => list.setDraft(e.target.value)}
            placeholder={full ? t('Up to {n} accounts', { n: MAX_ACCOUNTS }) : placeholder}
            aria-label={t('Username')}
            aria-invalid={list.invalid || undefined}
            name={name}
            autoComplete="off"
            spellCheck={false}
            disabled={disabled || full}
            className={`w-full rounded-lg border bg-surface py-2 pl-9 pr-24 text-sm text-fg placeholder:text-fg-3 focus:border-ink disabled:opacity-60 ${
              list.invalid ? 'border-loss' : 'border-line-strong'
            }`}
          />
          <button
            type="button"
            onClick={list.addDraft}
            disabled={disabled || full || !list.draft.trim()}
            title={t('Add this account to the list; its games are analysed together with the others.')}
            className="absolute right-1 top-1/2 inline-flex -translate-y-1/2 items-center gap-1 whitespace-nowrap rounded-md px-2 py-1 text-xs font-semibold text-fg-2 transition-colors hover:bg-sunken hover:text-fg disabled:opacity-40 disabled:hover:bg-transparent"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            {t('Add')}
          </button>
        </div>
      </div>
      {list.invalid && (
        <p className="text-xs text-loss" role="alert">
          {t('Usernames use only letters, digits, - and _.')}
        </p>
      )}
      <AccountChips accounts={list.accounts} onRemove={list.remove} disabled={disabled} />
    </div>
  );
}
