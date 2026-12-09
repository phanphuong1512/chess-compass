'use client';

import { useI18n } from '@/components/i18n/I18nProvider';
import React, { useEffect, useState } from 'react';
import { PencilSimple, Check, X } from '@phosphor-icons/react';

/**
 * Public leaderboard name in the account menu. Every user gets a random name at sign-in;
 * here they can change it. The server checks the format and that no other account has it.
 */
export default function LeaderboardNameEditor() {
  const { t } = useI18n();
  const [name, setName] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/leaderboard?me=1', { cache: 'no-store' })
      .then((r) => r.json())
      .then((body) => {
        if (!cancelled && body?.success) setName(body.data.name ?? null);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/leaderboard', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: draft }),
      });
      const body = await res.json();
      if (!res.ok || !body.success) {
        setError(t(body.error || 'Could not save the name.'));
        return;
      }
      setName(body.data.name);
      setEditing(false);
      window.dispatchEvent(new CustomEvent('cc:leaderboard-name', { detail: body.data.name }));
    } catch {
      setError(t('Could not save the name.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="px-2.5 py-1.5 border-b border-fg/5 mb-1">
      <p className="text-2xs text-fg-3">{t('Leaderboard name')}</p>
      {editing ? (
        <form
          className="mt-1 space-y-1"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <div className="flex items-center gap-1">
            <input
              autoFocus
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={20}
              aria-label={t('Leaderboard name')}
              className="min-w-0 flex-1 rounded-md border border-line-strong bg-surface px-2 py-1 text-xs text-fg focus:border-ink"
            />
            <button
              type="submit"
              disabled={saving || !draft.trim()}
              aria-label={t('Save name')}
              className="rounded-md p-1 text-win hover:bg-win/10 disabled:opacity-50"
            >
              <Check size={14} weight="bold" />
            </button>
            <button
              type="button"
              aria-label={t('Cancel')}
              onClick={() => {
                setEditing(false);
                setError(null);
              }}
              className="rounded-md p-1 text-fg-2 hover:bg-fg/10"
            >
              <X size={14} weight="bold" />
            </button>
          </div>
          <p className={`text-2xs ${error ? 'text-loss' : 'text-fg-3'}`} role={error ? 'alert' : undefined}>
            {error ?? t('3-20 letters, digits, _ or -. Must not be used by another account.')}
          </p>
        </form>
      ) : (
        <div className="mt-0.5 flex items-center justify-between gap-2">
          <p className="truncate text-xs font-semibold text-fg">{name ?? '…'}</p>
          <button
            type="button"
            disabled={!name}
            onClick={() => {
              setDraft(name ?? '');
              setEditing(true);
            }}
            className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-2xs font-medium text-fg-2 hover:bg-fg/10 hover:text-fg disabled:opacity-50"
          >
            <PencilSimple size={12} weight="bold" />
            {t('Edit')}
          </button>
        </div>
      )}
    </div>
  );
}
