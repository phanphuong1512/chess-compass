'use client';

import PageHeader from '@/components/study/PageHeader';
import React from 'react';
import Link from '@/components/ui/IntentLink';
import { ArrowRight, Check, Crown, Loader2, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useI18n } from '@/components/i18n/I18nProvider';
import { useAuth } from '@/lib/auth/useAuth';
import { tk, LOCALES, LOCALE_NAMES, formatNumber } from '@/lib/i18n';
import { BOARD_THEMES, DEFAULT_MOTION, MOTION_STYLES, PIECE_SETS, motionStyleById, pieceUrl } from '@/lib/board/prefs';
import { MAX_ACCOUNTS } from '@/lib/chess/playerAccounts';
import {
  readConnectedAccounts,
  writeConnectedAccounts,
  type ConnectedAccount,
} from '@/lib/chess/connectedAccounts';
import { limitsFor, PREMIUM_HIGHLIGHTS } from '@/lib/billing/plans';
import { notifyPremiumRequired } from '@/lib/billing/premiumEvents';
import { checkAccountExists } from '@/lib/api/accountExists';
import { clearLocalStudyCache } from '@/lib/db/client';
import { PlatformLogo } from '@/components/icons/PlatformIcons';
import ChessBoard from './ChessBoard';
import InviteCard from './InviteCard';
import { ThemeSwitchRow } from './SettingsMenu';
import { useBoardPrefs } from './useBoardPrefs';
import { useMyProgress } from './useMyProgress';
import { useLearnedLines } from './useLearnedLines';
import PlayerAvatar, { ANIMAL_ICON } from './PlayerAvatar';
import { ANIMAL_AVATARS, type AvatarChoice, type PublicAvatar } from '@/lib/progress/identity';

type Tab = 'profile' | 'appearance' | 'connections' | 'billing';
const TABS: Array<{ id: Tab; label: string }> = [
  { id: 'profile', label: tk('Account') },
  { id: 'appearance', label: tk('Appearance') },
  { id: 'connections', label: tk('Connections') },
  { id: 'billing', label: tk('Billing') },
];

const CARD = 'rounded-2xl border border-line bg-surface p-5 sm:p-6';
const INPUT =
  'w-full rounded-xl border border-line-strong bg-sunken px-3.5 py-2.5 text-sm text-fg placeholder:text-fg-3 focus:border-ink disabled:cursor-not-allowed disabled:text-fg-3';
const PRIMARY =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm font-bold text-on-ink transition-colors hover:bg-ink-strong disabled:cursor-not-allowed disabled:opacity-50';
const SECONDARY =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-line-strong px-4 py-2.5 text-sm font-semibold text-fg transition-colors hover:bg-fg/5';

const PREVIEW_FEN = 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3';

