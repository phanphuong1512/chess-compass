'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useI18n } from '@/components/i18n/I18nProvider';
import { ChessKingIcon } from '@/components/icons/ChessPieceIcons';

export type TwinColorChoice = 'white' | 'random' | 'black';

/** Strength steps around the player's real level, in Elo. */
export const TWIN_STEPS = [-300, -200, -100, 0, 100, 200, 300] as const;

/** Before a Twin game: pick a side and a strength around the player's real level. */
export default function TwinSetupDialog({
  name,
  rating,
  games,
  canWhite,
  canBlack,
  onStart,
  onClose,
}: {
  name: string;
  rating: number | null;
  games: number;
  canWhite: boolean;
  canBlack: boolean;
  onStart: (color: 'white' | 'black', delta: number) => void;
  onClose: () => void;
}) {
  const { t, num } = useI18n();
  const [color, setColor] = useState<TwinColorChoice>(canWhite ? 'white' : 'black');
  const [step, setStep] = useState(3);
  const startRef = useRef<HTMLButtonElement>(null);
  const delta = TWIN_STEPS[step];

  const start = () => {
    const c = color === 'random' ? (Math.random() < 0.5 ? 'white' : 'black') : color;
    onStart(c === 'white' && !canWhite ? 'black' : c === 'black' && !canBlack ? 'white' : c, delta);
  };

  useEffect(() => {
    startRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') setStep((s) => Math.max(0, s - 1));
      if (e.key === 'ArrowRight') setStep((s) => Math.min(TWIN_STEPS.length - 1, s + 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const level = rating === null ? null : rating + delta;
  const options: { id: TwinColorChoice; label: string; disabled: boolean; icon: React.ReactNode }[] = [
    { id: 'white', label: t('White'), disabled: !canWhite, icon: <ChessKingIcon color="white" size={28} /> },
    {
      id: 'random',
      label: t('Random'),
      disabled: !canWhite && !canBlack,
      icon: (
        <span className="relative inline-flex h-7 w-7 overflow-hidden" aria-hidden="true">
          <span className="absolute inset-y-0 left-0 w-1/2 overflow-hidden"><ChessKingIcon color="white" size={28} /></span>
          <span className="absolute inset-y-0 right-0 flex w-1/2 justify-end overflow-hidden"><ChessKingIcon color="black" size={28} /></span>
        </span>
      ),
    },
    { id: 'black', label: t('Black'), disabled: !canBlack, icon: <ChessKingIcon color="black" size={28} /> },
  ];

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-scrim p-4 backdrop-blur-sm" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="twin-setup-title" className="relative w-full max-w-md rounded-2xl border border-line bg-surface p-5 shadow-2xl">
        <button type="button" onClick={onClose} aria-label={t('Close')} className="absolute right-3 top-3 rounded-lg p-1.5 text-fg-2 hover:bg-fg/5 hover:text-fg">
          <X size={18} aria-hidden="true" />
        </button>
        <h2 id="twin-setup-title" className="pr-8 font-narrow text-xl font-bold text-fg">
          {t("Play {name}'s Twin", { name })}
          {rating !== null && <span className="ml-2 text-base font-semibold text-fg-3 tabular-nums">{rating}</span>}
        </h2>
        <p className="mt-0.5 text-xs text-fg-2">{t("Trained on {n} of {name}'s games.", { n: num(games), name })}</p>

        <p className="mt-5 text-xs font-semibold text-fg">{t('Your color')}</p>
        <div role="radiogroup" aria-label={t('Your color')} className="mt-2 grid grid-cols-3 gap-1 rounded-xl border border-line bg-sunken p-1">
          {options.map((o) => (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={color === o.id}
              disabled={o.disabled}
              onClick={() => setColor(o.id)}
              className={`flex flex-col items-center gap-1.5 rounded-lg py-3 text-xs font-semibold transition-colors disabled:opacity-35 ${
                color === o.id ? 'bg-raised text-fg ring-1 ring-line-strong' : 'text-fg-2 hover:text-fg'
              }`}
            >
              {o.icon}
              {o.label}
            </button>
          ))}
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-line pt-4">
          <p className="text-xs font-semibold text-fg">{t('Strength')}</p>
          <p className="text-xs tabular-nums text-fg-2">
            <span className="font-bold text-fg">{level ?? '—'}</span>{' '}
            {delta === 0 ? t('real level') : <span className={delta > 0 ? 'text-win' : 'text-loss'}>{delta > 0 ? `+${delta}` : delta}</span>}
          </p>
        </div>
        <div className="mt-3 flex items-center gap-3">
          <button type="button" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0} aria-label={t('Weaker')} className="rounded-md p-1.5 text-fg-2 hover:bg-fg/5 hover:text-fg disabled:opacity-30">
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <div className="flex-1 text-center">
            <p className={`font-narrow text-2xl font-bold tabular-nums ${delta > 0 ? 'text-win' : delta < 0 ? 'text-loss' : 'text-fg'}`}>
              {level ?? t('Their level')}
              <span className="ml-1.5 text-xs font-semibold text-fg-3">{delta === 0 ? t('real level') : delta > 0 ? `+${delta}` : delta}</span>
            </p>
            <div className="mt-2 flex justify-center gap-1" aria-hidden="true">
              {TWIN_STEPS.map((s, i) => (
                <span key={s} className={`h-1.5 w-6 rounded-full ${i === step ? (s > 0 ? 'bg-win' : s < 0 ? 'bg-loss' : 'bg-fg') : i === 3 ? 'bg-fg/30' : 'bg-fg/12'}`} />
              ))}
            </div>
          </div>
          <button type="button" onClick={() => setStep((s) => Math.min(TWIN_STEPS.length - 1, s + 1))} disabled={step === TWIN_STEPS.length - 1} aria-label={t('Stronger')} className="rounded-md p-1.5 text-fg-2 hover:bg-fg/5 hover:text-fg disabled:opacity-30">
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>

        <button ref={startRef} type="button" onClick={start} className="mt-6 w-full rounded-xl bg-ink py-3 text-sm font-bold text-on-ink transition-colors hover:bg-ink-strong">
          {t('Start game')}
        </button>
        <p className="mt-2 text-center text-2xs text-fg-3">{t('No clock. Resign or start over any time.')}</p>
      </div>
    </div>
  );
}
