/**
 * Per-repertoire choices for the chapters panel, kept in this browser: custom names, sibling order,
 * the side a branch is trained from, and chapter folders the user groups top-level branches into.
 */

export type Side = 'white' | 'black';

export interface ChapterFolder {
  id: string;
  name: string;
}

export interface TreePrefs {
  /** Row key → custom name. */
  names: Record<string, string>;
  /** Container key → row keys in the user's order. */
  order: Record<string, string[]>;
  /** Row key → side, only when it differs from the repertoire's. */
  side: Record<string, Side>;
  folders: ChapterFolder[];
  /** Top-level row key → folder id. */
  folderOf: Record<string, string>;
}

export const ROOT_KEY = 'root';
export const folderKey = (id: string) => `folder:${id}`;
export const emptyTreePrefs = (): TreePrefs => ({ names: {}, order: {}, side: {}, folders: [], folderOf: {} });

const storageKey = (repertoireId: string) => `cc_sidebar_prefs:${repertoireId}`;

interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

function stringRecord(v: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (isRecord(v)) for (const [k, s] of Object.entries(v)) if (typeof s === 'string') out[k] = s;
  return out;
}

/** Reads saved prefs, dropping anything malformed. */
export function parseTreePrefs(raw: string | null): TreePrefs {
  const prefs = emptyTreePrefs();
  if (!raw) return prefs;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return prefs;
  }
  if (!isRecord(data)) return prefs;
  prefs.names = stringRecord(data.names);
  prefs.folderOf = stringRecord(data.folderOf);
  if (isRecord(data.order)) {
    for (const [k, v] of Object.entries(data.order)) {
      if (Array.isArray(v)) prefs.order[k] = v.filter((x): x is string => typeof x === 'string');
    }
  }
  for (const [k, v] of Object.entries(stringRecord(data.side))) if (v === 'white' || v === 'black') prefs.side[k] = v;
  if (Array.isArray(data.folders)) {
    for (const f of data.folders) {
      if (isRecord(f) && typeof f.id === 'string' && typeof f.name === 'string') prefs.folders.push({ id: f.id, name: f.name });
    }
  }
  const ids = new Set(prefs.folders.map((f) => f.id));
  for (const [k, id] of Object.entries(prefs.folderOf)) if (!ids.has(id)) delete prefs.folderOf[k];
  return prefs;
}

export function loadTreePrefs(store: KeyValueStore, repertoireId: string): TreePrefs {
  try {
    return parseTreePrefs(store.getItem(storageKey(repertoireId)));
  } catch {
    return emptyTreePrefs();
  }
}

export function saveTreePrefs(store: KeyValueStore, repertoireId: string, prefs: TreePrefs): void {
  try {
    store.setItem(storageKey(repertoireId), JSON.stringify(prefs));
  } catch {
    // Storage full or blocked: the panel still works for this visit.
  }
}

/** Items in the saved order; items the order does not know keep their natural order, after the known ones. */
export function applySiblingOrder<T extends { key: string }>(items: T[], order: string[] | undefined): T[] {
  if (!order || order.length === 0) return items;
  const rank = new Map(order.map((k, i) => [k, i]));
  return items
    .map((item, i) => ({ item, i, r: rank.get(item.key) }))
    .sort((a, b) => {
      if (a.r !== undefined && b.r !== undefined) return a.r - b.r;
      if (a.r !== undefined) return -1;
      if (b.r !== undefined) return 1;
      return a.i - b.i;
    })
    .map((x) => x.item);
}

/** Moves `id` to where `target` is (dropping onto a row puts the dragged row in its place). */
export function moveSibling(keys: string[], id: string, target: string): string[] {
  const from = keys.indexOf(id);
  const to = keys.indexOf(target);
  if (from < 0 || to < 0 || from === to) return keys;
  const next = keys.filter((k) => k !== id);
  next.splice(to, 0, id);
  return next;
}

/** Adds an empty folder at the top of the panel. */
export function addFolder(prefs: TreePrefs, id: string, name: string): TreePrefs {
  const order = prefs.order[ROOT_KEY];
  return {
    ...prefs,
    folders: [...prefs.folders, { id, name: name.slice(0, 60) }],
    order: order ? { ...prefs.order, [ROOT_KEY]: [folderKey(id), ...order] } : prefs.order,
  };
}

export function renameFolder(prefs: TreePrefs, id: string, name: string): TreePrefs {
  const trimmed = name.trim().slice(0, 60);
  if (!trimmed) return prefs;
  return { ...prefs, folders: prefs.folders.map((f) => (f.id === id ? { ...f, name: trimmed } : f)) };
}

/** Removes a folder; its branches go back to the top level (no moves are deleted). */
export function removeFolder(prefs: TreePrefs, id: string): TreePrefs {
  const folderOf = { ...prefs.folderOf };
  for (const [k, f] of Object.entries(folderOf)) if (f === id) delete folderOf[k];
  const order = { ...prefs.order };
  delete order[folderKey(id)];
  if (order[ROOT_KEY]) order[ROOT_KEY] = order[ROOT_KEY].filter((k) => k !== folderKey(id));
  return { ...prefs, folders: prefs.folders.filter((f) => f.id !== id), folderOf, order };
}

/** Puts a top-level branch in a folder (null = back to the top level), at the end of it. */
export function moveToFolder(prefs: TreePrefs, key: string, folderId: string | null): TreePrefs {
  const folderOf = { ...prefs.folderOf };
  const order = { ...prefs.order };
  const prev = folderOf[key];
  if (prev && order[folderKey(prev)]) order[folderKey(prev)] = order[folderKey(prev)].filter((k) => k !== key);
  if (folderId) {
    folderOf[key] = folderId;
    const list = (order[folderKey(folderId)] ?? []).filter((k) => k !== key);
    order[folderKey(folderId)] = [...list, key];
  } else {
    delete folderOf[key];
  }
  return { ...prefs, folderOf, order };
}
