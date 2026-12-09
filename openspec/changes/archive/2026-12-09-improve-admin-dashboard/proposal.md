## Why

The owner found `/admin` hard to scan and wanted more information per glance; the app as a
whole read slightly thin (light text weight, faint borders).

## What Changes

- Admin: sticky header with section nav and refresh; period-over-period deltas on KPIs;
  user-health status mix (new / active / at risk / dormant); 30-day total, last-7-days delta
  and peak day on every daily chart; funnel drop-off per step; study KPIs (lapse rate,
  reviews per active user, moves per activated user); weekday × hour review heatmap;
  a searchable, filterable, sortable directory of all users replacing the top-10 table.
- Global: body text weight 450, slightly darker `--line`, `--line-strong`, `--fg-2`, `--fg-3`
  (both themes). Sidebar: nav text +1px, group labels +1px, brighter secondary rail text.

## Impact

`lib/admin/metrics.ts`, `lib/admin/status.ts`, `components/admin/*`, `app/globals.css`,
`components/study/StudySidebar.tsx`. No schema, API or dependency change.