function Section({ title, description, children, danger = false }: { title: string; description?: string; children: React.ReactNode; danger?: boolean }) {
  return (
    <section className={`${CARD} ${danger ? 'border-loss/60' : ''}`}>
      <h2 className={`text-base font-bold ${danger ? 'text-loss' : 'text-fg'}`}>{title}</h2>
      {description && <p className="mt-1 text-xs text-fg-2">{description}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (next: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-block h-[24px] w-[44px] shrink-0 rounded-full border transition-colors duration-[260ms] ${
        checked ? 'border-ink/60 bg-ink/30' : 'border-line-strong bg-sunken'
      }`}
    >
      <span
        style={{ transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)' }}
        className={`absolute left-0 top-[2px] h-[18px] w-[18px] rounded-full transition-[transform,background-color] duration-[260ms] ${checked ? 'translate-x-[22px] bg-ink' : 'translate-x-[2px] bg-fg-3'}`}
      />
    </button>
  );
}

/* ── Profile ─────────────────────────────────────────────────────────────── */

function ProfileTab() {
  const { t } = useI18n();
  const { user } = useAuth();
  const me = useMyProgress(user?.id ?? null);
  const [name, setName] = React.useState('');
  const [saved, setSaved] = React.useState('');
  const [status, setStatus] = React.useState<'idle' | 'saving' | 'saved'>('idle');
  const [error, setError] = React.useState<string | null>(null);
  const [avatarChoice, setAvatarChoice] = React.useState<AvatarChoice>('google');
  const [avatarBusy, setAvatarBusy] = React.useState(false);

  React.useEffect(() => {
    if (me) {
      setName(me.customName ?? '');
      setSaved(me.customName ?? '');
      setAvatarChoice(me.avatarChoice);
    }
  }, [me]);

  if (!user) return null;
  const googleName = me?.googleName ?? user.name ?? '';

  const put = async (body: { name?: string; avatar?: AvatarChoice }) => {
    const res = await fetch('/api/leaderboard', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const json = (await res.json().catch(() => null)) as { data?: { customName?: string | null }; error?: string } | null;
    if (!res.ok || !json?.data) throw new Error(json?.error || t('Could not save. Try again.'));
    // The leaderboard and the account card refresh on this event.
    window.dispatchEvent(new Event('cc:leaderboard-name'));
    return json.data;
  };

  const saveName = async (value: string) => {
    setStatus('saving');
    setError(null);
    try {
      const data = await put({ name: value });
      const next = data.customName ?? '';
      setName(next);
      setSaved(next);
      setStatus('saved');
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Could not save. Try again.'));
      setStatus('idle');
    }
  };

  const pickAvatar = async (choice: AvatarChoice) => {
    const before = avatarChoice;
    setAvatarChoice(choice);
    setAvatarBusy(true);
    try {
      await put({ avatar: choice });
    } catch {
      setAvatarChoice(before);
    } finally {
      setAvatarBusy(false);
    }
  };

  const options: Array<{ id: AvatarChoice; label: string; avatar: PublicAvatar }> = [
    { id: 'google', label: t('Google picture'), avatar: user.picture ? { kind: 'google', url: user.picture } : { kind: 'initial' } },
    ...ANIMAL_AVATARS.map((id) => ({ id, label: t(ANIMAL_ICON[id].label), avatar: { kind: 'animal', id } as PublicAvatar })),
  ];

  return (
    <div className="space-y-5">
      <Section title={t('Public profile')}>
        <p className="-mt-1 mb-4 text-xs text-fg-3">{t('Your name and avatar are shown to other players on the leaderboard.')}</p>
        <div className="space-y-6">
          <fieldset>
            <legend className="text-xs font-semibold text-fg-2">{t('Avatar')}</legend>
            <div role="radiogroup" aria-label={t('Avatar')} className="mt-2 flex flex-wrap gap-2.5">
              {options.map((o) => {
                const on = avatarChoice === o.id;
                return (
                  <button
                    key={o.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    aria-label={o.label}
                    title={o.label}
                    disabled={avatarBusy}
                    onClick={() => !on && pickAvatar(o.id)}
                    className={`rounded-full p-1 transition-colors disabled:cursor-wait ${on ? 'bg-ink/15 ring-2 ring-ink' : 'ring-1 ring-line hover:ring-line-strong'}`}
                  >
                    <PlayerAvatar avatar={o.avatar} name={googleName || user.email} size={48} />
                  </button>
                );
              })}
            </div>
          </fieldset>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveName(name);
            }}
            className="space-y-4"
          >
            <div>
              <p className="text-xs font-semibold text-fg-2">Email</p>
              <p className="mt-1 truncate text-sm text-fg" translate="no">{user.email}</p>
            </div>
            <label className="block">
              <span className="text-xs font-semibold text-fg-2">{t('Public name')}</span>
              <span className="mt-1.5 flex gap-2">
                <input
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setStatus('idle');
                    setError(null);
                  }}
                  placeholder={googleName}
                  maxLength={30}
                  autoComplete="off"
                  spellCheck={false}
                  className={`${INPUT} min-w-0 flex-1`}
                  aria-invalid={Boolean(error)}
                />
                <button type="submit" disabled={status === 'saving' || !name.trim() || name.trim() === saved} className={`${PRIMARY} shrink-0`}>
                  {status === 'saving' ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : status === 'saved' ? (
                    <Check className="h-4 w-4" aria-hidden="true" />
                  ) : null}
                  {status === 'saved' ? t('Saved') : t('Save')}
                </button>
              </span>
              <span className={`mt-1.5 block text-xs ${error ? 'text-loss' : 'text-fg-3'}`} role={error ? 'alert' : status === 'saved' ? 'status' : undefined}>
                {error ?? (saved ? t('2 to 30 letters, digits or spaces.') : t('Your Google name is shown. Type another name to change it.'))}
              </span>
            </label>
            {saved && (
              <button type="button" onClick={() => saveName('')} disabled={status === 'saving'} className="text-xs font-semibold text-ink hover:text-ink-strong">
                {t('Use my Google name ({name})', { name: googleName })}
              </button>
            )}
          </form>
        </div>
      </Section>

      <EmailReminders />

      <DangerZone email={user.email} />
    </div>
  );
}

/** On unless the user turned it off here or through the link in an email. */
function EmailReminders() {
  const { t } = useI18n();
  const [on, setOn] = React.useState<boolean | null>(null);
  const [failed, setFailed] = React.useState(false);

  React.useEffect(() => {
    let live = true;
    fetch('/api/account/email-reminders', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => live && j?.data && setOn(j.data.on))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  const save = async (next: boolean) => {
    setOn(next);
    setFailed(false);
    const res = await fetch('/api/account/email-reminders', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ on: next }),
    }).catch(() => null);
    if (!res?.ok) {
      setOn(!next);
      setFailed(true);
    }
  };

  if (on === null) return null;
  return (
    <Section title={t('Reminder emails')}>
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-fg-2">{t('When moves are due for review and you have been away, at most once a week. Also when a payment was not finished.')}</p>
        <Switch checked={on} onChange={save} label={t('Reminder emails')} />
      </div>
      {failed && <p role="alert" className="mt-2 text-xs text-loss">{t('Could not save. Try again.')}</p>}
    </Section>
  );
}

function DangerZone({ email }: { email: string }) {
  const { t } = useI18n();
  const [open, setOpen] = React.useState(false);
  const [typed, setTyped] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const matches = typed.trim().toLowerCase() === email.trim().toLowerCase();

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !busy && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, busy]);

  const remove = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/account', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ confirm: typed }) });
      if (!res.ok) throw new Error();
      try {
        await clearLocalStudyCache();
        for (const key of Object.keys(localStorage)) if (key.startsWith('cc_') || key.startsWith('gma_')) localStorage.removeItem(key);
      } catch {}
      window.location.href = '/';
    } catch {
      setError(t('Could not delete the account. Try again.'));
      setBusy(false);
    }
  };

  return (
    <Section title={t('Delete account')} danger>
      <p className="text-sm text-fg-2">{t('Permanently deletes your account and all your data: repertoires, drill history, games and feedback.')}</p>
      <button type="button" onClick={() => setOpen(true)} className="mt-4 rounded-xl bg-loss px-4 py-2.5 text-sm font-bold text-white transition-opacity hover:opacity-90">
        {t('Delete permanently')}
      </button>

      {open && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-scrim p-4" onMouseDown={(e) => e.target === e.currentTarget && !busy && setOpen(false)}>
          <div role="alertdialog" aria-modal="true" aria-labelledby="delete-title" className="w-full max-w-md rounded-2xl border border-line bg-surface p-6">
            <h3 id="delete-title" className="text-lg font-bold text-fg">
              {t('Delete your account?')}
            </h3>
            <p className="mt-2 text-sm text-fg-2">{t('This cannot be undone. Type your email to confirm.')}</p>
            <input
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder={email}
              autoFocus
              autoComplete="off"
              spellCheck={false}
              className={`${INPUT} mt-4`}
            />
            {error && (
              <p className="mt-2 text-xs text-loss" role="alert">
                {error}
              </p>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" disabled={busy} onClick={() => setOpen(false)} className={SECONDARY}>
                {t('Cancel')}
              </button>
              <button
                type="button"
                disabled={!matches || busy}
                onClick={remove}
                className="inline-flex items-center gap-2 rounded-xl bg-loss px-4 py-2.5 text-sm font-bold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                {t('Delete permanently')}
              </button>
            </div>
          </div>
        </div>
      )}
    </Section>
  );
}

/* ── Appearance ──────────────────────────────────────────────────────────── */

function LanguagePicker() {
  const { t, locale, setLocale } = useI18n();
  return (
    <div role="radiogroup" aria-label={t('Language')} className="grid grid-cols-2 gap-2">
      {LOCALES.map((l) => {
        const on = l === locale;
        return (
          <button
            key={l}
            type="button"
            role="radio"
            aria-checked={on}
            lang={l}
            onClick={() => setLocale(l)}
            className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-sm transition-colors ${
              on ? 'border-ink/60 bg-ink/10 text-fg' : 'border-line text-fg-2 hover:bg-fg/5 hover:text-fg'
            }`}
          >
            <span className="flex-1 whitespace-nowrap">{LOCALE_NAMES[l]}</span>
            {on && <Check size={14} className="shrink-0 text-ink" aria-hidden="true" />}
          </button>
        );
      })}
    </div>
  );
}


