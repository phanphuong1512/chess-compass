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

import { readFileSync, existsSync } from 'node:fs';
import { MOTION_STYLES, PIECE_SETS, motionStyleById, pieceSetById, pieceSetCss, pieceUrl } from '../prefs';

test('piece sets: unique ids, every image on disk, generated CSS up to date', () => {
  assert.equal(new Set(PIECE_SETS.map((p) => p.id)).size, PIECE_SETS.length);
  assert.equal(pieceSetById('nope').id, 'cburnett');
  assert.equal(pieceUrl('cburnett', 'w', 'K'), null);
  for (const set of PIECE_SETS.slice(1)) {
    for (const c of ['w', 'b'] as const) {
      for (const r of ['P', 'N', 'B', 'R', 'Q', 'K'] as const) {
        assert.ok(existsSync(`public${pieceUrl(set.id, c, r)}`), `${set.id} ${c}${r}`);
      }
    }
  }
  const css = readFileSync('app/pieces.css', 'utf8');
  assert.ok(css.endsWith(pieceSetCss()), 'run npx tsx scripts/build-piece-css.ts');
});

test('motion styles: unique ids, default is medium, unknown falls back', () => {
  assert.equal(new Set(MOTION_STYLES.map((m) => m.id)).size, MOTION_STYLES.length);
  assert.equal(motionStyleById(null).id, 'medium');
  assert.equal(motionStyleById('bounce').effect, 'bounce');
  assert.equal(motionStyleById('none').durationMs, 0);
});
