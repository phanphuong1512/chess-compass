'use client';

import dynamic from 'next/dynamic';
import BrandMark from '@/components/icons/BrandMark';

/**
 * Lightweight zero-CPU SSR shell for the /study workspace SPA.
 *
 * Keeping StudyWorkspace client-only (`ssr: false`) excludes its ~1 MB ECO opening
 * encyclopedia and 40+ interactive client modules from the Cloudflare Worker SSR bundle,
 * cutting per-page Worker CPU time from >130 ms down to <2 ms (eliminating Error 1102
 * on Cloudflare Free Tier's 10 ms CPU cap) while painting the exact layout shell immediately.
 */
function WorkspaceSkeleton() {
  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-canvas text-fg select-none" aria-busy="true">
      <aside className="hidden h-full w-[232px] shrink-0 flex-col justify-between bg-rail text-rail-fg md:flex">
        <div className="flex items-center gap-2.5 pl-5 pr-4 pt-4 pb-2">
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

const StudyWorkspaceClient = dynamic(() => import('@/components/study/StudyWorkspace'), {
  ssr: false,
  loading: () => <WorkspaceSkeleton />,
});

export default function WorkspaceClientShell() {
  return <StudyWorkspaceClient />;
}
