## Why

Chapters, variation titles and lesson announcements named a line after the opening of the position
it ends in. A Slav (1.d4 d5 2.c4 c6) that reaches a Queen's Gambit Declined Orthodox, English
Agincourt or Catalan position was shown under that name, so learners who chose "Slav" were told
they were studying something else. Separately, chapter training filtered lines by leaf position, so
"Queen's Gambit Accepted" also trained Ragozin lines that transpose to the same final position.

## What Changes

- A line is named by the move order it was played in: the ECO book is walked edge by edge from the
  start, and the deepest name reached without leaving the book is the line's name. A later position
  that only matches another opening by transposition never renames it. When the book gives only a
  generic name (Queen's Pawn Game, Réti, English ...), the position name is still used.
- A transposition is not hidden: the lesson shows a note "Transposes to {name}" at the move where it
  happens.
- Chapter titles keep their opening family ("Slav Defense: Czech Variation") when a repertoire mixes
  families; a single-family repertoire keeps the short title. Chapters group by family, and chapters
  under 5 lines merge into their parent name (was 3), so fewer, clearer chapters.
- Training a chapter, variation or branch is filtered by the exact move sequence of its lines
  (`lineKey`), not by leaf position.
- Lichess study import (`lib/api/lichessStudy.ts`, `app/api/lichess/study`): more URL forms (chapter,
  `.pgn`, `/api/study`, bare id), the shared Lichess request headers, and clear errors for private,
  rate-limited (429) and empty studies. Shipped in the same commit; added here so it has a spec.
- Library: the build script names and groups chapters with the same walk; the generated courses are
  re-chaptered offline from their own PGN (`scripts/library/rechapter.ts`), so the Library chapter
  list matches what the course shows after it is copied.

## Impact

New: `lib/chess/openingPath.ts`, `lib/chess/chapterNaming.ts`, `lib/api/lichessStudy.ts`, `scripts/library/chapters.ts`,
`scripts/library/rechapter.ts`. Changed: `chapterTree.ts`, `repertoireTree.ts`, `lesson.ts`, `sidebarBranches.ts`, `components/study/LessonSession.tsx`,
the chapter/training components, `scripts/library/build.ts`, generated library courses and catalog,
`lib/i18n/vi.ts`. Chapter and variation names are derived at render time; no stored data, SRS card or
schema changes. Progress percentages per chapter can change because chapters regroup.
