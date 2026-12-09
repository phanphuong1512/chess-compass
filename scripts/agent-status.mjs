#!/usr/bin/env node
// Shows the state a coding agent needs before it starts work, on any machine:
// branch vs origin, uncommitted files, active OpenSpec changes with progress and
// their latest handoff note, and code commits that no OpenSpec change describes.
// Read-only. No dependencies. Run: node scripts/agent-status.mjs
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const git = (...args) => {
  try {
    return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
};

const out = [];
const say = (line = '') => out.push(line);

// 1. Git position
const branch = git('rev-parse', '--abbrev-ref', 'HEAD') || '(unknown)';
const head = git('rev-parse', '--short', 'HEAD');
git('fetch', '--quiet', 'origin', 'main');
const counts = git('rev-list', '--left-right', '--count', 'HEAD...origin/main').split(/\s+/);
const ahead = Number(counts[0] || 0);
const behind = Number(counts[1] || 0);
say('## Git');
say(`Branch ${branch} @ ${head} · ahead ${ahead} · behind origin/main ${behind}`);
if (behind > 0) say('⚠ Behind origin/main: run `git pull --rebase` before editing.');
const dirty = git('status', '--porcelain');
say(dirty ? `⚠ Uncommitted changes (${dirty.split('\n').length} files) on this machine:\n${dirty}` : 'Working tree clean.');
say();

// 2. Active OpenSpec changes
const changesDir = join(root, 'openspec', 'changes');
const active = existsSync(changesDir)
  ? readdirSync(changesDir).filter((n) => n !== 'archive' && statSync(join(changesDir, n)).isDirectory())
  : [];
say('## Active OpenSpec changes');
if (active.length === 0) say('None. Start new work with a change (see AGENTS.md §4).');
for (const id of active) {
  const tasksPath = join(changesDir, id, 'tasks.md');
  const tasks = existsSync(tasksPath) ? readFileSync(tasksPath, 'utf8') : '';
  const done = (tasks.match(/^- \[x\]/gim) || []).length;
  const todo = (tasks.match(/^- \[ \]/gm) || []).length;
  say(`- ${id}: ${done} done, ${todo} open`);
  const notesAt = tasks.search(/^## Notes/m);
  if (notesAt >= 0) {
    const notes = tasks.slice(notesAt).split('\n').slice(1).filter((l) => l.trim());
    const last = notes.slice(-3);
    if (last.length) say(`    last notes:\n${last.map((l) => `      ${l}`).join('\n')}`);
  }
}
say();

// 3. Code that no change describes (commits not yet on origin/main)
const range = ahead > 0 ? 'origin/main..HEAD' : 'HEAD~10..HEAD';
const commits = git('log', '--format=%h %s', range).split('\n').filter(Boolean);
const unspecced = [];
for (const c of commits) {
  const sha = c.split(' ')[0];
  const files = git('show', '--name-only', '--format=', sha).split('\n').filter(Boolean);
  const codeTouched = files.some((f) => /^(app|lib|components)\//.test(f));
  const specTouched = files.some((f) => f.startsWith('openspec/'));
  if (codeTouched && !specTouched) unspecced.push(c);
}
say('## Code commits without an OpenSpec change');
if (unspecced.length === 0) say('None in this range.');
else {
  say('⚠ These change app/, lib/ or components/ but touch nothing under openspec/:');
  for (const c of unspecced) say(`  ${c}`);
  say('  Write a short change for them, or say in the handoff why not.');
}

console.log(out.join('\n'));
