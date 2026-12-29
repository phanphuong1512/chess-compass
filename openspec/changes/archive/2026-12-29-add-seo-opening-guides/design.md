## Decisions
- The guides are plain HTML files written into `public/` before each build, not Next routes. The root layout reads cookies,
  so a route would run the Worker on every crawl, and the Free plan allows 10 ms CPU. Assets cost none.
- All text comes from the course data and its existing translations, so guides cannot drift from the courses.
- The files are git-ignored; the build is their only source. `next dev` serves them only with the `.html` ending.
- An address is derived from the opening's name (`lib/seo/guideNames.ts`). Renaming one changes its address and loses its rank.
