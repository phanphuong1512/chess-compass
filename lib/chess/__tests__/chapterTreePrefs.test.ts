import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  addFolder,
  applySiblingOrder,
  emptyTreePrefs,
  folderKey,
  moveSibling,
  moveToFolder,
  parseTreePrefs,
  removeFolder,
  renameFolder,
} from '../chapterTreePrefs';

test('parseTreePrefs drops malformed data and folders that do not exist', () => {
  assert.deepEqual(parseTreePrefs(null), emptyTreePrefs());
  assert.deepEqual(parseTreePrefs('not json'), emptyTreePrefs());
  const p = parseTreePrefs(
    JSON.stringify({ names: { a: 'A', b: 3 }, side: { a: 'black', b: 'red' }, folders: [{ id: 'f', name: 'F' }, { id: 2 }], folderOf: { a: 'f', b: 'gone' } })
  );
  assert.deepEqual(p.names, { a: 'A' });
  assert.deepEqual(p.side, { a: 'black' });
  assert.deepEqual(p.folders, [{ id: 'f', name: 'F' }]);
  assert.deepEqual(p.folderOf, { a: 'f' });
});

test('applySiblingOrder keeps known keys in order and new ones after', () => {
  const items = ['a', 'b', 'c', 'd'].map((key) => ({ key }));
  assert.deepEqual(applySiblingOrder(items, ['c', 'a']).map((x) => x.key), ['c', 'a', 'b', 'd']);
  assert.deepEqual(applySiblingOrder(items, undefined).map((x) => x.key), ['a', 'b', 'c', 'd']);
});

test('moveSibling puts the dragged key in the target place', () => {
  assert.deepEqual(moveSibling(['a', 'b', 'c'], 'a', 'c'), ['b', 'c', 'a']);
  assert.deepEqual(moveSibling(['a', 'b', 'c'], 'c', 'a'), ['c', 'a', 'b']);
  assert.deepEqual(moveSibling(['a', 'b'], 'x', 'a'), ['a', 'b']);
});

test('folders: add, move a branch in and out, rename, remove', () => {
  let p = addFolder(emptyTreePrefs(), 'f1', 'Sharp lines');
  assert.equal(p.folders[0].name, 'Sharp lines');
  p = moveToFolder(p, 'root::x', 'f1');
  assert.equal(p.folderOf['root::x'], 'f1');
  assert.deepEqual(p.order[folderKey('f1')], ['root::x']);
  p = renameFolder(p, 'f1', '  Quiet  ');
  assert.equal(p.folders[0].name, 'Quiet');
  assert.equal(renameFolder(p, 'f1', '   ').folders[0].name, 'Quiet');
  const out = moveToFolder(p, 'root::x', null);
  assert.equal(out.folderOf['root::x'], undefined);
  assert.deepEqual(out.order[folderKey('f1')], []);
  const gone = removeFolder(p, 'f1');
  assert.equal(gone.folders.length, 0);
  assert.deepEqual(gone.folderOf, {});
});
