import test from 'node:test';
import assert from 'node:assert/strict';
import { signSession, verifySession, type AuthUser } from '../session';

const user: AuthUser = { id: 'google-123', email: 'player@example.com', name: 'Player' };
const secret = 'test-secret-that-is-long-enough-for-hs256-signing';

test('session round-trips with the same secret', async () => {
  const token = await signSession(user, secret);
  assert.deepEqual(await verifySession(token, secret), { ...user, picture: undefined });
});

test('session signed with another secret is rejected', async () => {
  const token = await signSession(user, 'some-other-secret-value-0123456789');
  assert.equal(await verifySession(token, secret), null);
});

test('no secret configured: signing throws and verification fails closed', async () => {
  await assert.rejects(() => signSession(user, ''), /AUTH_SECRET is not configured/);
  const token = await signSession(user, secret);
  assert.equal(await verifySession(token, ''), null);
});

test('tampered token is rejected', async () => {
  const token = await signSession(user, secret);
  const [h, p, s] = token.split('.');
  const forged = JSON.parse(Buffer.from(p, 'base64url').toString());
  forged.email = 'attacker@example.com';
  const tampered = [h, Buffer.from(JSON.stringify(forged)).toString('base64url'), s].join('.');
  assert.equal(await verifySession(tampered, secret), null);
});
