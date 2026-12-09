# Round 5: lighter calculator, touch targets, tests

Branch: `round5-2026-12`. Same rules: one commit per task plus a mailbox note, CRLF, no em dashes
or exclamation marks in UI copy, dark-mode first, nothing in `lib/calculations` or `lib/data`,
no new dependencies, only the files each task names, `bun run check` before every commit, and
`NODE_ENV=production bun run build` must pass. Append `DONE task N: <sha> <summary>` under
"## Round 5" in `plan/QUESTIONS.md`.

## Task 1: Load three.js and chart.js only when needed

Files: `app/components/calculator/Calculator.tsx`, `app/components/comparison/ComparisonView.tsx`,
`app/components/calculator/ResultsPanel.tsx` or wherever chart components are imported (only
to switch the import), plus small loading placeholders in the same files.

- `/calculator/` opens on the Assembly tab, but `three`, `@react-three/fiber`, `chart.js` and
  `chartjs-plugin-annotation` chunks download on first load because `WallVisualization3D`,
  `ProfileCharts`, `AnnualCheck`, `SensitivitySweep` and `ComparisonCharts` are imported
  statically. Load them with `next/dynamic` (`ssr: false`) so their chunks only download when
  the tab or section that shows them renders. Use a placeholder of the same height
  (`bg-muted animate-pulse rounded-lg`) so nothing jumps.
- If the Assembly tab itself shows a chart, keep that one working (it may load right away), but
  three.js must not load until the 3D view tab opens.

Done when: on a fresh load of `/calculator/` the network list has no three or react-three chunks,
opening 3D view loads them and shows the wall, the Moisture and Compare charts still render, and
the production build passes.

## Task 2: Bigger touch targets on touch screens

Files: `components/ui/tabs.tsx` (only the trigger/list sizing), `app/components/calculator/UpgradeSuggestions.tsx`,
`app/components/calculator/LiveWall.tsx`, `app/components/calculator/LayerEditor.tsx`.

- At 375 px the tab triggers are 29 px tall, the "Apply" buttons 28 px, and the clickable layers
  in the live wall can be as narrow as 11 px. On coarse pointers (`pointer-coarse:` Tailwind
  variant or `@media (pointer: coarse)`) make tab triggers and Apply buttons at least 40 px tall
  and give each live-wall layer a hit area at least 24 px wide (an invisible padded overlay or
  `min-width` on the hit element, without changing the drawn layer proportions).
- Desktop (fine pointer) sizing stays exactly as it is.

Done when: emulating a touch device at 375 px, tabs and Apply are at least 40 px tall and every
live-wall layer can be tapped; at 1280 px with a mouse nothing changes visually.

## Task 3: Unit tests for the geometry helpers and export naming

Files: new `app/components/calculator/utils/__tests__/wallGeometry.test.ts`, new
`app/components/house-sample/utils/__tests__/houseCalculations.test.ts`, new
`lib/__tests__/utils/export.test.ts`. Only touch the source files if a test exposes a real bug,
and then say so in the mailbox before fixing it.

- `wallGeometry.ts`: `drawnThickness` respects the 6 mm minimum, `studPositions` keeps studs whole
  inside the panel and spaces them by the given centres, `insulationSegments` fill exactly the
  gaps between studs (no overlap, total width equals panel minus studs).
- `houseCalculations.ts`: roof geometry for a few pitches (15, 30, 50 degrees) gives the expected
  ridge height for the 6x8 m footprint, and the cutaway step widths cap as described.
- `export.ts`: the filename sanitiser keeps `-` and `_`, strips other characters, and the format
  to extension mapping is right for json, csv, excel and pdf.
- Make sure vitest picks the new files up (check `vitest.config` include patterns; adjust only if
  needed).

Done when: `bun run check` runs the new tests and they pass, and the test count goes up.

## Task 4: Match the preview image mark to the app icon

Files: `app/og.png/route.tsx`.

- The link preview shows a white square with a "W", while the app icon and header use the blue
  layers mark. Draw the same mark as `app/icon-512.png/route.tsx` (blue rounded square with the
  three slanted bars) at the same position and size in the preview image.

Done when: `out/og.png` shows the blue layers mark next to "WallU".
