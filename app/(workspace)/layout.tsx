import StudyWorkspace from '@/components/study/StudyWorkspace';

export default function WorkspaceLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <StudyWorkspace />
      {children}
    </>
  );
}
