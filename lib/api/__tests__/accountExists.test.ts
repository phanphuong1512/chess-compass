import test from 'node:test';
import assert from 'node:assert/strict';
import { checkAccountExists } from '../accountExists';

const respond = (status: number) => (async () => new Response('{}', { status })) as unknown as typeof fetch;

test('profile found, missing, closed, rate limited, offline', async () => {
  assert.equal(await checkAccountExists('chesscom', 'hikaru', respond(200)), 'ok');
  assert.equal(await checkAccountExists('lichess', 'nobody', respond(404)), 'missing');
  assert.equal(await checkAccountExists('chesscom', 'gone', respond(410)), 'missing');
  assert.equal(await checkAccountExists('lichess', 'x', respond(429)), 'unknown');
  const offline = (async () => {
    throw new Error('offline');
  }) as unknown as typeof fetch;
  assert.equal(await checkAccountExists('chesscom', 'x', offline), 'unknown');
});

test('asks the public profile endpoint of each platform', async () => {
  const urls: string[] = [];
  const spy = (async (url: string) => {
    urls.push(url);
    return new Response('{}', { status: 200 });
  }) as unknown as typeof fetch;
  await checkAccountExists('chesscom', ' PhanPhuong ', spy);
  await checkAccountExists('lichess', 'DrNykterstein', spy);
  assert.deepEqual(urls, ['https://api.chess.com/pub/player/phanphuong', 'https://lichess.org/api/user/drnykterstein']);
});
