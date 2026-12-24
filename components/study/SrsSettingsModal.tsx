'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Calendar, Sliders, RotateCcw, Check, ShieldAlert, Clock } from 'lucide-react';
import type { SrsSettings } from '@/types/chess';
import { useEscape } from '@/components/study/useEscape';
import { useI18n } from '@/components/i18n/I18nProvider';
import {
  DEFAULT_SRS_SETTINGS,
  SRS_STEP_DAYS,
  loadSrsSettings,
  saveSrsSettings,
} from '@/lib/fsrs/scheduler';

interface SrsSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  repertoireId?: string;
  repertoireName?: string;
  onSaved?: (settings: SrsSettings) => void;
}

export default function SrsSettingsModal({
  isOpen,
  onClose,
  repertoireId,
  repertoireName,
  onSaved,
}: SrsSettingsModalProps) {
  const { t, tp } = useI18n();
  const defaultSteps = SRS_STEP_DAYS.join(', ');
  const [settings, setSettings] = useState<SrsSettings>(DEFAULT_SRS_SETTINGS);
  const [stepsInput, setStepsInput] = useState<string>(SRS_STEP_DAYS.join(', '));
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const loaded = loadSrsSettings(repertoireId);
      setSettings(loaded);
      setStepsInput(loaded.stepsDays.join(', '));
      setSavedToast(false);
    }
  }, [isOpen, repertoireId]);

  useEscape(isOpen, onClose);
  if (!isOpen) return null;

  const parsedSteps = stepsInput
    .split(/[\s,;]+/)
    .map((v) => Math.max(1, Math.round(Number(v))))
    .filter((n) => Number.isFinite(n) && n > 0);

  const effectiveSteps = parsedSteps.length > 0 ? parsedSteps : [...SRS_STEP_DAYS];

  const handleSave = () => {
    const next: SrsSettings = {
      ...settings,
      stepsDays: effectiveSteps,
    };
    saveSrsSettings(next, repertoireId);
    if (repertoireId) {
      // Also update default global mode if user switches SRS method
      saveSrsSettings(next);
    }
    setSavedToast(true);
    onSaved?.(next);
    setTimeout(() => {
      setSavedToast(false);
      onClose();
    }, 450);
  };

  const handleResetDefault = () => {
    setSettings({ ...DEFAULT_SRS_SETTINGS });
    setStepsInput(defaultSteps);
  };

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-[110] flex items-start justify-center bg-scrim backdrop-blur-sm p-4 overflow-y-auto"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          transition={{ duration: 0.18 }}
          role="dialog"
          aria-modal="true"
          aria-label={t('SRS settings')}
          className="relative w-full max-w-[540px] rounded-2xl border border-fg/10 bg-surface p-6 text-fg shadow-2xl my-auto"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={onClose}
            aria-label={t('Close')}
            className="absolute top-5 right-5 text-fg-2 hover:text-fg transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="mb-5">
            <div className="flex items-center gap-2 text-ink text-2xs font-bold mb-1">
              <Calendar className="h-3.5 w-3.5" />
              <span>{t('Spaced repetition schedule')}</span>
            </div>
            <h2 className="text-xl font-bold text-fg">{t('Review method and intervals')}</h2>
            <p className="text-xs text-fg-2 mt-0.5">
              {repertoireName
                ? t('Set how positions from "{name}" come back for review.', { name: repertoireName })
                : t('Set how learned positions come back for review.')}
            </p>
          </div>

          <div className="space-y-4">
            {/* Mode Switcher */}
            <div>
              <label className="block text-xs font-semibold text-fg mb-2">
                {t('Scheduling method')}
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setSettings((s) => ({ ...s, mode: 'steps' }))}
                  aria-pressed={settings.mode === 'steps'} className={`flex flex-col items-start rounded-xl border p-3 text-left transition cursor-pointer ${
                    settings.mode === 'steps'
                      ? 'border-ink bg-ink/15 text-fg'
                      : 'border-fg/10 bg-fg/[0.03] text-fg-2 hover:border-fg/20 hover:text-fg'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="text-xs font-bold text-ink">{t('Fixed step ladder')}</span>
                    <span className="rounded bg-ink/20 px-1.5 py-0.5 text-2xs font-bold text-ink">
                      {t('Recommended')}
                    </span>
                  </div>
                  <span className="text-2xs text-fg-2 mt-1">
                    {tp(effectiveSteps.length, '{n} step: {steps} days', '{n} steps: {steps} days', { steps: effectiveSteps.join(' → ') })}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setSettings((s) => ({ ...s, mode: 'fsrs' }))}
                  aria-pressed={settings.mode === 'fsrs'} className={`flex flex-col items-start rounded-xl border p-3 text-left transition cursor-pointer ${
                    settings.mode === 'fsrs'
                      ? 'border-ink bg-ink/15 text-fg'
                      : 'border-fg/10 bg-fg/[0.03] text-fg-2 hover:border-fg/20 hover:text-fg'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <Sliders className="h-3.5 w-3.5 text-ink" />
                    <span className="text-xs font-bold text-ink">{t('Adaptive FSRS-6')}</span>
                  </div>
                  <span className="text-2xs text-fg-2 mt-1">
                    {t('Intervals adapt to how well you remember each position')}
                  </span>
                </button>
              </div>
            </div>

            {/* Mode-specific configuration */}
            {settings.mode === 'steps' ? (
              <div className="rounded-xl border border-fg/10 bg-sunken p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-fg">
                    {t('Review intervals (days)')}
                  </span>
                  <button
                    type="button"
                    onClick={handleResetDefault}
                    className="flex items-center gap-1 text-2xs text-ink hover:text-ink cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" /> {t('Reset to {steps}', { steps: defaultSteps })}
                  </button>
                </div>

                <input
                  type="text"
                  value={stepsInput}
                  onChange={(e) => setStepsInput(e.target.value)}
                  placeholder={defaultSteps}
                  className="w-full rounded-lg border border-fg/10 bg-canvas px-3 py-2 font-mono text-xs text-ink outline-none focus:border-ink/70"
                />

                {/* Visual Ladder */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  {effectiveSteps.map((day, idx) => (
                    <React.Fragment key={`${idx}-${day}`}>
                      <div className="flex flex-col items-center rounded-lg border border-ink/25 bg-ink/10 px-2.5 py-1.5">
                        <span className="text-2xs text-fg-2 font-bold">
                          {t('Step {n}', { n: idx + 1 })}
                        </span>
                        <span className="text-xs font-extrabold text-ink">
                          {tp(day, '{n} day', '{n} days')}
                        </span>
                      </div>
                      {idx < effectiveSteps.length - 1 && (
                        <span className="text-fg-3 text-xs font-bold">→</span>
                      )}
                    </React.Fragment>
                  ))}
                </div>

                <p className="text-2xs text-fg-2 leading-relaxed">
                  {t('A correct move without a hint moves the position up one step. With a hint, the step is repeated (or the position goes back to the first step with strict grading). A wrong move is asked again at once and the position restarts from the first step.')}
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-fg/10 bg-sunken p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-fg">
                    {t('Target retention')}
                  </span>
                  <span className="font-mono text-xs font-bold text-ink">
                    {Math.round(settings.desiredRetention * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={75}
                  max={97}
                  step={1}
                  value={Math.round(settings.desiredRetention * 100)}
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      desiredRetention: Number(e.target.value) / 100,
                    }))
                  }
                  className="w-full accent-ink cursor-pointer"
                />
                <div className="flex justify-between text-2xs text-fg-3">
                  <span>{t('75% (fewer reviews)')}</span>
                  <span>{t('90% (default)')}</span>
                  <span>{t('97% (more reviews)')}</span>
                </div>
              </div>
            )}

            {/* Behavior toggles */}
            <div className="space-y-2 pt-1">
              <label className="flex items-center justify-between rounded-xl border border-fg/10 bg-fg/[0.02] px-3.5 py-2.5 cursor-pointer hover:bg-fg/[0.04]">
                <div className="flex items-center gap-2.5">
                  <Clock className="h-4 w-4 text-win shrink-0" />
                  <div>
                    <div className="text-xs font-semibold text-fg">
                      {t('Open reviews at the start of the day')}
                    </div>
                    <div className="text-2xs text-fg-2">
                      {t('Reviews become due at midnight local time on their day, at least 12 hours after the last review.')}
                    </div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.reviewsAtDayStart}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, reviewsAtDayStart: e.target.checked }))
                  }
                  className="h-4 w-4 accent-ink cursor-pointer"
                />
              </label>

              {settings.mode === 'steps' && (
              <label className="flex items-center justify-between rounded-xl border border-fg/10 bg-fg/[0.02] px-3.5 py-2.5 cursor-pointer hover:bg-fg/[0.04]">
                <div className="flex items-center gap-2.5">
                  <ShieldAlert className="h-4 w-4 text-ink shrink-0" />
                  <div>
                    <div className="text-xs font-semibold text-fg">
                      {t('Strict grading')}
                    </div>
                    <div className="text-2xs text-fg-2">
                      {t('A move played with a hint also sends the position back to the first step.')}
                    </div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.strictGrading}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, strictGrading: e.target.checked }))
                  }
                  className="h-4 w-4 accent-ink cursor-pointer"
                />
              </label>
              )}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-fg/[0.08] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-xs font-semibold text-fg-2 hover:text-fg transition-colors cursor-pointer"
            >
              {t('Cancel')}
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-bold bg-ink text-on-ink hover:bg-ink-strong transition cursor-pointer"
            >
              <Check className="h-3.5 w-3.5 stroke-[2.5]" />
              <span>{savedToast ? t('Saved') : t('Save schedule')}</span>
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
