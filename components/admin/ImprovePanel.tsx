import { pageLabel, SIGNAL_DAYS, type Improvement, type SignalArea } from '@/lib/admin/signals';
import { tk, type Translator } from '@/lib/i18n';

const AREA: Record<SignalArea, string> = {
  acquisition: tk('Sign-ups'),
  activation: tk('First steps'),
  retention: tk('Coming back'),
  revenue: tk('Revenue'),
  quality: tk('Quality'),
};

/** Problems found in the data, the largest first, then the counts behind them. */
export default function ImprovePanel({ data, t }: { data: Improvement | null; t: Translator }) {
  if (!data) return <p className="text-sm text-loss">{t('Could not load metrics')}</p>;
  const { signals, ctas, pages } = data;
  const th = 'px-3 py-2 text-left text-xs font-medium text-fg-2';
  const num = 'px-3 py-2.5 text-right tabular-nums';
  return (
    <>
      <section aria-labelledby="improve-list" className="rounded-xl border border-line bg-surface p-5">
        <h2 id="improve-list" className="text-base font-bold text-fg">{t('Fix these first')}</h2>
        <p className="text-xs text-fg-2">{t('Ordered by the people affected. Small samples are left out.')}</p>
        {signals.length === 0 ? (
          <p className="mt-4 text-sm text-fg-2">{t('Nothing stands out yet. Problems appear here once enough people have used the app.')}</p>
        ) : (
          <ol className="mt-3 divide-y divide-line">
            {signals.map((s) => {
              const params = { ...s.params, ...Object.fromEntries(Object.entries(s.names ?? {}).map(([k, v]) => [k, t(v)])) };
              return (
                <li key={s.id} className="grid gap-x-5 gap-y-1 py-4 sm:grid-cols-[4.5rem_minmax(0,1fr)]">
                  <p className="font-narrow text-3xl font-bold leading-none tabular-nums text-fg max-sm:text-2xl">{s.affected}</p>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-fg">{t(s.title, params)}</h3>
                    <p className="mt-0.5 text-xs tabular-nums text-fg-2">
                      {t(AREA[s.area])}. {t(s.evidence, params)}
                    </p>
                    <p className="mt-1.5 max-w-prose text-sm text-fg">
                      <span className="font-semibold text-ink">{t('Next step')}:</span> {t(s.next)}
                    </p>
                    {s.tab && (
                      <a href={`/admin?tab=${s.tab}`} className="mt-1 inline-block text-xs font-semibold text-fg-2 underline-offset-2 hover:text-fg hover:underline">
                        {t('See the data')}
                      </a>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <p className="text-xs text-fg-2">
        {!data.tracked
          ? t('Buttons and pages are not counted yet: apply migration 0015_product_events.sql with wrangler d1 migrations apply chess-compass-db.')
          : data.usageSince
            ? t('Buttons and pages: the last {n} days, counted since {day}. Each tab session counts once.', { n: SIGNAL_DAYS, day: data.usageSince })
            : t('Counting of buttons and pages has just started. The first figures appear after the next visits.')}
      </p>

      {ctas.length > 0 && (
        <section aria-labelledby="improve-ctas" className="overflow-x-auto rounded-xl border border-line bg-surface">
          <h2 id="improve-ctas" className="px-3 pt-4 text-sm font-bold text-fg">{t('Calls to action')}</h2>
          <table className="w-full min-w-[34rem] text-sm">
            <thead>
              <tr className="border-b border-line">
                <th className={th}>{t('Button')}</th>
                <th className={`${th} !text-right`}>{t('Seen')}</th>
                <th className={`${th} !text-right`}>{t('Signed out')}</th>
                <th className={`${th} !text-right`}>{t('Clicked')}</th>
                <th className={`${th} !text-right`}>{t('Click rate')}</th>
                <th className={`${th} !text-right`}>{t('Against before')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {ctas.map((c) => (
                <tr key={c.id}>
                  <td className="px-3 py-2.5 text-fg">{t(c.label)}</td>
                  <td className={num}>{c.seen}</td>
                  <td className={`${num} text-fg-2`}>{c.signedOutSeen}</td>
                  <td className={num}>{c.clicked}</td>
                  <td className={`${num} font-semibold`}>{c.rate === null ? <span className="font-normal text-fg-3">{t('too few')}</span> : `${c.rate}%`}</td>
                  <td className={`${num} ${c.change === null ? 'text-fg-3' : c.change < 0 ? 'text-loss' : 'text-win'}`}>{c.change === null ? '–' : `${c.change > 0 ? '+' : ''}${c.change}`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {pages.length > 0 && (
        <section aria-labelledby="improve-pages" className="overflow-x-auto rounded-xl border border-line bg-surface">
          <h2 id="improve-pages" className="px-3 pt-4 text-sm font-bold text-fg">{t('Pages')}</h2>
          <table className="w-full min-w-[30rem] text-sm">
            <thead>
              <tr className="border-b border-line">
                <th className={th}>{t('Page')}</th>
                <th className={`${th} !text-right`}>{t('Sessions')}</th>
                <th className={`${th} !text-right`}>{t('Accounts')}</th>
                <th className={`${th} !text-right`}>{t('Left within 10 s')}</th>
                <th className={`${th} !text-right`}>{t('Sessions with errors')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {pages.map((p) => (
                <tr key={p.id}>
                  <td className="px-3 py-2.5 text-fg">{t(pageLabel(p.id))}</td>
                  <td className={num}>{p.sessions}</td>
                  <td className={num}>{p.people}</td>
                  <td className={num}>{p.quickPct === null ? <span className="text-fg-3">{t('too few')}</span> : `${p.quickPct}%`}</td>
                  <td className={`${num} ${p.errors > 0 ? 'text-loss' : 'text-fg-3'}`}>{p.errors}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </>
  );
}
