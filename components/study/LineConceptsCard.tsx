'use client';

import React, { useMemo, useState } from 'react';
import { ChevronDown, Shield, Swords } from 'lucide-react';
import { useI18n } from '@/components/i18n/I18nProvider';
import { analyzeLineConcepts } from '@/lib/chess/lineConcepts';

interface LineConceptsCardProps {
  fen: string;
  opening?: { eco?: string; name?: string } | null;
  defaultOpen?: boolean;
}

export default function LineConceptsCard({
  fen,
  opening,
  defaultOpen = true,
}: LineConceptsCardProps) {
  const { t } = useI18n();
  const [open, setOpen] = useState(defaultOpen);

  const concepts = useMemo(
    () => analyzeLineConcepts(fen, opening),
    [fen, opening],
  );

  const structureHeading = concepts.structureName ?? concepts.typicalStructure;

  return (
    <section className="rounded-xl border border-line bg-surface overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full flex items-center justify-between gap-2 px-3 py-2 text-left hover:bg-fg/[0.03] transition-colors cursor-pointer"
      >
        <div className="min-w-0 flex items-center gap-2">
          <Swords className="h-3.5 w-3.5 text-ink shrink-0" aria-hidden="true" />
          <span className="text-xs font-bold text-fg truncate">
            {t('Line concepts')}
          </span>
          <span className="hidden sm:inline text-2xs text-fg-3 truncate">
            · {t(concepts.title)}
          </span>
        </div>
        <ChevronDown
          className={`h-3.5 w-3.5 text-fg-2 shrink-0 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {open && concepts.isGenericStart && (
        <div className="border-t border-line px-3 py-2.5 text-2xs leading-relaxed text-fg-2">
          {t('Play a few opening moves (e.g. 1.d4 d5 2.c4 e6) to see the pawn structure, concrete plans, and key breaks for both sides.')}
        </div>
      )}

      {open && !concepts.isGenericStart && (
        <div className="border-t border-line">
          {structureHeading && (
            <div className="border-b border-line bg-sunken/50 px-3 py-2 space-y-0.5">
              <p className="text-2xs">
                <span className="font-semibold text-fg-2">{t('Structure:')}</span>{' '}
                <span className="font-bold text-fg">{t(structureHeading)}</span>
              </p>
              {concepts.structureNote && (
                <p className="text-2xs leading-relaxed text-fg-2">
                  {t(concepts.structureNote)}
                </p>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-line text-xs">
            {/* White Concepts */}
            <div className="p-2.5 space-y-2 bg-canvas/35">
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-side-w border border-line-strong shrink-0" />
                <span className="text-2xs font-bold text-fg">{t('White plans')}</span>
              </div>
              <div className="space-y-1.5 text-2xs leading-relaxed">
                <p className="flex items-start gap-1.5 text-fg-2">
                  <Swords className="h-3 w-3 text-win shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    <strong className="text-fg font-semibold">{t('Attack:')}</strong>{' '}
                    {t(concepts.white.attack)}
                  </span>
                </p>
                <p className="flex items-start gap-1.5 text-fg-2">
                  <Shield className="h-3 w-3 text-ink shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    <strong className="text-fg font-semibold">{t('Defense:')}</strong>{' '}
                    {t(concepts.white.defense)}
                  </span>
                </p>
              </div>
              {concepts.white.motifs.length > 0 && (
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {concepts.white.motifs.map((m) => (
                    <span
                      key={m}
                      className="rounded border border-line bg-surface px-1.5 py-0.5 font-mono text-2xs tabular-nums text-fg"
                    >
                      {m}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Black Concepts */}
            <div className="p-2.5 space-y-2 bg-canvas/35">
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-side-b border border-line-strong shrink-0" />
                <span className="text-2xs font-bold text-fg">{t('Black plans')}</span>
              </div>
              <div className="space-y-1.5 text-2xs leading-relaxed">
                <p className="flex items-start gap-1.5 text-fg-2">
                  <Swords className="h-3 w-3 text-win shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    <strong className="text-fg font-semibold">{t('Attack:')}</strong>{' '}
                    {t(concepts.black.attack)}
                  </span>
                </p>
                <p className="flex items-start gap-1.5 text-fg-2">
                  <Shield className="h-3 w-3 text-ink shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    <strong className="text-fg font-semibold">{t('Defense:')}</strong>{' '}
                    {t(concepts.black.defense)}
                  </span>
                </p>
              </div>
              {concepts.black.motifs.length > 0 && (
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {concepts.black.motifs.map((m) => (
                    <span
                      key={m}
                      className="rounded border border-line bg-surface px-1.5 py-0.5 font-mono text-2xs tabular-nums text-fg"
                    >
                      {m}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
