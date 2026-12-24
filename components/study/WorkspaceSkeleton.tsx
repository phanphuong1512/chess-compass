'use client';

import { usePathname } from 'next/navigation';
import BrandMark from '@/components/icons/BrandMark';
import { isOnboardingPath } from '@/lib/navigation/routes';

/** What shows until the workspace is ready: the app's frame, or just the logo where a newcomer arrives. */
export default function WorkspaceSkeleton() {
  const pathname = usePathname();
  if (pathname === '/' || isOnboardingPath(pathname)) {
    return (
      <div className="flex h-[100dvh] w-full items-center justify-center bg-canvas text-fg" aria-busy="true">
        <BrandMark size={56} className="motion-safe:animate-pulse" />
      </div>
    );
  }
  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-canvas text-fg select-none" aria-busy="true">
      <aside className="hidden h-full w-[232px] shrink-0 flex-col justify-between bg-rail text-rail-fg md:flex">
        <div className="flex items-center gap-2 pl-6 pr-4 pt-4 pb-2">
          <BrandMark size={32} />
          <span className="font-narrow text-base font-bold tracking-tight">Chess Compass</span>
        </div>
      </aside>
      <div className="flex h-full min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex h-14 shrink-0 items-center border-b border-line bg-canvas px-3 sm:px-5 md:hidden" />
        <main className="flex-1 bg-canvas" />
      </div>
    </div>
  );
}
