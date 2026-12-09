import test from 'node:test';
import assert from 'node:assert/strict';
import { chessComRequestInit } from '../chesscom';
import { lichessRequestHeaders } from '../lichess';

test('chessComRequestInit omits User-Agent in browser environments', () => {
  assert.equal(chessComRequestInit(true), undefined);
});

test('chessComRequestInit includes User-Agent on the server', () => {
  const init = chessComRequestInit(false);
  assert.ok(init);
  const headers = init.headers as Record<string, string>;
  assert.match(headers['User-Agent'], /^ChessCompass\/1\.0/);
});

test('lichessRequestHeaders omits User-Agent in browser environments and preserves extra headers', () => {
  assert.deepEqual(
    lichessRequestHeaders({ Accept: 'application/x-ndjson' }, true),
    { Accept: 'application/x-ndjson' }
  );
  assert.deepEqual(
    lichessRequestHeaders({ Accept: 'application/x-ndjson', Authorization: 'Bearer secret' }, true),
    { Accept: 'application/x-ndjson', Authorization: 'Bearer secret' }
  );
});

test('lichessRequestHeaders includes User-Agent on the server and preserves extra headers', () => {
  assert.deepEqual(
    lichessRequestHeaders({ Accept: 'application/x-ndjson' }, false),
    { Accept: 'application/x-ndjson', 'User-Agent': 'ChessCompass/1.0' }
  );
});
