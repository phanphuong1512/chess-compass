'use client';

import Link from '@/components/ui/IntentLink';
import { useI18n } from '@/components/i18n/I18nProvider';

export default function GlobalErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { t } = useI18n();
  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-canvas px-4 text-fg">
      <div className="w-full max-w-md rounded-xl border border-line bg-surface p-6 space-y-4">
        <h1 className="font-narrow text-2xl font-bold tracking-tight text-fg">
          {t('Something went wrong')}
        </h1>
        <p className="text-sm text-fg-2 leading-relaxed">
          {t('This view could not be shown because of an unexpected error. Your saved repertoires are not affected.')}
        </p>
        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex items-center justify-center rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-on-ink transition-colors hover:bg-ink-strong cursor-pointer"
          >
            {t('Try again')}
          </button>
          <Link
            href="/repertoire"
            className="inline-flex items-center justify-center rounded-lg border border-line-strong bg-surface px-4 py-2.5 text-sm font-semibold text-fg transition-colors hover:border-ink hover:bg-raised"
          >
            {t('Go to My Repertoire')}
          </Link>
        </div>
      </div>
    </main>
  );
}
