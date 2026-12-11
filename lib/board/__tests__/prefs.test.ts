import test from 'node:test';
import assert from 'node:assert/strict';
import { BOARD_THEMES, boardThemeById, boardThemeScript, parseCoords } from '../prefs';

test('board themes have unique ids and hex colours', () => {
  assert.equal(new Set(BOARD_THEMES.map((t) => t.id)).size, BOARD_THEMES.length);
  for (const t of BOARD_THEMES) {
    assert.match(t.light, /^#[0-9a-f]{6}$/);
    assert.match(t.dark, /^#[0-9a-f]{6}$/);
  }
});

test('unknown theme ids fall back to the default', () => {
  assert.equal(boardThemeById('nope').id, 'default');
  assert.equal(boardThemeById(null).id, 'default');
  assert.equal(boardThemeById('green').id, 'green');
});

test('coordinates are on unless stored as "0"', () => {
  assert.equal(parseCoords(null), true);
  assert.equal(parseCoords('1'), true);
  assert.equal(parseCoords('0'), false);
});

test('head script applies a stored theme and is valid JS', () => {
  const props: Record<string, string> = {};
  const g = globalThis as unknown as Record<string, unknown>;
  const prev = { document: g.document, localStorage: g.localStorage };
  g.document = { documentElement: { style: { setProperty: (k: string, v: string) => (props[k] = v) } } };
  g.localStorage = { getItem: () => 'green' };
  try {
    new Function(boardThemeScript())();
  } finally {
    g.document = prev.document;
    g.localStorage = prev.localStorage;
  }
  assert.deepEqual(props, { '--board-light': '#eeeed2', '--board-dark': '#769656' });
});
