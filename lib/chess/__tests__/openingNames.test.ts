import test from 'node:test';
import assert from 'node:assert/strict';
import eco from '../ecoEncyclopedia.json';
import { CANONICAL_OPENING_LINES } from '../openings';

const family = (name: string) => name.split(':')[0].trim();

test('hand-written opening lines use the ECO family names, so a family is never split in two', () => {
  const families = new Set(eco.names.map((x) => family(String(x[1]))));
  const off = CANONICAL_OPENING_LINES.map((l) => l.name).filter((n) => !families.has(family(n)));
  assert.deepEqual(off, []);
});
