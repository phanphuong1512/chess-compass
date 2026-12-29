import { NextRequest } from 'next/server';
import { getAuthConfig } from '@/lib/auth';
import { getD1Database } from '@/lib/db/d1';
import { isUnsubscribeToken, setEmailReminders } from '@/lib/email/preference';

export const dynamic = 'force-dynamic';

function page(status: number, title: string, body: string) {
  return new Response(
    `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} · Chess Compass</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#262421;color:#f3f2ef;font:16px/1.6 ui-sans-serif,system-ui,sans-serif}main{max-width:26rem;padding:1.5rem}h1{font-size:1.5rem;line-height:1.3;margin:0 0 .75rem}p{margin:0 0 1.25rem;color:#b9b6af}button{border:0;border-radius:10px;padding:.75rem 1.25rem;background:#81b64c;color:#1b2410;font:inherit;font-weight:700;cursor:pointer}a{color:#81b64c}</style></head><body><main><h1>${title}</h1>${body}</main></body></html>`,
    { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store, private', 'X-Robots-Tag': 'noindex', 'Referrer-Policy': 'no-referrer' } }
  );
}

async function userOf(request: NextRequest): Promise<string | null> {
  const q = request.nextUrl.searchParams;
  const userId = q.get('u') ?? '';
  return (await isUnsubscribeToken(userId, q.get('t') ?? '', (await getAuthConfig()).authSecret)) ? userId : null;
}

const invalid = () => page(400, 'Link không hợp lệ', '<p>Bạn có thể tắt email nhắc trong <a href="/settings">Cài đặt</a>.</p>');

/** Asks first: mail scanners open links on their own, and must not unsubscribe anyone. */
export async function GET(request: NextRequest) {
  if (!(await userOf(request))) return invalid();
  return page(200, 'Ngừng nhận email nhắc?', '<p>Bạn sẽ không nhận email nhắc ôn bài và nhắc thanh toán nữa.</p><form method="post"><button>Ngừng nhận</button></form>');
}

/** The button above, and the one-click unsubscribe of mail apps (RFC 8058). */
export async function POST(request: NextRequest) {
  const userId = await userOf(request);
  if (!userId) return invalid();
  const db = await getD1Database();
  if (!db) return page(503, 'Chưa thực hiện được', '<p>Hãy thử lại sau ít phút.</p>');
  await setEmailReminders(db, userId, false);
  return page(200, 'Đã ngừng email nhắc', '<p>Bạn có thể bật lại bất cứ lúc nào trong <a href="/settings">Cài đặt</a>.</p>');
}
