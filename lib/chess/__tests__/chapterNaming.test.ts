import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nameChapters, type NamedPly } from '../chapterNaming';

const OPTS = { fallback: 'Other lines', other: 'Other lines', minLines: 5, chapterPly: 16 };
const many = (name: string, n: number): NamedPly[][] => Array.from({ length: n }, () => [{ ply: 3, name }]);

test('a lone chapter under the minimum joins Other lines', () => {
  const paths = [
    ...many('Sicilian Defense: Najdorf Variation', 8),
    ...many('Sicilian Defense: Dragon Variation', 6),
    ...many('Modern Defense', 2),
  ];
  const names = nameChapters(paths, OPTS);
  assert.equal(names.filter((n) => n === 'Other lines').length, 2);
  assert.ok(!names.includes('Modern Defense'));
});

test('a stray transposition does not make a one-family course look mixed', () => {
  const paths = [
    ...many('Sicilian Defense: Najdorf Variation', 8),
    ...many('Sicilian Defense: Dragon Variation', 6),
    ...many('Sicilian Defense', 6),
    ...many('Modern Defense', 2),
  ];
  const names = nameChapters(paths, OPTS);
  // The bare family name beside its own variations is "other lines" of a one-family course.
  assert.ok(!names.includes('Sicilian Defense'));
  assert.equal(names.filter((n) => n === 'Other lines').length, 8);
});

test('two real families keep their bare names apart', () => {
  const paths = [
    ...many('Slav Defense: Czech Variation', 6),
    ...many('Slav Defense', 5),
    ...many("Queen's Gambit Declined: Orthodox Defense", 6),
  ];
  const names = nameChapters(paths, OPTS);
  assert.ok(names.includes('Slav Defense'));
});
