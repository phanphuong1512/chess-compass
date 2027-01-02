import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hiddenFields, parsePlayerQuery } from '../chessResults';

test('a search is a FIDE ID, "Last, First", or a name with the family name first', () => {
  assert.deepEqual(parsePlayerQuery(' 12401137 '), { fideId: '12401137', lastName: '', firstName: '' });
  assert.deepEqual(parsePlayerQuery('Le, Quang Liem'), { fideId: '', lastName: 'Le', firstName: 'Quang Liem' });
  assert.deepEqual(parsePlayerQuery('Lê  Quang Liêm'), { fideId: '', lastName: 'Le', firstName: 'Quang Liem' });
  for (const bad of ['', 'a', '12', '<script>', 'a&b=c', 'x'.repeat(81), null, 5]) assert.equal(parsePlayerQuery(bad), null);
});

test('reads the hidden form fields', () => {
  assert.deepEqual(hiddenFields('<input type="hidden" name="__VIEWSTATE" id="x" value="a&#43;b/=" /><input type="hidden" name="other" value="1" />'), { __VIEWSTATE: 'a+b/=' });
});
