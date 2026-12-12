## Why
The owner asked for six-dot grips to drag-resize the left, right and bottom panels of the repertoire screen.

## What Changes
- A drag handle with a six-dot grip on the border of the chapters panel, the side panel and the bottom dock.
- Drag to resize, double-click to reset, arrow keys step 16px; sizes are clamped and kept in this browser (`cc_panel_sizes`).

## Impact
`lib/ui/panelSizes.ts` (+ test), `components/study/PanelResizer.tsx`, `StudyWorkspace.tsx`, `InlineStudyDock.tsx`, `lib/i18n/vi.ts`.
