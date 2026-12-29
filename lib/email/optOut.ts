import type { D1DatabaseLike } from '@/lib/db/d1';

/** Signature for the unsubscribe link, so it works without signing in and only for its own user. */
export async function unsubscribeToken(userId: string, secret: string): Promise<string> {
  if (!secret) throw new Error('AUTH_SECRET is not configured');
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(`email-unsubscribe:${userId}`)));
  return Array.from(sig, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function isUnsubscribeToken(userId: string, token: string, secret: string): Promise<boolean> {
  if (!userId || !secret) return false;
  const expected = await unsubscribeToken(userId, secret);
  if (token.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < token.length; i++) diff |= token.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}

export async function setEmailReminders(db: D1DatabaseLike, userId: string, on: boolean): Promise<void> {
  await db.prepare('UPDATE users SET email_opt_out = ? WHERE id = ?').bind(on ? 0 : 1, userId).run();
}

export async function emailRemindersOn(db: D1DatabaseLike, userId: string): Promise<boolean> {
  const row = await db.prepare('SELECT email_opt_out AS off FROM users WHERE id = ?').bind(userId).first<{ off: number }>();
  return !row?.off;
}
