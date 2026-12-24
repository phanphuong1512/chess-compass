'use client';

import React from 'react';
import { useI18n } from '@/components/i18n/I18nProvider';
import type { LinePlan, PlanKind, PlanRoute } from '@/lib/chess/linePlan';

/** Board colours of a plan: arrows by kind, circles for key squares and weak pawns. */
export const PLAN_ARROW: Record<PlanKind, string> = { plan: 'green', idea: 'yellow', threat: 'red' };

const routeText = (r: PlanRoute) => `${r.piece === 'P' ? '' : r.piece}${r.squares.join('–')}`;

function Row({ mark, label, children }: { mark: string; label: string; children: string }) {
  return (
    <div className="flex items-start gap-2">
      <span className={`shrink-0 ${mark}`} aria-hidden="true" />
      <div className="min-w-0">
        <dt className="text-xs font-semibold text-fg">{label}</dt>
        <dd className="text-xs tabular-nums text-fg-2">{children}</dd>
      </div>
    </div>
  );
}

/** What the arrows and circles on the finished line mean, with each side's plan in words. */
export default function LinePlanCard({ plan, ours, theirs }: { plan: LinePlan; ours: string; theirs: string }) {
  const { t } = useI18n();
  const list = (kind: PlanKind) => plan.routes.filter((r) => r.kind === kind).map(routeText).join(', ');
  const arrow = 'mt-[7px] h-1 w-4 rounded-full';
  const ring = 'mx-0.5 mt-[3px] h-3 w-3 rounded-full border-2';
  const rows = [
    { key: 'plan', mark: `${arrow} bg-[#15781B]`, label: t('Your next moves'), text: list('plan') },
    { key: 'idea', mark: `${arrow} bg-[#e68f00]`, label: t('Ideas to prepare'), text: list('idea') },
    { key: 'threat', mark: `${arrow} bg-[#882020]`, label: t("Opponent's next moves"), text: list('threat') },
    { key: 'squares', mark: `${ring} border-[#003088]`, label: t('Key squares'), text: plan.keySquares.join(', ') },
    { key: 'weak', mark: `${ring} border-[#882020]`, label: t('Weak pawns to attack'), text: plan.weakPawns.join(', ') },
  ].filter((r) => r.text);
  return (
    <section aria-label={t('Plans from here')} className="mt-2.5 space-y-2.5 rounded-xl border border-line bg-raised px-3.5 py-3 text-fg">
      <h3 className="text-sm font-bold">{t('Plans from here')}</h3>
      <p className="text-sm leading-relaxed">{ours}</p>
      <p className="text-xs leading-relaxed text-fg-2">
        <span className="font-semibold text-fg">{t('Opponent')}:</span> {theirs}
      </p>
      {rows.length > 0 && (
        <dl className="space-y-1.5 border-t border-line pt-2.5">
          {rows.map((r) => (
            <Row key={r.key} mark={r.mark} label={r.label}>
              {r.text}
            </Row>
          ))}
        </dl>
      )}
    </section>
  );
}
