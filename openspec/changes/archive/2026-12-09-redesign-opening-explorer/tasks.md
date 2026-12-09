## 1. Domain
- [x] 1.1 `lib/chess/explorer.ts`: lines through a position, repertoire moves, merged move rows, line review status, line tree, courses at a position
- [x] 1.2 Tests in `lib/chess/__tests__/explorer.test.ts`
- [x] 1.3 Move library course data to `lib/chess/libraryCourses.ts`
- [x] 1.4 Seed default repertoires once; DAG ignores duplicate moves (regression test)

## 2. UI
- [x] 2.1 `ExplorerView`: board, eval bar, navigation, keyboard, flip, FEN load and copy, move list
- [x] 2.2 Moves here table with Masters / Lichess players switch, arrows and token form
- [x] 2.3 Your lines list and `LineSunburst` coverage view with branch details
- [x] 2.4 Library courses on this position
- [x] 2.5 Wire into `app/page.tsx`; stop the page engine for the explorer tab

## 3. Verify
- [x] 3.1 `npm run check`
- [x] 3.2 Browser check at 1440 and 390 wide
