import Link from '@/components/ui/IntentLink';
import { pageMetadata, serverT } from '@/lib/i18n/server';

export function generateMetadata() {
  return pageMetadata('Page not found', 'The page you requested does not exist.');
}

export default async function NotFoundPage() {
  const t = await serverT();
  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-canvas px-4 text-fg">
      <div className="w-full max-w-md rounded-xl border border-line bg-surface p-6 space-y-4">
        <h1 className="font-narrow text-2xl font-bold tracking-tight text-fg">{t('Page not found')}</h1>
        <p className="text-sm text-fg-2 leading-relaxed">{t('The page you requested does not exist or has moved.')}</p>
        <div className="pt-1">
          <Link
            href="/repertoire"
            className="inline-flex items-center justify-center rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-on-ink transition-colors hover:bg-ink-strong"
          >
            {t('Go to My Repertoire')}
          </Link>
        </div>
      </div>
    </main>
  );
}
