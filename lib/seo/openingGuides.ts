import { readFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import type { Locale } from '@/lib/i18n';
import type { LibraryCourse } from '@/lib/chess/libraryCourses';
import { difficultyOf, librarySections, type LibrarySectionId } from '@/lib/chess/library/access';
import { courseText, localizeComment, TRANSPOSITION_NOTE } from '@/lib/chess/library/localize';
import { OTHER_LINES } from '@/lib/chess/chapterTree';
import { numbered, readCoursePgn, type PgnIdea } from './coursePgn';
import { GUIDE_NAME_VI } from './guideNames';
import { GUIDE_ROOT, ORGANIZATION, PUBLIC_PAGES, SITE_URL } from './site';

/**
 * Opening guides for search engines: one plain HTML page per library course and language, written into public/ at
 * build time (scripts/seo/build.ts). They are static assets, so a visit never starts the Worker, and everything on
 * them comes from the course itself.
 */
export type Course = LibraryCourse & { pgn: string };

const other = (l: Locale): Locale => (l === 'vi' ? 'en' : 'vi');
const MAX_IDEAS = 14;
const MAX_MAIN_PLIES = 16;

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f']/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function guideName(c: Pick<Course, 'id' | 'title'>, l: Locale): string {
  return l === 'vi' ? GUIDE_NAME_VI[c.id] ?? c.title : c.title;
}