function AppearanceTab() {
  const { t } = useI18n();
  const [prefs, setPrefs] = useBoardPrefs();
  return (
    <div className="space-y-5">
      <div className="grid gap-5 md:grid-cols-2">
        <Section title={t('Color theme')}>
          <div className="-mx-2.5">
            <ThemeSwitchRow />
          </div>
        </Section>
        <Section title={t('Language')}>
          <LanguagePicker />
        </Section>
      </div>

      <Section title={t('Board appearance')} description={t('Saved on this device only.')}>
        <div className="flex flex-col gap-6 md:flex-row">
          <div className="w-full max-w-[15rem] shrink-0 self-center md:self-start">
            <ChessBoard fen={PREVIEW_FEN} interactive={false} resizable={false} sound={false} maxSize={240} showCoordinates />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-semibold text-fg">{t('Board theme')}</h3>
            <div role="radiogroup" aria-label={t('Board theme')} className="mt-3 grid grid-cols-4 gap-x-2 gap-y-3 sm:grid-cols-5">
              {BOARD_THEMES.map((theme) => {
                const active = prefs.themeId === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setPrefs({ themeId: theme.id })}
                    className="group flex flex-col items-center gap-1.5"
                  >
                    <span
                      aria-hidden="true"
                      className={`grid h-12 w-12 grid-cols-2 overflow-hidden rounded-lg border-2 transition-colors ${
                        active ? 'border-ink' : 'border-transparent group-hover:border-line-strong'
                      }`}
                    >
                      <span style={{ background: theme.light }} />
                      <span style={{ background: theme.dark }} />
                      <span style={{ background: theme.dark }} />
                      <span style={{ background: theme.light }} />
                    </span>
                    <span className={`text-2xs ${active ? 'font-semibold text-fg' : 'text-fg-2'}`}>{t(theme.label)}</span>
                  </button>
                );
              })}
            </div>
            <h3 className="mt-6 border-t border-line pt-4 text-sm font-semibold text-fg">{t('Piece set')}</h3>
            <div role="radiogroup" aria-label={t('Piece set')} className="mt-3 grid grid-cols-4 gap-x-2 gap-y-3 sm:grid-cols-5 lg:grid-cols-7">
              {PIECE_SETS.map((set) => {
                const active = prefs.pieceSet === set.id;
                const knight = pieceUrl(set.id, 'w', 'N');
                return (
                  <button
                    key={set.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setPrefs({ pieceSet: set.id })}
                    className="group flex flex-col items-center gap-1.5"
                  >
                    <span
                      aria-hidden="true"
                      className={`flex h-12 w-12 items-center justify-center rounded-lg border-2 bg-[var(--board-light)] transition-colors ${
                        active ? 'border-ink' : 'border-transparent group-hover:border-line-strong'
                      }`}
                    >
                      {knight ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={knight} alt="" loading="lazy" className="h-10 w-10" />
                      ) : (
                        <span className="cg-wrap relative h-10 w-10">
                          {React.createElement('piece', { className: 'knight white', style: { width: '100%', height: '100%', transform: 'none', backgroundSize: 'contain' } })}
                        </span>
                      )}
                    </span>
                    <span className={`text-2xs ${active ? 'font-semibold text-fg' : 'text-fg-2'}`}>{set.name}</span>
                  </button>
                );
              })}
            </div>
            <div className="mt-6 border-t border-line pt-4">
              <label htmlFor="piece-motion" className="text-sm font-semibold text-fg">{t('Piece animation')}</label>
              <p className="text-xs text-fg-2">{t('How fast pieces glide and the pause before the reply. Lift, Bounce, Impact and Swoop add a landing touch to your moves and the replies.')}</p>
              <select
                id="piece-motion"
                value={prefs.motion}
                onChange={(e) => setPrefs({ motion: e.target.value })}
                className="mt-2 w-full max-w-xs rounded-lg border border-line bg-raised px-3 py-2 text-sm text-fg"
              >
                {MOTION_STYLES.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.id === DEFAULT_MOTION ? t('{label} (default)', { label: t(m.label) }) : t(m.label)}
                  </option>
                ))}
              </select>
              <p className="mt-1.5 text-xs text-fg-3">{t(motionStyleById(prefs.motion).description)}</p>
            </div>
            <div className="mt-6 flex items-center justify-between gap-4 border-t border-line pt-4">
              <div>
                <p className="text-sm font-semibold text-fg">{t('Board coordinates')}</p>
                <p className="text-xs text-fg-2">{t('Files and ranks along the board edges.')}</p>
              </div>
              <Switch checked={prefs.coordinates} onChange={(coordinates) => setPrefs({ coordinates })} label={t('Board coordinates')} />
            </div>
          </div>
        </div>
      </Section>
    </div>
  );
}

