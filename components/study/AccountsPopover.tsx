'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, FileText, Loader2, Plus, RefreshCw, Trash2, Users } from 'lucide-react';
import { useI18n } from '@/components/i18n/I18nProvider';
import { PlatformLogo } from '@/components/icons/PlatformIcons';
import { checkAccountExists } from '@/lib/api/accountExists';
import type { OpponentPlatform } from '@/lib/chess/opponentScout';
import {
  MAX_ACCOUNTS,
  accountKey,
  addAccount,
  isValidUsername,
  platformLabel,
  removeAccount,
  type PlayerAccount,
} from '@/lib/chess/playerAccounts';

interface AccountsPopoverProps {
  /** The accounts the shown result was built from. */
  accounts: PlayerAccount[];
  /** Player name of the PGN file in the result, if one was used. */
  pgnPlayer?: string | null;
  disabled?: boolean;
  /** Narrow places (a side panel): icon-only trigger, popover opens to the left edge of the trigger. */
  compact?: boolean;
  /** Reloads the result with the edited list; `keepPgn` is false when the user removed the file. */
  onApply: (accounts: PlayerAccount[], keepPgn: boolean) => void;
}

/**
 * Edits the accounts behind a result that is already on screen: remove some, add more, then
 * analyse again once. Nobody has to leave the report and type every account in again.
 */
