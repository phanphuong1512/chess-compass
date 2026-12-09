import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { vi } from '../vi';
import { interpolate, translate, plural, translator } from '../index';

const ROOTS = ['app', 'components', 'lib'];

function files(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === '__tests__') continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...files(p));
    else if (/\.(ts|tsx)$/.test(name) && !/i18n[\/]vi[-.]/.test(p)) out.push(p);
  }
  return out;
}

/** Literal keys passed to t(), tp(), tr(), plural(…) or marked with tk(). */
export function usedKeys(): Map<string, string> {
  const keys = new Map<string, string>();
  const lit = `'((?:[^'\\\\]|\\\\.)*)'|"((?:[^"\\\\]|\\\\.)*)"`;
  const single = new RegExp(`(?:\\b(?:t|tr|tk|LocalizedError)\\(|\\btranslate\\(\\s*\\w+\\s*,|\\berrorText\\([^,]+,[^,]+,)\\s*(?:${lit})`, 'g');
  const pair = new RegExp(`\\b(?:tp\\([^,]+,|plural\\(\\s*\\w+\\s*,[^,]+,|pageMetadata\\()\\s*(?:${lit})\\s*,\\s*(?:${lit})`, 'g');
  const unescape = (s: string) => s.replace(/\\(.)/g, (_, c: string) => (c === 'n' ? '\n' : c));
  for (const f of ROOTS.flatMap(files)) {
    const src = readFileSync(f, 'utf8');
    for (const m of src.matchAll(single)) keys.set(unescape(m[1] ?? m[2]), f);
    for (const m of src.matchAll(pair)) {
      keys.set(unescape(m[1] ?? m[2]), f);
      keys.set(unescape(m[3] ?? m[4]), f);
    }
  }
  return keys;
}

test('every literal UI key has a Vietnamese translation', () => {
  const missing = [...usedKeys()].filter(([k]) => !(k in vi)).map(([k, f]) => `${f}: ${k}`);
  assert.deepEqual(missing, []);
});

test('Vietnamese entries keep the placeholders of their key', () => {
  const bad = Object.entries(vi).filter(([k, v]) => {
    const ph = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');
    return ph(k) !== ph(v);
  });
  assert.deepEqual(bad.map(([k]) => k), []);
});

test('translate falls back to English and fills placeholders', () => {
  assert.equal(translate('en', 'Hello {name}', { name: 'A' }), 'Hello A');
  assert.equal(translate('vi', 'Language'), 'Ngôn ngữ');
  assert.equal(translate('vi', 'no such key {n}', { n: 2 }), 'no such key 2');
  assert.equal(interpolate('{a}{b}', { a: 1 }), '1{b}');
  assert.equal(plural(translator('en'), 1, '{n} game', '{n} games'), '1 game');
  assert.equal(plural(translator('en'), 3, '{n} game', '{n} games'), '3 games');
});
