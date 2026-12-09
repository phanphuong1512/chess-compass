import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Page not found',
};

export default function NotFoundPage() {
  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-canvas px-4 text-fg">
      <div className="w-full max-w-md rounded-xl border border-line bg-surface p-6 space-y-4">
        <h1 className="font-narrow text-2xl font-bold tracking-tight text-fg">
          Position not found
        </h1>
        <p className="text-sm text-fg-2 leading-relaxed">
          The page you requested does not exist or may have moved to a new workspace route.
        </p>
        <div className="pt-1">
          <Link
            href="/repertoire"
            className="inline-flex items-center justify-center rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-on-ink transition-colors hover:bg-ink-strong"
          >
            Return to My Repertoire
          </Link>
        </div>
      </div>
    </main>
  );
}
