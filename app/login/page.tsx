import { redirect } from 'next/navigation';
import LoginForm from '@/components/auth/LoginForm';
import { getCurrentUser } from '@/lib/auth';
import { safeReturnTo } from '@/lib/auth/returnTo';
import { pageMetadata } from '@/lib/i18n/server';

export async function generateMetadata() {
  return { ...(await pageMetadata('Sign in', 'Sign in or create a Chess Compass account.')), robots: { index: false } };
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ returnTo?: string }> }) {
  const returnTo = safeReturnTo((await searchParams).returnTo) ?? '/dashboard';
  if (await getCurrentUser()) redirect(returnTo);
  return <LoginForm returnTo={returnTo} />;
}