export function guidePath(c: Pick<Course, 'id' | 'title'>, l: Locale): string {
  return `${GUIDE_ROOT[l]}/${slugify(guideName(c, l))}`;
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** JSON-LD inside <script>: "<" must not be able to close the tag. */
const jsonLd = (v: unknown) => `<script type="application/ld+json">${JSON.stringify(v).replace(/</g, '\\u003c')}</script>`;

/** Cut at a word, for the meta description. */
export function clip(s: string, max = 155): string {
  if (s.length <= max) return s;
  return `${s.slice(0, max - 1).replace(/\s+\S*$/, '').replace(/[,;:.]$/, '')}…`;
}

/** Results cut a title off at about 60 characters, so the longest ending that fits is used. */
const MAX_TITLE = 60;
const BRAND = ' · Chess Compass';
export function guideTitle(name: string, l: Locale): string {
  const all = T[l].titles.map((end) => `${name}: ${end}`);
  return all.find((t) => t.length <= MAX_TITLE) ?? name;
}

const T = {
  vi: {
    index: 'Khai cuộc cờ vua', indexTitle: 'Khai cuộc cờ vua: cách chơi và các biến chính',
    indexLead: (n: number, lines: string) => `${n} khai cuộc với ${lines} nhánh lấy từ ván đấu của kiện tướng. Mỗi bài có ý tưởng chính, thế cờ và các biến cần biết.`,
    titles: ['cách chơi và các biến chính', 'cách chơi'],
    start: 'Bắt đầu bằng', side: { white: 'Bạn cầm Trắng', black: 'Bạn cầm Đen' },
    level: { beginner: 'Cơ bản', intermediate: 'Trung bình', advanced: 'Nâng cao' },
    learn: (n: string) => `Học ${n} nhánh từ ván kiện tướng, có ý tưởng sau từng nước.`,
    lines: 'nhánh để học', games: 'ván kiện tướng', depth: 'nước, nhánh sâu nhất',
    plan: 'Kế hoạch chính', ideas: 'Ý tưởng sau từng nước đi', chapters: 'Các biến chính', chapterLines: 'nhánh', otherLines: 'Các nhánh khác',
    cta: 'Học trên bàn cờ', ctaNote: 'Đi từng nước cùng huấn luyện viên và được nhắc ôn trước khi quên. Bắt đầu miễn phí.',
    more: 'Khai cuộc liên quan', home: 'Mở Chess Compass', switch: 'English', board: 'Thế cờ sau',
    source: 'Các nhánh được chọn theo tần suất trong cơ sở dữ liệu ván kiện tướng của Lichess.',
    sections: { popular: '', 'white-e4': 'Cho Trắng: 1.e4', 'white-other': 'Cho Trắng: 1.d4 và nước khác', 'black-e4': 'Cho Đen: chống 1.e4', 'black-other': 'Cho Đen: chống 1.d4 và nước khác' },
  },
  en: {
    index: 'Chess openings', indexTitle: 'Chess openings: main lines, ideas and plans',
    indexLead: (n: number, lines: string) => `${n} openings with ${lines} lines taken from master games. Each guide has the main ideas, the position and the variations to know.`,
    titles: ['main lines, ideas and plans', 'main lines'],
    start: 'Starts with', side: { white: 'You play White', black: 'You play Black' },
    level: { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' },
    learn: (n: string) => `Learn ${n} lines from master games, with the idea behind each move.`,
    lines: 'lines to learn', games: 'master games', depth: 'moves in the deepest line',
    plan: 'The main plan', ideas: 'The idea behind each move', chapters: 'Main variations', chapterLines: 'lines', otherLines: 'Other lines',
    cta: 'Learn it on the board', ctaNote: 'Play every move with a coach, and review it before you forget. Free to start.',
    more: 'Related openings', home: 'Open Chess Compass', switch: 'Tiếng Việt', board: 'Position after',
    source: 'Lines are chosen by how often they appear in the Lichess masters database.',
    sections: { popular: '', 'white-e4': 'For White: 1.e4', 'white-other': 'For White: 1.d4 and others', 'black-e4': 'For Black: against 1.e4', 'black-other': 'For Black: against 1.d4 and others' },
  },
} satisfies Record<Locale, unknown>;

/** Inlined so the logo follows the page's theme; as an <img> it would follow the system's. */
const LOGO = readFileSync('public/icon.svg', 'utf8')
  .replace(/<\?xml[^>]*>|<style>[^<]*<\/style>/g, '')
  .replace('<svg', '<svg class="logo" aria-hidden="true"');

const num = (n: number, l: Locale) => n.toLocaleString(l === 'vi' ? 'vi-VN' : 'en-US');

const DARK_SQUARES = Array.from({ length: 64 }, (_, i) => [i % 8, i >> 3])
  .filter(([x, y]) => (x + y) % 2 === 1)
  .map(([x, y]) => `M${x} ${y}h1v1h-1z`)
  .join('');

/** The board after `moves` as inline SVG, from the learner's side. */
function board(moves: string[], color: Course['color'], label: string): string {
  const chess = new Chess();
  let last: string[] = [];
  for (const san of moves) {
    const m = chess.move(san);
    last = [m.from, m.to];
  }
  const at = (f: number, r: number) => (color === 'white' ? [f, r] : [7 - f, 7 - r]);
  const cells = last.map((sq) => {
    const [x, y] = at(sq.charCodeAt(0) - 97, 8 - Number(sq[1]));
    return `<rect x="${x}" y="${y}" width="1" height="1" fill="#b9c651"/>`;
  });
  chess.board().forEach((row, r) =>
    row.forEach((piece, f) => {
      const [x, y] = at(f, r);
      if (piece) cells.push(`<image href="/pieces/merida/${piece.color}${piece.type.toUpperCase()}.svg" x="${x}" y="${y}" width="1" height="1"/>`);
    })
  );
  return `<svg class="board" viewBox="0 0 8 8" role="img" aria-label="${esc(label)}"><path fill="#e7e7cc" d="M0 0h8v8H0z"/><path fill="#739354" d="${DARK_SQUARES}"/>${cells.join('')}</svg>`;
}

/** Distinct written ideas of a course, shortest move paths first, in the page's language. */
export function courseIdeas(pgn: string, l: Locale): PgnIdea[] {
  const seen = new Set<string>();
  return readCoursePgn(pgn)
    .flatMap((g) => g.ideas)
    .map((i) => ({ path: i.path, text: i.text.replace(TRANSPOSITION_NOTE, '').trim() }))
    .filter((i) => i.text && i.path.length > 0 && !seen.has(i.text) && !!seen.add(i.text))
    .sort((a, b) => a.path.length - b.path.length)
    .slice(0, MAX_IDEAS)
    .map((i) => ({ path: i.path, text: localizeComment(i.text, l) ?? i.text }));
}

const CSS = `@font-face{font-family:BVP;font-weight:400;font-display:swap;src:url(/fonts/bvp-400-latin.woff2) format("woff2");unicode-range:U+0000-00FF,U+2000-206F,U+2026}
@font-face{font-family:BVP;font-weight:400;font-display:swap;src:url(/fonts/bvp-400-vi.woff2) format("woff2");unicode-range:U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB}
@font-face{font-family:BVP;font-weight:700;font-display:swap;src:url(/fonts/bvp-700-latin.woff2) format("woff2");unicode-range:U+0000-00FF,U+2000-206F,U+2026}
@font-face{font-family:BVP;font-weight:700;font-display:swap;src:url(/fonts/bvp-700-vi.woff2) format("woff2");unicode-range:U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB}
:root{color-scheme:light;--canvas:#f4f3ef;--surface:#fff;--fg:#262421;--fg-2:#57544f;--line:#dedbd4;--ink:#538324;--ink-lip:#365915;--on-ink:#fff}
:root[data-theme=dark]{color-scheme:dark;--canvas:#262421;--surface:#302e2b;--fg:#f3f2ef;--fg-2:#b9b6af;--line:#403d39;--ink:#81b64c;--ink-lip:#557e2d;--on-ink:#1b2410}
*{box-sizing:border-box}body{margin:0;background:var(--canvas);color:var(--fg);font:16px/1.65 BVP,ui-sans-serif,system-ui,sans-serif}
a{color:var(--ink)}a:focus-visible{outline:2px solid var(--ink);outline-offset:3px;border-radius:4px}
.wrap{max-width:68rem;margin:0 auto;padding:0 1.25rem}header.wrap,footer.wrap{display:flex;flex-wrap:wrap;gap:.75rem 1.5rem;align-items:center;justify-content:space-between;padding-block:1rem}
.brand{display:flex;align-items:center;gap:.6rem;font-weight:700;color:var(--fg);text-decoration:none}header a:not(.brand),footer a{font-size:.875rem;color:var(--fg-2)}
.logo{width:28px;height:28px}.crumb{font-size:.875rem;color:var(--fg-2);margin:1.5rem 0 0}.crumb a{color:inherit}
h1{font-size:clamp(1.9rem,5vw,2.75rem);line-height:1.15;margin:.5rem 0 1rem;text-wrap:balance}h2{font-size:1.4rem;line-height:1.3;margin:3rem 0 1rem}h3{font-size:1rem;margin:0}
p{max-width:68ch;margin:0 0 1rem}.lead{font-size:1.125rem}.muted{color:var(--fg-2);font-size:.875rem}
.hero{display:grid;gap:2rem;align-items:start}@media(min-width:52rem){.hero{grid-template-columns:minmax(0,1fr) 24rem}}
.board{display:block;width:100%;border-radius:8px}figure{margin:0}figcaption{margin-top:.6rem;font-size:.875rem;color:var(--fg-2)}
.moves{font-weight:700;font-variant-numeric:tabular-nums}
dl{display:flex;flex-wrap:wrap;gap:.5rem 2rem;margin:1.5rem 0}dl div{display:flex;flex-direction:column-reverse}dt{font-size:.8125rem;color:var(--fg-2)}dd{margin:0;font-size:1.25rem;font-weight:700;font-variant-numeric:tabular-nums}
.btn{display:inline-block;padding:.75rem 1.4rem .9rem;border-radius:12px;background:var(--ink);color:var(--on-ink);font-weight:700;text-decoration:none;box-shadow:inset 0 -3px 0 var(--ink-lip)}
.rows{list-style:none;margin:0;padding:0;border-top:1px solid var(--line)}.rows>li{padding:1rem 0;border-bottom:1px solid var(--line)}.rows p{margin:.25rem 0 0}
.cards{list-style:none;margin:0;padding:0;display:grid;gap:.75rem;grid-template-columns:repeat(auto-fill,minmax(min(100%,17rem),1fr))}.cards a{display:block;height:100%;padding:1rem 1.1rem;border:1px solid var(--line);border-radius:12px;background:var(--surface);color:var(--fg);text-decoration:none}.cards a:hover{border-color:var(--ink)}.cards span{display:block;font-size:.875rem;color:var(--fg-2)}
.end{margin:3rem 0;padding:1.5rem;border:1px solid var(--line);border-radius:16px;background:var(--surface)}footer{border-top:1px solid var(--line)}`;

interface Page { l: Locale; path: string; altPath: string; title: string; description: string; ld: unknown[]; body: string }

function html(p: Page): string {
  const t = T[p.l];
  const url = SITE_URL + p.path;
  const alt = { [p.l]: url, [other(p.l)]: SITE_URL + p.altPath } as Record<Locale, string>;
  return `<!DOCTYPE html>
<html lang="${p.l}" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(p.title.length + BRAND.length <= MAX_TITLE ? p.title + BRAND : p.title)}</title>
<meta name="description" content="${esc(p.description)}">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="vi" href="${alt.vi}">
<link rel="alternate" hreflang="en" href="${alt.en}">
<link rel="alternate" hreflang="x-default" href="${alt.en}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Chess Compass">
<meta property="og:title" content="${esc(p.title)}">
<meta property="og:description" content="${esc(p.description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE_URL}/og.png">
<meta property="og:locale" content="${p.l === 'vi' ? 'vi_VN' : 'en_US'}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<script>try{if(localStorage.getItem('cc_theme')==='light')document.documentElement.dataset.theme='light'}catch(e){}</script>
<style>${CSS}</style>
${p.ld.map(jsonLd).join('\n')}
</head>
<body>
<header class="wrap"><a class="brand" href="/">${LOGO}Chess Compass</a><a href="${p.altPath}" hreflang="${other(p.l)}" lang="${other(p.l)}">${t.switch}</a></header>
<main class="wrap">
${p.body}
</main>
<footer class="wrap"><a href="${GUIDE_ROOT[p.l]}">${t.index}</a><a href="/">${t.home}</a></footer>
</body>
</html>
`;
}

const card = (c: Course, l: Locale) =>
  `<li><a href="${guidePath(c, l)}"><h3>${esc(guideName(c, l))}</h3><span>${esc(numbered(c.firstMoves))} · ${num(c.lines, l)} ${T[l].chapterLines}</span></a></li>`;

/** Up to six other courses: same side and first move first, then the same first move. */
function related(c: Course, all: Course[]): Course[] {
  const score = (o: Course) => (o.firstMoves[0] === c.firstMoves[0] ? 2 : 0) + (o.color === c.color ? 1 : 0);
  return all.filter((o) => o.id !== c.id).sort((a, b) => score(b) - score(a) || b.masterGames - a.masterGames).slice(0, 6);
}

export function renderGuide(c: Course, all: Course[], l: Locale): string {
  const t = T[l];
  const name = guideName(c, l);
  const text = courseText(c, l);
  const ideas = courseIdeas(c.pgn, l);
  // A course that starts after one move shows its first real idea instead of a bare 1.d4.
  const shown = c.firstMoves.length > 1 ? c.firstMoves : ideas.find((i) => i.path.length > 1)?.path ?? c.firstMoves;
  const label = `${t.board} ${numbered(shown)}`;
  const games = new Map(readCoursePgn(c.pgn).map((g) => [g.name, g]));
  const subtitle = l === 'vi' && c.title !== name ? ` <span class="muted">(${esc(c.title)})</span>` : '';
  const chapters = c.chapters.map((ch) => {
    const main = games.get(ch.name)?.main ?? [];
    return `<li><h3>${esc(ch.name === OTHER_LINES ? t.otherLines : ch.name)} <span class="muted">· ${num(ch.lines, l)} ${t.chapterLines}</span></h3>${
      main.length ? `<p class="muted">${esc(numbered(main.slice(0, MAX_MAIN_PLIES)))}${main.length > MAX_MAIN_PLIES ? '…' : ''}</p>` : ''
    }</li>`;
  });
  const learn = `<a class="btn" href="/library?course=${c.id}">${t.cta}</a>`;
  const path = guidePath(c, l);
  const title = guideTitle(name, l);
  // A short description also says what the course holds; a long one stands alone.
  const full = `${text.description} ${t.learn(num(c.lines, l))}`;
  const description = full.length <= 155 ? full : clip(text.description);
  return html({
    l, path, altPath: guidePath(c, other(l)), title, description,
    ld: [
      {
        '@context': 'https://schema.org', '@type': 'Article', headline: title, description, inLanguage: l,
        mainEntityOfPage: SITE_URL + path, image: `${SITE_URL}/og.png`,
        author: ORGANIZATION,
        publisher: ORGANIZATION,
      },
      {
        '@context': 'https://schema.org', '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: t.index, item: SITE_URL + GUIDE_ROOT[l] },
          { '@type': 'ListItem', position: 2, name, item: SITE_URL + path },
        ],
      },
    ],
    body: `<p class="crumb"><a href="${GUIDE_ROOT[l]}">${t.index}</a> / ${esc(name)}</p>
<div class="hero"><div>
<h1>${esc(name)}${subtitle}</h1>
<p class="lead">${esc(text.description)}</p>
<p>${t.start} <span class="moves">${esc(numbered(c.firstMoves))}</span>. ${t.side[c.color]}. ${t.level[difficultyOf(c)]}.</p>
<dl><div><dt>${t.lines}</dt><dd>${num(c.lines, l)}</dd></div><div><dt>${t.games}</dt><dd>${num(c.masterGames, l)}</dd></div><div><dt>${t.depth}</dt><dd>${num(c.maxDepth, l)}</dd></div></dl>
<p>${learn}</p><p class="muted">${t.ctaNote}</p>
</div><figure>${board(shown, c.color, label)}<figcaption>${esc(label)}</figcaption></figure></div>
<h2>${t.plan}</h2><p>${esc(text.summary)}</p>
${ideas.length ? `<h2>${t.ideas}</h2><ul class="rows">${ideas.map((i) => `<li><h3 class="moves">${esc(numbered(i.path))}</h3><p>${esc(i.text)}</p></li>`).join('')}</ul>` : ''}
<h2>${t.chapters}</h2><ul class="rows">${chapters.join('')}</ul><p class="muted" style="margin-top:1rem">${t.source}</p>
<div class="end"><p>${t.ctaNote}</p>${learn}</div>
<h2>${t.more}</h2><ul class="cards">${related(c, all).map((o) => card(o, l)).join('')}</ul><br>`,
  });
}

export function renderIndex(all: Course[], l: Locale): string {
  const t = T[l];
  const lead = t.indexLead(all.length, num(all.reduce((n, c) => n + c.lines, 0), l));
  const sections = librarySections(all).filter((s) => s.id !== 'popular');
  return html({
    l, path: GUIDE_ROOT[l], altPath: GUIDE_ROOT[other(l)], title: t.indexTitle, description: clip(lead),
    ld: [{
      '@context': 'https://schema.org', '@type': 'ItemList',
      itemListElement: sections.flatMap((s) => s.courses).map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: guideName(c, l), url: SITE_URL + guidePath(c, l) })),
    }],
    body: `<h1 style="margin-top:2rem">${t.index}</h1><p class="lead">${esc(lead)}</p>
${sections.map((s) => `<h2>${t.sections[s.id as LibrarySectionId]}</h2><ul class="cards">${s.courses.map((c) => card(c, l)).join('')}</ul>`).join('\n')}<br>`,
  });
}

