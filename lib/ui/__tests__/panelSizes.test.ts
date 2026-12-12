import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PANEL_DEFAULTS, clampPanel, parsePanelSizes } from '../panelSizes';

test('panel sizes are clamped and malformed data falls back to defaults', () => {
  assert.equal(clampPanel('left', 10), 200);
  assert.equal(clampPanel('right', 9999), 640);
  assert.deepEqual(parsePanelSizes(null), PANEL_DEFAULTS);
  assert.deepEqual(parsePanelSizes('x'), PANEL_DEFAULTS);
  assert.deepEqual(parsePanelSizes('{"left":300,"right":"wide","dock":5}'), { left: 300, right: 430, dock: 120 });
});
