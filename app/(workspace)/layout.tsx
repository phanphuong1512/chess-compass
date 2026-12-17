import WorkspaceClientShell from '@/components/study/WorkspaceClientShell';

export default function WorkspaceLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <WorkspaceClientShell />
      {children}
    </>
  );
}
