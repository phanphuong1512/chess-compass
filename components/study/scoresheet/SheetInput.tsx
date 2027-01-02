'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Camera, Loader2, Plus, RotateCw, X } from 'lucide-react';
import { useI18n } from '@/components/i18n/I18nProvider';
import { GoogleSignInButton } from '@/components/study/AuthGate';
import { googleSignInUrl, useAuth } from '@/lib/auth/useAuth';
import { errorText } from '@/lib/i18n';
import { preparePhoto, readSheet } from '@/lib/scoresheet/photo';
import { MAX_SHEET_IMAGES } from '@/lib/scoresheet/reading';
import { rowsFromText, type SheetRow } from '@/lib/scoresheet/resolve';

interface Page {
  file: Blob;
  turns: number;
  url: string;
}

/** First step: a photo of the sheet, or its moves typed in either notation. */
export default function SheetInput({ onRows }: { onRows: (rows: SheetRow[], photos: string[]) => void }) {
  const { t } = useI18n();
  const { user } = useAuth();
  const [mode, setMode] = useState<'photo' | 'text'>('photo');
  const [pages, setPages] = useState<Page[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState<'open' | 'read' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const abort = useRef<AbortController | null>(null);
  useEffect(() => () => abort.current?.abort(), []);

  const addFiles = async (files: FileList | File[] | null | undefined) => {
    const picked = Array.from(files ?? []).slice(0, MAX_SHEET_IMAGES - pages.length);
    if (!picked.length) return;
    setBusy('open');
    setError(null);
    try {
      const added = await Promise.all(picked.map(async (file) => ({ file, turns: 0, url: await preparePhoto(file) })));
      setPages((p) => [...p, ...added].slice(0, MAX_SHEET_IMAGES));
    } catch (err) {
      setError(errorText(err, t, 'This picture cannot be opened. Use a JPEG or PNG photo.'));
    } finally {
      setBusy(null);
    }
  };

  const turn = async (page: Page) => {
    const turns = (page.turns + 1) % 4;
    const url = await preparePhoto(page.file, turns).catch(() => null);
    if (url) setPages((list) => list.map((p) => (p === page ? { ...p, turns, url } : p)));
  };

  const read = async () => {
    const control = new AbortController();
    abort.current = control;
    setBusy('read');
    setError(null);
    try {
      const images = pages.map((p) => p.url);
      const rows = await readSheet(images, control.signal);
      if (rows && !control.signal.aborted) onRows(rows, images);
    } catch (err) {
      if (!control.signal.aborted) setError(errorText(err, t, 'The photo reader did not answer. Try again, or type the moves.'));
    } finally {
      if (!control.signal.aborted) setBusy(null);
    }
  };

  const typed = mode === 'text' ? rowsFromText(text) : [];

  return (
    <div className="space-y-4">
      <div role="group" aria-label={t('Source')} className="seg-track w-full sm:w-auto">
        {(['photo', 'text'] as const).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={mode === m}
            onClick={() => {
              setMode(m);
              setError(null);
            }}
            className={`seg-tab h-9 flex-1 px-4 text-sm sm:flex-none ${mode === m ? 'seg-tab-active' : ''}`}
          >
            {m === 'photo' ? t('Photo of the sheet') : t('Type the moves')}
          </button>
        ))}
      </div>

      {mode === 'text' ? (
        <>
          <label className="block">
            <span className="text-sm font-semibold text-fg">{t('Moves')}</span>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={9}
              autoFocus
              spellCheck={false}
              autoCapitalize="off"
              placeholder={'1. e4 e5\n2. Mf3 Mc6\n3. Tb5 a6'}
              className="mt-1.5 w-full rounded-lg border border-line-strong bg-canvas p-3 font-mono text-sm leading-6 text-fg placeholder:text-fg-3 focus:border-ink"
            />
          </label>
          <p className="text-xs text-fg-2">
            {t('Vietnamese (V, H, X, T, M) and English (K, Q, R, B, N) letters both work. Put ? for a move you cannot read.')}
          </p>
          <div className="flex justify-end">
            <button type="button" onClick={() => onRows(typed, [])} disabled={!typed.length} className="btn-primary w-full px-5 text-sm disabled:opacity-50 sm:w-auto">
              {t('Check the moves')}
            </button>
          </div>
        </>
      ) : !user ? (
        <div className="rounded-xl border border-line bg-sunken p-6 text-center">
          <p className="text-sm text-fg">{t('Sign in to read a photo.')}</p>
          <p className="mx-auto mt-1 max-w-sm text-xs text-fg-2">{t('Typing the moves works without an account.')}</p>
          <div className="mt-4 flex justify-center">
            <GoogleSignInButton onClick={() => (window.location.href = googleSignInUrl({ returnTo: '/games' }))} />
          </div>
        </div>
      ) : (
        <>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              addFiles(e.target.files);
              e.target.value = '';
            }}
          />
          {pages.length === 0 ? (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                addFiles(e.dataTransfer.files);
              }}
              className={`flex min-h-56 w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed bg-sunken p-6 text-center transition-colors ${
                dragging ? 'border-ink' : 'border-line-strong hover:border-ink'
              }`}
            >
              {busy ? <Loader2 className="h-6 w-6 animate-spin text-fg-2" aria-hidden="true" /> : <Camera className="h-6 w-6 text-fg-2" aria-hidden="true" />}
              <span className="text-base font-semibold text-fg">{t('Take or choose a photo')}</span>
              <span className="max-w-sm text-sm text-fg-2">{t('From straight above, in good light, with the whole table in view.')}</span>
            </button>
          ) : (
            <ul className="flex flex-wrap gap-3">
              {pages.map((p, i) => (
                <li key={i} className="w-40">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.url} alt={t('Page {n}', { n: i + 1 })} className="h-52 w-40 rounded-lg border border-line bg-sunken object-contain" />
                  <div className="mt-1.5 flex gap-1.5">
                    <button type="button" disabled={busy !== null} onClick={() => turn(p)} className="btn-tactile inline-flex flex-1 items-center justify-center gap-1.5 px-2 text-xs">
                      <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                      {t('Turn')}
                    </button>
                    <button
                      type="button"
                      disabled={busy !== null}
                      onClick={() => setPages((list) => list.filter((x) => x !== p))}
                      aria-label={t('Remove page {n}', { n: i + 1 })}
                      className="btn-tactile inline-flex w-10 items-center justify-center"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
              {pages.length < MAX_SHEET_IMAGES && (
                <li>
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={() => fileRef.current?.click()}
                    className="flex h-52 w-40 flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-line-strong text-sm font-semibold text-fg-2 transition-colors hover:border-ink hover:text-fg"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    {t('Second page')}
                  </button>
                </li>
              )}
            </ul>
          )}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-fg-2">{t('The photo is sent to our server to be read and is not stored.')}</p>
            <button type="button" onClick={read} disabled={!pages.length || busy !== null} className="btn-primary inline-flex shrink-0 items-center justify-center gap-2 px-5 text-sm disabled:opacity-50">
              {busy === 'read' && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {busy === 'read' ? t('Reading the sheet…') : t('Read the sheet')}
            </button>
          </div>
        </>
      )}
      {error && <p role="alert" className="text-sm text-loss">{error}</p>}
    </div>
  );
}