export function renderSitemap(all: Course[]): string {
  const pair = (vi: string, en: string) =>
    [vi, en].map((loc) => `<url><loc>${SITE_URL}${loc}</loc><xhtml:link rel="alternate" hreflang="vi" href="${SITE_URL}${vi}"/><xhtml:link rel="alternate" hreflang="en" href="${SITE_URL}${en}"/><xhtml:link rel="alternate" hreflang="x-default" href="${SITE_URL}${en}"/></url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${[
    ...PUBLIC_PAGES.map((p) => `<url><loc>${SITE_URL}${p}</loc></url>`),
    ...pair(GUIDE_ROOT.vi, GUIDE_ROOT.en),
    ...all.flatMap((c) => pair(guidePath(c, 'vi'), guidePath(c, 'en'))),
  ].join('\n')}
</urlset>
`;
}

/** Every generated file, keyed by its path under public/. */
export function guideFiles(all: Course[]): Map<string, string> {
  const files = new Map<string, string>([['sitemap.xml', renderSitemap(all)]]);
  for (const l of ['vi', 'en'] as const) {
    files.set(`${GUIDE_ROOT[l].slice(1)}.html`, renderIndex(all, l));
    for (const c of all) files.set(`${guidePath(c, l).slice(1)}.html`, renderGuide(c, all, l));
  }
  return files;
}
