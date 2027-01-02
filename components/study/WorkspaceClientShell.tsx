'use client';

import dynamic from 'next/dynamic';
import WorkspaceSkeleton from '@/components/study/WorkspaceSkeleton';
/**
 * Lightweight zero-CPU SSR shell for the /study workspace SPA.
 *
 * Keeping StudyWorkspace client-only (`ssr: false`) excludes its ~1 MB ECO opening
 * encyclopedia and 40+ interactive client modules from the Cloudflare Worker SSR bundle,
 * cutting per-page Worker CPU time from >130 ms down to <2 ms (eliminating Error 1102
 * on Cloudflare Free Tier's 10 ms CPU cap) while painting the exact layout shell immediately.
 */
const StudyWorkspaceClient = dynamic(() => import('@/components/study/StudyWorkspace'), {
  ssr: false,
  loading: () => <WorkspaceSkeleton />,
});

const UsageTracker = dynamic(() => import('@/components/study/UsageTracker'), { ssr: false });

export default function WorkspaceClientShell() {
  return (
    <>
      <StudyWorkspaceClient />
      <UsageTracker />
    </>
  );
}
