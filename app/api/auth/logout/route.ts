import { NextResponse } from 'next/server';
import { COOKIE_NAME } from '@/lib/auth';

// POST only: a GET logout could be triggered cross-site by any <img> tag.
export async function POST() {
  const response = NextResponse.json({ success: true });
  response.cookies.delete(COOKIE_NAME);
  return response;
}
