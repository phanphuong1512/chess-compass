'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Calendar, Sliders, RotateCcw, Check, ShieldAlert, Clock } from 'lucide-react';
import type { SrsSettings } from '@/types/chess';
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
  const [settings, setSettings] = useState<SrsSettings>(DEFAULT_SRS_SETTINGS);
  const [stepsInput, setStepsInput] = useState<string>('1, 3, 7, 14, 30');
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const loaded = loadSrsSettings(repertoireId);
      setSettings(loaded);
      setStepsInput(loaded.stepsDays.join(', '));
      setSavedToast(false);
    }
  }, [isOpen, repertoireId]);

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
    setStepsInput('1, 3, 7, 14, 30');
  };

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-[110] flex items-center justify-center bg-scrim backdrop-blur-sm p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          transition={{ duration: 0.18 }}
          className="relative w-full max-w-[540px] rounded-2xl border border-fg/10 bg-surface p-6 text-fg shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={onClose}
            className="absolute top-5 right-5 text-fg-2 hover:text-fg transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="mb-5">
            <div className="flex items-center gap-2 text-ink text-2xs font-bold mb-1">
              <Calendar className="h-3.5 w-3.5" />
              <span>Spaced Repetition Schedule</span>
            </div>
            <h2 className="text-xl font-bold text-fg">SRS Method & Review Intervals</h2>
            <p className="text-xs text-fg-2 mt-0.5">
              {repertoireName
                ? `Configure spaced repetition intervals for "${repertoireName}".`
                : 'Configure how learned positions are scheduled for long-term retention.'}
            </p>
          </div>

          <div className="space-y-4">
            {/* Mode Switcher */}
            <div>
              <label className="block text-xs font-semibold text-fg mb-2">
                Scheduling Method
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setSettings((s) => ({ ...s, mode: 'steps' }))}
                  className={`flex flex-col items-start rounded-xl border p-3 text-left transition cursor-pointer ${
                    settings.mode === 'steps'
                      ? 'border-ink bg-ink/15 text-fg'
                      : 'border-fg/10 bg-fg/[0.03] text-fg-2 hover:border-fg/20 hover:text-fg'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="text-xs font-bold text-ink">Fixed Step Ladder</span>
                    <span className="rounded bg-ink/20 px-1.5 py-0.5 text-2xs font-bold text-ink">
                      Recommended
                    </span>
                  </div>
                  <span className="text-2xs text-fg-2 mt-1">
                    1 → 3 → 7 → 14 → 30 days progression
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setSettings((s) => ({ ...s, mode: 'fsrs' }))}
                  className={`flex flex-col items-start rounded-xl border p-3 text-left transition cursor-pointer ${
                    settings.mode === 'fsrs'
                      ? 'border-ink bg-ink/15 text-fg'
                      : 'border-fg/10 bg-fg/[0.03] text-fg-2 hover:border-fg/20 hover:text-fg'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <Sliders className="h-3.5 w-3.5 text-ink" />
                    <span className="text-xs font-bold text-ink">Adaptive FSRS-6</span>
                  </div>
                  <span className="text-2xs text-fg-2 mt-1">
                    Dynamic memory stability & retention curve
                  </span>
                </button>
              </div>
            </div>

            {/* Mode-specific configuration */}
            {settings.mode === 'steps' ? (
              <div className="rounded-xl border border-fg/10 bg-sunken p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-fg">
                    Review Intervals (Days)
                  </span>
                  <button
                    type="button"
                    onClick={handleResetDefault}
                    className="flex items-center gap-1 text-2xs text-ink hover:text-ink cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" /> Reset 1, 3, 7, 14, 30
                  </button>
                </div>

                <input
                  type="text"
                  value={stepsInput}
                  onChange={(e) => setStepsInput(e.target.value)}
                  placeholder="1, 3, 7, 14, 30"
                  className="w-full rounded-lg border border-fg/10 bg-canvas px-3 py-2 font-mono text-xs text-ink outline-none focus:border-ink/70"
                />

                {/* Visual Ladder */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  {effectiveSteps.map((day, idx) => (
                    <React.Fragment key={`${idx}-${day}`}>
                      <div className="flex flex-col items-center rounded-lg border border-ink/25 bg-ink/10 px-2.5 py-1.5">
                        <span className="text-2xs text-fg-2 font-bold">
                          Step {idx + 1}
                        </span>
                        <span className="text-xs font-extrabold text-ink">
                          {day} {day === 1 ? 'day' : 'days'}
                        </span>
                      </div>
                      {idx < effectiveSteps.length - 1 && (
                        <span className="text-fg-3 text-xs font-bold">→</span>
                      )}
                    </React.Fragment>
                  ))}
                </div>

                <p className="text-2xs text-fg-2 leading-relaxed">
                  Clean recall (<strong className="text-win">Good</strong>) advances one step.{' '}
                  Using a hint (<strong className="text-ink">Hard</strong>) repeats the current step.{' '}
                  A wrong move (<strong className="text-loss">Again</strong>) triggers immediate retry and resets to Day 1.
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-fg/10 bg-sunken p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-fg">
                    Target Retention Rate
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
                  <span>75% (Fewer reviews)</span>
                  <span>90% (Optimal)</span>
                  <span>97% (High intensity)</span>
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
                      Unlock due reviews at start of day
                    </div>
                    <div className="text-2xs text-fg-2">
                      Cards scheduled for Day 3 or Day 7 appear immediately at 00:00 local time.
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

              <label className="flex items-center justify-between rounded-xl border border-fg/10 bg-fg/[0.02] px-3.5 py-2.5 cursor-pointer hover:bg-fg/[0.04]">
                <div className="flex items-center gap-2.5">
                  <ShieldAlert className="h-4 w-4 text-ink shrink-0" />
                  <div>
                    <div className="text-xs font-semibold text-fg">
                      Strict grading (mistake resets step)
                    </div>
                    <div className="text-2xs text-fg-2">
                      Wrong move during review logs a lapse and restarts the 1→3→7→14→30d ladder.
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
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-fg/[0.08] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-xs font-semibold text-fg-2 hover:text-fg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-bold bg-ink text-on-ink hover:bg-ink-strong transition cursor-pointer"
            >
              <Check className="h-3.5 w-3.5 stroke-[2.5]" />
              <span>{savedToast ? 'Saved!' : 'Save Schedule'}</span>
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
