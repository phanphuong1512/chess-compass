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
        className="fixed inset-0 z-[110] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          transition={{ duration: 0.18 }}
          className="relative w-full max-w-[540px] rounded-2xl border border-white/10 bg-[#141B29] p-6 text-white shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={onClose}
            className="absolute top-5 right-5 text-gray-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="mb-5">
            <div className="flex items-center gap-2 text-amber-400 text-[0.7rem] font-bold uppercase tracking-wider mb-1">
              <Calendar className="h-3.5 w-3.5" />
              <span>Spaced Repetition Schedule</span>
            </div>
            <h2 className="text-xl font-bold text-white">SRS Method & Review Intervals</h2>
            <p className="text-xs text-gray-400 mt-0.5">
              {repertoireName
                ? `Configure spaced repetition intervals for "${repertoireName}".`
                : 'Configure how learned positions are scheduled for long-term retention.'}
            </p>
          </div>

          <div className="space-y-4">
            {/* Mode Switcher */}
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-2">
                Scheduling Method
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setSettings((s) => ({ ...s, mode: 'steps' }))}
                  className={`flex flex-col items-start rounded-xl border p-3 text-left transition-all cursor-pointer ${
                    settings.mode === 'steps'
                      ? 'border-amber-400 bg-amber-400/15 text-white shadow-sm'
                      : 'border-white/10 bg-white/[0.03] text-gray-400 hover:border-white/20 hover:text-white'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="text-xs font-bold text-amber-300">Fixed Step Ladder</span>
                    <span className="rounded bg-amber-400/20 px-1.5 py-0.5 text-[0.6rem] font-bold text-amber-300">
                      Recommended
                    </span>
                  </div>
                  <span className="text-[0.68rem] text-gray-400 mt-1">
                    1 → 3 → 7 → 14 → 30 days progression
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setSettings((s) => ({ ...s, mode: 'fsrs' }))}
                  className={`flex flex-col items-start rounded-xl border p-3 text-left transition-all cursor-pointer ${
                    settings.mode === 'fsrs'
                      ? 'border-sky-400 bg-sky-400/15 text-white shadow-sm'
                      : 'border-white/10 bg-white/[0.03] text-gray-400 hover:border-white/20 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <Sliders className="h-3.5 w-3.5 text-sky-400" />
                    <span className="text-xs font-bold text-sky-300">Adaptive FSRS-6</span>
                  </div>
                  <span className="text-[0.68rem] text-gray-400 mt-1">
                    Dynamic memory stability & retention curve
                  </span>
                </button>
              </div>
            </div>

            {/* Mode-specific configuration */}
            {settings.mode === 'steps' ? (
              <div className="rounded-xl border border-white/10 bg-black/30 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-gray-200">
                    Review Intervals (Days)
                  </span>
                  <button
                    type="button"
                    onClick={handleResetDefault}
                    className="flex items-center gap-1 text-[0.68rem] text-amber-400 hover:text-amber-300 cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" /> Reset 1, 3, 7, 14, 30
                  </button>
                </div>

                <input
                  type="text"
                  value={stepsInput}
                  onChange={(e) => setStepsInput(e.target.value)}
                  placeholder="1, 3, 7, 14, 30"
                  className="w-full rounded-lg border border-white/10 bg-[#0B0F17] px-3 py-2 font-mono text-xs text-amber-300 outline-none focus:border-amber-400/70"
                />

                {/* Visual Ladder */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  {effectiveSteps.map((day, idx) => (
                    <React.Fragment key={`${idx}-${day}`}>
                      <div className="flex flex-col items-center rounded-lg border border-amber-400/25 bg-amber-400/10 px-2.5 py-1.5">
                        <span className="text-[0.58rem] uppercase text-gray-400 font-bold">
                          Step {idx + 1}
                        </span>
                        <span className="text-xs font-extrabold text-amber-300">
                          {day} {day === 1 ? 'day' : 'days'}
                        </span>
                      </div>
                      {idx < effectiveSteps.length - 1 && (
                        <span className="text-gray-500 text-xs font-bold">→</span>
                      )}
                    </React.Fragment>
                  ))}
                </div>

                <p className="text-[0.68rem] text-gray-400 leading-relaxed">
                  Clean recall (<strong className="text-emerald-400">Good</strong>) advances one step.{' '}
                  Using a hint (<strong className="text-amber-300">Hard</strong>) repeats the current step.{' '}
                  A wrong move (<strong className="text-rose-400">Again</strong>) triggers immediate retry and resets to Day 1.
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-white/10 bg-black/30 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-gray-200">
                    Target Retention Rate
                  </span>
                  <span className="font-mono text-xs font-bold text-sky-400">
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
                  className="w-full accent-sky-400 cursor-pointer"
                />
                <div className="flex justify-between text-[0.65rem] text-gray-500">
                  <span>75% (Fewer reviews)</span>
                  <span>90% (Optimal)</span>
                  <span>97% (High intensity)</span>
                </div>
              </div>
            )}

            {/* Behavior toggles */}
            <div className="space-y-2 pt-1">
              <label className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.02] px-3.5 py-2.5 cursor-pointer hover:bg-white/[0.04]">
                <div className="flex items-center gap-2.5">
                  <Clock className="h-4 w-4 text-emerald-400 shrink-0" />
                  <div>
                    <div className="text-xs font-semibold text-gray-200">
                      Unlock due reviews at start of day
                    </div>
                    <div className="text-[0.66rem] text-gray-400">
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
                  className="h-4 w-4 accent-amber-400 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.02] px-3.5 py-2.5 cursor-pointer hover:bg-white/[0.04]">
                <div className="flex items-center gap-2.5">
                  <ShieldAlert className="h-4 w-4 text-amber-400 shrink-0" />
                  <div>
                    <div className="text-xs font-semibold text-gray-200">
                      Strict grading (mistake resets step)
                    </div>
                    <div className="text-[0.66rem] text-gray-400">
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
                  className="h-4 w-4 accent-amber-400 cursor-pointer"
                />
              </label>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-white/[0.08] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-xs font-semibold text-gray-400 hover:text-white transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 px-5 py-2 text-xs font-bold text-gray-950 hover:brightness-110 transition-all cursor-pointer shadow-md"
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
