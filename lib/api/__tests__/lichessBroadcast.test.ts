import test from 'node:test';
import assert from 'node:assert/strict';
import { eventNameOf, fetchBroadcastPgn, parseBroadcastUrl } from '../lichessBroadcast';

test('parseBroadcastUrl reads tournament and round links', () => {
  assert.deepEqual(parseBroadcastUrl('https://lichess.org/broadcast/tata-steel-2026/ABCdef12'), { kind: 'tour', id: 'ABCdef12' });
  assert.deepEqual(parseBroadcastUrl('lichess.org/broadcast/tata-steel-2026/round-3/XyZ12345'), { kind: 'round', id: 'XyZ12345' });
  assert.deepEqual(parseBroadcastUrl('https://lichess.org/broadcast/tata-steel-2026/round-3/XyZ12345/abcd1234'), { kind: 'round', id: 'XyZ12345' });
  assert.deepEqual(parseBroadcastUrl('ABCdef12'), { kind: 'tour', id: 'ABCdef12' });
  assert.equal(parseBroadcastUrl('https://example.com/broadcast/x/ABCdef12'), null);
  assert.equal(parseBroadcastUrl('https://lichess.org/study/ABCdef12'), null);
  assert.equal(parseBroadcastUrl('not a link'), null);
});

test('eventNameOf reads the first Event tag', () => {
  assert.equal(eventNameOf('[Event "Tata Steel | Round 3"]\n[Site "?"]'), 'Tata Steel | Round 3');
  assert.equal(eventNameOf('1. e4 *'), null);
});

test('fetchBroadcastPgn resolves a round to its tournament', async () => {
  const asked: string[] = [];
  const fake = async (url: string) => {
    asked.push(url);
    if (url.endsWith('/-/-/XyZ12345')) return { ok: true, status: 200, json: async () => ({ tour: { id: 'TOUR0001' } }), text: async () => '' };
    return { ok: true, status: 200, json: async () => ({}), text: async () => '[Event "E"]\n\n1. e4 1-0' };
  };
  const pgn = await fetchBroadcastPgn({ kind: 'round', id: 'XyZ12345' }, fake);
  assert.equal(pgn, '[Event "E"]\n\n1. e4 1-0');
  assert.deepEqual(asked, ['https://lichess.org/api/broadcast/-/-/XyZ12345', 'https://lichess.org/api/broadcast/TOUR0001.pgn']);
});