/* ── Connections ─────────────────────────────────────────────────────────── */

type Platform = 'lichess' | 'chesscom';
type StoredAccount = ConnectedAccount;

function ConnectionsTab() {
  const { t, tag } = useI18n();
  const { user } = useAuth();
  const accountLimit = limitsFor(user?.limited !== true).linkedAccounts;
  const [accounts, setAccounts] = React.useState<StoredAccount[]>([]);
  const [platform, setPlatform] = React.useState<Platform>('lichess');
  const [username, setUsername] = React.useState('');
  const [checking, setChecking] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [syncingId, setSyncingId] = React.useState<string | null>(null);
  const dateFmt = React.useMemo(() => new Intl.DateTimeFormat(tag, { day: 'numeric', month: 'numeric', year: 'numeric' }), [tag]);

  React.useEffect(() => setAccounts(readConnectedAccounts()), []);

  const save = (list: StoredAccount[]) => {
    setAccounts(list);
    writeConnectedAccounts(list);
  };

  const syncOne = async (acc: StoredAccount) => {
    if (syncingId) return;
    setSyncingId(acc.id);
    setError(null);
    try {
      const [{ fetchLichessGames }, { fetchChessComGames }, { db }] = await Promise.all([
        import('@/lib/api/lichess'),
        import('@/lib/api/chesscom'),
        import('@/lib/db'),
      ]);
      const imported =
        acc.platform === 'lichess'
          ? await fetchLichessGames(acc.username, 50)
          : await fetchChessComGames(acc.username, 50);
      await db.games.bulkPut(imported);
      save(accounts.map((x) => (x.id === acc.id ? { ...x, lastSynced: Date.now() } : x)));
    } catch {
      setError(t('Failed to sync games for {name}.', { name: acc.username }));
    } finally {
      setSyncingId(null);
    }
  };

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = username.trim();
    if (!name) return;
    setError(null);
    if (accounts.some((a) => a.platform === platform && a.username.toLowerCase() === name.toLowerCase())) {
      setError(t('This account is already linked.'));
      return;
    }
    if (accounts.length >= accountLimit) {
      if (accountLimit < MAX_ACCOUNTS) notifyPremiumRequired({ limit: 'linked_accounts', max: accountLimit, used: accounts.length });
      else setError(t('Up to {n} accounts.', { n: MAX_ACCOUNTS }));
      return;
    }
    setChecking(true);
    const found = await checkAccountExists(platform, name);
    setChecking(false);
    if (found === 'missing') {
      setError(t('No {platform} account named {name}.', { platform: platform === 'lichess' ? 'Lichess' : 'Chess.com', name }));
      return;
    }
    save([...accounts, { id: `${platform}_${name.toLowerCase()}_${Date.now()}`, platform, username: name, lastSynced: 0 }]);
    setUsername('');
  };

  return (
    <div className="space-y-5">
      <Section title={t('Game sync accounts')} description={t('Your own accounts. The Games page imports and checks games from them.')}>
        <div role="radiogroup" aria-label={t('Platform')} className="grid grid-cols-2 gap-2">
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
              className={`flex items-center justify-center gap-2 rounded-xl border py-3 text-sm font-semibold transition-colors ${
                platform === p ? 'border-ink bg-ink/10 text-fg' : 'border-line text-fg-2 hover:border-line-strong hover:text-fg'
              }`}
            >
              <PlatformLogo platform={p} size={18} />
              {p === 'lichess' ? 'Lichess' : 'Chess.com'}
            </button>
          ))}
        </div>
        <form onSubmit={add} className="mt-3 flex gap-2">
          <input
            value={username}
            onChange={(e) => {
              setUsername(e.target.value);
              setError(null);
            }}
            placeholder={t('Username')}
            aria-label={t('Username')}
            autoComplete="off"
            spellCheck={false}
            className={INPUT}
          />
          <button type="submit" disabled={!username.trim() || checking} aria-label={t('Add account')} className={`${PRIMARY} shrink-0 px-3.5`}>
            {checking ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
          </button>
        </form>
        {error && (
          <p className="mt-2 text-xs text-loss" role="alert">
            {error}
          </p>
        )}

        {accounts.length === 0 ? (
          <p className="mt-5 rounded-xl border border-dashed border-line px-4 py-5 text-center text-sm text-fg-2">{t('No linked accounts yet.')}</p>
        ) : (
          <ul className="mt-5 space-y-2">
            {accounts.map((a) => (
              <li key={a.id} className="flex items-center gap-3 rounded-xl border border-line px-4 py-3">
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line px-2.5 py-1 text-2xs font-semibold text-fg">
                  <PlatformLogo platform={a.platform} size={13} />
                  {a.platform === 'lichess' ? 'Lichess' : 'Chess.com'}
                </span>
                <span className="min-w-0 truncate text-sm font-semibold text-fg">{a.username}</span>
                <span className="hidden text-xs tabular-nums text-fg-3 sm:inline">
                  {a.lastSynced > 0 ? t('Last sync: {date}', { date: dateFmt.format(a.lastSynced) }) : t('Not synced yet')}
                </span>
                <div className="ml-auto flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    disabled={syncingId !== null}
                    onClick={() => syncOne(a)}
                    aria-label={t('Sync {name}', { name: a.username })}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line-strong px-2.5 text-xs font-semibold text-fg-2 transition-colors hover:border-ink hover:text-fg disabled:opacity-50"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${syncingId === a.id ? 'animate-spin text-ink' : ''}`} aria-hidden="true" />
                    <span>{syncingId === a.id ? t('Syncing…') : t('Sync')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => save(accounts.filter((x) => x.id !== a.id))}
                    aria-label={t('Remove {name}', { name: a.username })}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-loss transition-colors hover:bg-loss/10"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}

/* ── Billing ─────────────────────────────────────────────────────────────── */

interface UsageData {
  monthly: Array<{ kind: 'scout' | 'game_review'; used: number; limit: number | null }>;
  /** Learning cap; the count of lines learned is computed in the browser (useLearnedLines). */
  lines: { limit: number | null };
}

function Meter({ label, used, limit }: { label: string; used: number; limit: number | null }) {
  const { t, locale } = useI18n();
  const pct = limit ? Math.min(100, (used / limit) * 100) : 0;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="text-fg">{label}</span>
        <span className="text-fg-2 tabular-nums">
          {limit === null ? t('{n} · no limit', { n: formatNumber(locale, used) }) : `${formatNumber(locale, used)} / ${formatNumber(locale, limit)}`}
        </span>
      </div>
      {/* The bar is always drawn, empty for Premium, so the rows keep one height. */}
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-sunken">
        <div className={`h-full rounded-full ${pct >= 100 ? 'bg-warn' : 'bg-ink'}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function BillingTab() {
  const { t, locale } = useI18n();
  const { user } = useAuth();
  const learnedLines = useLearnedLines();
  const [usage, setUsage] = React.useState<UsageData | null>(null);

  React.useEffect(() => {
    let live = true;
    fetch('/api/usage', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => live && j?.data && setUsage(j.data as UsageData))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [user?.isPremium]);

  const premium = Boolean(user?.isPremium);
  const until =
    premium && user?.premiumExpiresAt && !user.isLifetime
      ? new Date(user.premiumExpiresAt).toLocaleDateString(locale === 'vi' ? 'vi-VN' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
      : null;
  const monthly = (kind: 'scout' | 'game_review') => usage?.monthly.find((m) => m.kind === kind);

  return (
    <div className="space-y-5">
      <section className={CARD}>
        <div className="flex items-center gap-3">
          <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${premium ? 'bg-ink/15 text-ink' : 'bg-sunken text-fg-2'}`}>
            <Crown size={20} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="text-base font-bold text-fg">{premium ? t('Premium') : t('Free plan')}</h2>
            <p className="text-xs text-fg-2">
              {!premium ? t('Every core feature, with monthly limits.') : user?.isLifetime ? t('Premium for life.') : t('Until {date}', { date: until ?? '' })}
            </p>
          </div>
        </div>

        {!premium && (
          <>
            <p className="mt-5 text-sm font-medium text-fg-2">{t('With Premium:')}</p>
            <ul className="mt-3 space-y-2.5">
              {PREMIUM_HIGHLIGHTS.map((h) => (
                <li key={h} className="flex items-start gap-2.5 text-sm text-fg">
                  <Check size={16} className="mt-0.5 shrink-0 text-win" aria-hidden="true" />
                  {t(h)}
                </li>
              ))}
            </ul>
          </>
        )}

        <div className="mt-6 flex justify-end">
          {!user?.isLifetime && (
            <Link href="/pricing" className={PRIMARY}>
              {premium ? t('Extend Premium') : t('See plans')}
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          )}
        </div>
      </section>

      <InviteCard />

      <Section title={t('Usage')} description={t('Monthly counts reset on the 1st (UTC).')}>
        <div className="min-h-[9rem] space-y-4">
          {usage ? (
            <>
              <Meter label={t('Lines learned')} used={learnedLines?.learned ?? 0} limit={usage.lines.limit} />
              <Meter label={t('Players scouted this month')} used={monthly('scout')?.used ?? 0} limit={monthly('scout')?.limit ?? null} />
              <Meter label={t('Games reviewed this month')} used={monthly('game_review')?.used ?? 0} limit={monthly('game_review')?.limit ?? null} />
            </>
          ) : (
            <div className="flex h-[9rem] items-center justify-center text-fg-3">
              <Loader2 size={18} className="animate-spin" aria-hidden="true" />
            </div>
          )}
        </div>
      </Section>
    </div>
  );
}

/* ── Page ────────────────────────────────────────────────────────────────── */

export default function SettingsView() {
  const { t } = useI18n();
  const [tab, setTab] = React.useState<Tab>('profile');

  // The tab lives in the URL hash so a reload or a shared link keeps it.
  React.useEffect(() => {
    const fromHash = () => {
      const h = window.location.hash.slice(1);
      if (TABS.some((x) => x.id === h)) setTab(h as Tab);
    };
    fromHash();
    window.addEventListener('hashchange', fromHash);
    return () => window.removeEventListener('hashchange', fromHash);
  }, []);

  const choose = (next: Tab) => {
    setTab(next);
    history.replaceState(null, '', `#${next}`);
  };

  return (
    <div className="w-full">
      <div className="w-full lg:w-[70%]">
        <PageHeader title={t('Settings')} />
        <div role="tablist" aria-label={t('Settings')} className="flex overflow-x-auto overflow-y-hidden border-b md:mt-6 border-line [scrollbar-width:none]">
          {TABS.map((x) => (
            <button
              key={x.id}
              type="button"
              role="tab"
              id={`settings-tab-${x.id}`}
              aria-selected={tab === x.id}
              aria-controls="settings-panel"
              onClick={() => choose(x.id)}
              className={`flex-1 whitespace-nowrap px-2 py-3 text-sm font-semibold transition-colors sm:flex-none sm:px-6 ${
                tab === x.id ? 'text-fg shadow-[inset_0_-2px_0_var(--color-ink)]' : 'text-fg-2 hover:text-fg'
              }`}
            >
              {t(x.label)}
            </button>
          ))}
        </div>
        <div id="settings-panel" role="tabpanel" aria-labelledby={`settings-tab-${tab}`} className="mt-6">
          {tab === 'profile' ? <ProfileTab /> : tab === 'appearance' ? <AppearanceTab /> : tab === 'connections' ? <ConnectionsTab /> : <BillingTab />}
        </div>
      </div>
    </div>
  );
}
