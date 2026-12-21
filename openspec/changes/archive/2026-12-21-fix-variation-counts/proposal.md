## Why

The owner saw chapter cards showing more variations ("biến") than lines ("nhánh") and asked why
(2026-12-21). The count added up every node of the nested sub-variation tree: a branch inside a
variation counted again, so N lines gave about 2N variations. The "{n} sub-variations" button did the
same, so expanding it showed fewer rows than it promised. The library's chapter list also labelled a
line count as variations.

## What Changes

- A chapter card counts its variations at the first branch only (the rows the chapter opens with).
- The sub-variation button counts the rows it opens: the direct children.
- The library chapter list says lines, since the number is a line count.

## Impact

- `components/study/ChapterBrowser.tsx`, `components/study/LibraryView.tsx`. No data change.
