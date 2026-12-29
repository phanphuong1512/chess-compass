## Why
Search engines get almost no text from the site: every page is drawn in the browser, there is no sitemap, no link preview
and no page per opening. The owner asked for the SEO work (2026-12-29).

## What Changes
- One static guide per library course in Vietnamese (`/khai-cuoc/…`) and English (`/openings/…`), plus an index for each:
  description, plan, written ideas with their moves, a board, main variations, related openings and a link into the course.
- `sitemap.xml`, `robots.txt`, canonical addresses, language alternates, link preview image, structured data.
- Personal pages are marked noindex. A request that names no language (crawlers) gets Vietnamese everywhere.
- "Opening guides" link in the app footer.

Not included: paid search, a blog, generated filler text, Search Console registration (needs the owner's Google account).

## Impact
`lib/seo/*`, `scripts/seo/build.ts` (runs in `build:next`), `app/layout.tsx`, `lib/i18n/server.ts`, `next.config.ts`,
`app/(workspace)/page.tsx`, `WorkspaceFooter.tsx`, `public/{robots.txt,og.png,fonts}`, `package.json`. No new dependency, no database change.