export default function AccountsPopover({ accounts, pgnPlayer = null, disabled, compact, onApply }: AccountsPopoverProps) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<PlayerAccount[]>(accounts);
  const [keepPgn, setKeepPgn] = useState(true);
  const [platform, setPlatform] = useState<OpponentPlatform>('chesscom');
  const [name, setName] = useState('');
  const [checking, setChecking] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const reset = () => {
    setDraft(accounts);
    setKeepPgn(true);
    setName('');
    setProblem(null);
  };

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const toggle = () => {
    if (!open) reset();
    setOpen((v) => !v);
  };

  const full = draft.length >= MAX_ACCOUNTS;

  const add = async () => {
    const username = name.trim();
    if (!username || checking) return;
    if (!isValidUsername(username)) {
      setProblem(t('Usernames use only letters, digits, - and _.'));
      return;
    }
    const account = { platform, username };
    if (draft.some((a) => accountKey(a) === accountKey(account))) {
      setProblem(t('{name} is already in the list.', { name: username }));
      return;
    }
    if (full) return;
    setChecking(true);
    setProblem(null);
    const result = await checkAccountExists(platform, username);
    setChecking(false);
    if (result === 'missing') {
      setProblem(t('No {platform} account is named {name}.', { platform: platformLabel(platform), name: username }));
      return;
    }
    setDraft((list) => addAccount(list, account));
    setName('');
    inputRef.current?.focus();
  };

  const sameKeys = (a: PlayerAccount[], b: PlayerAccount[]) =>
    a.length === b.length && a.every((x, i) => accountKey(x) === accountKey(b[i]));
  // A name typed but not yet added with + still counts when the user presses "Analyse again".
  const pending = name.trim() && isValidUsername(name) ? addAccount(draft, { platform, username: name }) : draft;
  const changed = !sameKeys(pending, accounts) || (Boolean(pgnPlayer) && !keepPgn);
  const sources = pending.length + (pgnPlayer && keepPgn ? 1 : 0);
  const platforms = [...new Set(accounts.map((a) => a.platform))];

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={toggle}
        disabled={disabled}
        aria-expanded={open}
        aria-haspopup="dialog"
        title={t('Edit accounts')}
        className={`inline-flex items-center justify-center gap-1.5 rounded-lg border border-line text-xs font-semibold text-fg transition-colors hover:bg-sunken disabled:opacity-60 ${
          compact ? 'h-7 px-2' : 'w-full px-3 py-2 lg:w-auto'
        } ${open ? 'bg-sunken' : ''}`}
      >
        {platforms.length > 0 ? (
          <span className="inline-flex items-center gap-0.5">
            {platforms.map((p) => (
              <PlatformLogo key={p} platform={p} size={13} />
            ))}
            {pgnPlayer && <FileText className="h-3.5 w-3.5 text-fg-2" aria-hidden="true" />}
          </span>
        ) : (
          <Users className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        {!compact && t('Accounts')}
        <span className="rounded bg-fg/10 px-1 text-2xs tabular-nums">{accounts.length + (pgnPlayer ? 1 : 0)}</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={t('Edit accounts')}
          className={`absolute top-full z-50 mt-2 w-96 max-w-[calc(100vw-2rem)] rounded-2xl border border-fg/10 bg-surface p-4 text-fg shadow-2xl ${
            compact ? 'right-0 max-w-[calc(100vw-1rem)] w-80' : 'right-0'
          }`}
        >
          <div className="mb-2.5 flex items-baseline justify-between gap-2">
            <span className="text-2xs font-bold text-fg-2">{t('Accounts in this analysis').toUpperCase()}</span>
            <span className="text-2xs tabular-nums text-fg-3">
              {draft.length}/{MAX_ACCOUNTS}
            </span>
          </div>

          <ul className="mb-3 max-h-64 space-y-1 overflow-y-auto">
            {draft.map((a) => (
              <li key={accountKey(a)} className="group flex items-center gap-2.5 rounded-xl p-2 px-3 hover:bg-fg/5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-line bg-sunken">
                  <PlatformLogo platform={a.platform} size={14} />
                </span>
                <p className="min-w-0 flex-1 truncate text-xs font-bold text-fg">
                  <span translate="no">{a.username}</span>{' '}
                  <span className="text-2xs font-normal text-fg-2">{platformLabel(a.platform)}</span>
                </p>
                <button
                  type="button"
                  onClick={() => setDraft((list) => removeAccount(list, accountKey(a)))}
                  className="shrink-0 p-1 text-fg-3 transition-colors hover:text-loss"
                  aria-label={t('Remove {name}', { name: a.username })}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </li>
            ))}
            {pgnPlayer && keepPgn && (
              <li className="flex items-center gap-2.5 rounded-xl p-2 px-3 hover:bg-fg/5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-line bg-sunken">
                  <FileText className="h-3.5 w-3.5 text-fg-2" aria-hidden="true" />
                </span>
                <p className="min-w-0 flex-1 truncate text-xs font-bold text-fg">
                  <span translate="no">{pgnPlayer}</span> <span className="text-2xs font-normal text-fg-2">PGN</span>
                </p>
                <button
                  type="button"
                  onClick={() => setKeepPgn(false)}
                  className="shrink-0 p-1 text-fg-3 transition-colors hover:text-loss"
                  aria-label={t('Remove {name}', { name: pgnPlayer })}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </li>
            )}
            {sources === 0 && <li className="px-3 py-2 text-xs text-fg-3">{t('Add at least one account.')}</li>}
          </ul>

          <form
            className="border-t border-fg/[0.08] pt-3"
            onSubmit={(e) => {
              e.preventDefault();
              add();
            }}
          >
            <div className="flex min-w-0 items-center gap-1.5">
              <div className="flex shrink-0 rounded-xl bg-canvas p-0.5" role="group" aria-label={t('Platform')}>
                {(['chesscom', 'lichess'] as const).map((pl) => (
                  <button
                    key={pl}
                    type="button"
                    onClick={() => {
                      setPlatform(pl);
                      setProblem(null);
                    }}
                    aria-pressed={platform === pl}
                    title={platformLabel(pl)}
                    className={`flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${
                      platform === pl ? 'bg-surface ring-1 ring-line' : 'opacity-60 hover:opacity-100'
                    }`}
                  >
                    <PlatformLogo platform={pl} size={14} />
                  </button>
                ))}
              </div>
              <input
                ref={inputRef}
                type="text"
                value={name}
                disabled={full}
                onChange={(e) => {
                  setName(e.target.value);
                  setProblem(null);
                }}
                placeholder={full ? t('Up to {n} accounts', { n: MAX_ACCOUNTS }) : platform === 'lichess' ? t('Lichess username') : t('Chess.com username')}
                aria-label={platform === 'lichess' ? t('Lichess username') : t('Chess.com username')}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                style={{ outline: 'none' }}
                className="w-full min-w-0 flex-1 rounded-xl border border-fg/10 bg-canvas px-2.5 py-1.5 text-xs text-fg placeholder-fg-3 focus:border-ink/70 disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={!name.trim() || checking || full}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-ink text-on-ink transition-colors disabled:opacity-50"
                aria-label={t('Add account')}
                title={t('Add account')}
              >
                {checking ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
              </button>
            </div>
            {problem && (
              <p role="alert" className="mt-2 flex items-start gap-1.5 text-2xs text-loss">
                <AlertCircle className="mt-px h-3 w-3 shrink-0" aria-hidden="true" />
                {problem}
              </p>
            )}
          </form>

          <div className="mt-3 flex items-center justify-end gap-2 border-t border-fg/[0.08] pt-3">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg px-3 py-1.5 text-xs font-semibold text-fg-2 transition-colors hover:bg-sunken hover:text-fg"
            >
              {t('Cancel')}
            </button>
            <button
              type="button"
              disabled={!changed || sources === 0 || checking}
              onClick={() => {
                setOpen(false);
                onApply(pending, keepPgn);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-ink px-3 py-1.5 text-xs font-semibold text-on-ink transition-colors hover:bg-ink-strong disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              {t('Analyse again')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
