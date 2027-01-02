import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rowsFromReader, validImages } from '../reading';

const say = (content: string) => ({ choices: [{ message: { content } }] });

test('reads fenced JSON, orders two blocks and keeps struck rows', () => {
  const rows = rowsFromReader(say('```json\n{"rows":[{"n":1,"w":"e4","b":"c5"},{"n":3,"w":"c3","b":"?","struck":true},{"n":2,"w":"Nf3","b":"d6"},{"n":4,"w":"","b":""}]}\n```'));
  assert.deepEqual(rows, [{ w: 'e4', b: 'c5' }, { w: 'Nf3', b: 'd6' }, { w: 'c3', b: '', struck: true }]);
});

test('a cut-off answer keeps its complete rows; nonsense is refused', () => {
  assert.deepEqual(rowsFromReader(say('{"rows":[{"n":1,"w":"e4","b":"c5"},{"n":2,"w":"Nf')), [{ w: 'e4', b: 'c5' }]);
  for (const bad of ['I cannot read this.', '{"rows":[]}', '{"rows":"x"}', '{"rows":[{"n":1,"w":"","b":""}]}', '']) assert.equal(rowsFromReader(say(bad)), null);
  assert.equal(rowsFromReader(null), null);
});

test('only one or two small pictures are accepted', () => {
  const img = 'data:image/jpeg;base64,/9j/4AAQ';
  assert.deepEqual(validImages({ images: [img] }), [img]);
  for (const bad of [null, {}, { images: [] }, { images: [img, img, img] }, { images: ['https://x.y/a.jpg'] }, { images: [`${img}${'A'.repeat(1_400_000)}`] }, { images: ['data:image/svg+xml;base64,AAAA'] }]) assert.equal(validImages(bad), null);
});
