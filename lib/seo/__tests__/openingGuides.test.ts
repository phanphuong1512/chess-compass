import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { Chess } from 'chess.js';
import { loadAllCourses } from '../../chess/libraryCourses';
import { numbered, readCoursePgn } from '../coursePgn';
import { GUIDE_NAME_VI } from '../guideNames';
import { clip, courseIdeas, guideFiles, guidePath, slugify } from '../openingGuides';
import { PRIVATE_PAGES, PUBLIC_PAGES } from '../site';

test('readCoursePgn keeps the main line and the moves that lead to each comment', () => {
  const [g] = readCoursePgn('[Event "X"]\n\n1. d4 Nf6 2. Bf4 { a } (2. Nc3 { b } 2... d5 (2... g6 3. e4 { c }) 3. Bf4) 2... e6 { d } *');
  assert.deepEqual(g.main, ['d4', 'Nf6', 'Bf4', 'e6']);
  assert.deepEqual(g.ideas.map((i) => `${numbered(i.path)}=${i.text}`), ['1.d4 Nf6 2.Bf4=a', '1.d4 Nf6 2.Nc3=b', '1.d4 Nf6 2.Nc3 g6 3.e4=c', '1.d4 Nf6 2.Bf4 e6=d']);
});

test('every move shown on a guide is legal and every idea is translated', async () => {
  for (const c of await loadAllCourses()) {
    for (const g of readCoursePgn(c.pgn)) {
      for (const line of [g.main, ...g.ideas.map((i) => i.path)]) {
        const chess = new Chess();
        for (const san of line) assert.doesNotThrow(() => chess.move(san), `${c.id} ${g.name}: ${numbered(line)}`);
      }
    }
    const en = courseIdeas(c.pgn, 'en');
    courseIdeas(c.pgn, 'vi').forEach((i, n) => assert.notEqual(i.text, en[n].text, `${c.id}: ${i.text}`));
  }
});

test('one page per course and language, with its own address, title and working links', async () => {
  const all = await loadAllCourses();
  assert.deepEqual(all.map((c) => c.id).sort(), Object.keys(GUIDE_NAME_VI).sort());
  const files = guideFiles(all);
  assert.equal(files.size, all.length * 2 + 3);
  const titles = new Set<string>();
  for (const [name, body] of files) {
    if (!name.endsWith('.html')) continue;
    const title = /<title>(.*?)<\/title>/.exec(body)![1].replace(/&amp;/g, '&');
    titles.add(title);
    assert.ok(title.length <= 60, `${name}: results cut off "${title}"`);
    assert.ok(body.includes(`<link rel="canonical" href="https://chesscompass.app/${name.slice(0, -5)}">`), name);
    for (const m of body.matchAll(/href="(\/(?:khai-cuoc|openings)[^"]*)"/g)) assert.ok(files.has(`${m[1].slice(1)}.html`), `${name} → ${m[1]}`);
    for (const m of body.matchAll(/application\/ld\+json">(.*?)<\/script>/g)) JSON.parse(m[1]);
  }
  assert.equal(titles.size, all.length * 2 + 2);
  const sicilian = all.find((c) => c.id === 'course_sicilian_classical')!;
  assert.equal(guidePath(sicilian, 'vi'), '/khai-cuoc/phong-thu-sicilian');
});

test('sitemap pages exist and none is private', () => {
  for (const p of [...PUBLIC_PAGES, ...PRIVATE_PAGES]) {
    assert.ok([`app/(workspace)${p}/page.tsx`, `app${p}/page.tsx`].some((f) => existsSync(f)), p);
  }
  assert.equal(PUBLIC_PAGES.filter((p) => (PRIVATE_PAGES as readonly string[]).includes(p)).length, 0);
});

test('slugify and clip', () => {
  assert.equal(slugify("Gambit Đan Mạch / King's"), 'gambit-dan-mach-kings');
  assert.equal(clip('one two three', 9), 'one two…');
});
