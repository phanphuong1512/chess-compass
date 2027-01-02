'use client';

import React from 'react';
import { useI18n } from '@/components/i18n/I18nProvider';
import { PlatformLogo } from '@/components/icons/PlatformIcons';
import { checkAccountExists } from '@/lib/api/accountExists';
import { addConnectedAccounts } from '@/lib/chess/connectedAccounts';
import { isValidUsername } from '@/lib/chess/playerAccounts';

type Platform = 'lichess' | 'chesscom';

/**
 * Shown where a page needs the user's games but no account is linked yet (e.g. onboarding was
 * skipped). The account is saved in Settings → Connections, so every page that reads it updates.
 */
export default function ConnectAccountsPrompt({ description }: { description: string }) {
  const { t } = useI18n();
  const [platform, setPlatform] = React.useState<Platform>('lichess');
  const [username, setUsername] = React.useState('');
  const [checking, setChecking] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = username.trim();
    if (!name) return;
    if (!isValidUsername(name)) {
      setError(t('Usernames use letters, digits, _ and -.'));
      return;
    }
    setError(null);
    setChecking(true);
    const found = await checkAccountExists(platform, name);
    setChecking(false);
    if (found === 'missing') {
      setError(t('No {platform} account named {name}.', { platform: platform === 'lichess' ? 'Lichess' : 'Chess.com', name }));
      return;
    }
    addConnectedAccounts([{ platform, username: name }]);
    setUsername('');
  };

  return (
    <section className="rounded-2xl border border-line bg-surface p-5">
      <h3 className="text-base font-bold text-fg">{t('Connect your chess account')}</h3>
      <p className="mt-1 text-xs text-fg-2">{description}</p>
      <form onSubmit={submit} className="mt-4 space-y-3">
        <div role="radiogroup" aria-label={t('Platform')} className="grid grid-cols-2 gap-2 sm:max-w-sm">
          {(['lichess', 'chesscom'] as const).map((p) => (
            <button
              key={p}
              type="button"
              role="radio"
              aria-checked={platform === p}
              onClick={() => {
                setPlatform(p);
                setError(null);
              }}
              className={`flex items-center justify-center gap-2 rounded-xl border py-2 text-sm font-semibold transition-colors ${
                platform === p ? 'border-ink bg-ink/10 text-fg' : 'border-line text-fg-2 hover:border-line-strong hover:text-fg'
              }`}
            >
              <PlatformLogo platform={p} size={16} />
              {p === 'lichess' ? 'Lichess' : 'Chess.com'}
            </button>
          ))}
        </div>
        <div className="flex gap-2 sm:max-w-sm">
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder={t('Account name')}
            aria-label={t('Account name')}
            autoComplete="off"
            className="min-w-0 flex-1 rounded-xl border border-line bg-sunken px-3 py-2 text-sm text-fg placeholder:text-fg-3 focus:border-ink focus:outline-none"
          />
          <button
            type="submit"
            data-cta="connect-account"
            disabled={checking || !username.trim()}
            className="rounded-xl bg-ink px-4 py-2 text-sm font-bold text-on-ink disabled:opacity-50"
          >
            {checking ? t('Checking…') : t('Connect')}
          </button>
        </div>
        {error && <p role="alert" className="text-xs text-loss">{error}</p>}
        <p className="text-2xs text-fg-3">{t('Saved in Settings → Connections. You can change it there any time.')}</p>
      </form>
    </section>
  );
}
