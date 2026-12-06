# Polish round 3

Branch: `polish-2026-12`. Same rules as before: one commit per task plus a mailbox note, CRLF,
no em dashes or exclamation marks in UI copy, dark-mode first, no changes to `lib/calculations`
or `lib/data`, no new dependencies, only the files each task names, `bun run check` before
every commit. Append `DONE task N: <sha> <summary>` under "## Round 3" in `plan/QUESTIONS.md`.

## Task 1: Load export libraries on demand

Files: `lib/utils/export.ts`, `lib/utils/reporting.ts`, `app/components/reporting/ExportDialog.tsx`,
`app/components/reporting/ReportGenerator.tsx`, and any component that calls these helpers.

- `xlsx`, `jspdf` and `jspdf-autotable` are imported at module top level, so their chunks
  download on every `/calculator/` visit. Switch them to `await import(...)` inside the export
  functions (make those functions async and await them at the call sites, with a disabled or
  "Exporting..." button state while loading).

Done when: loading `/calculator/` no longer requests the xlsx or jspdf chunks (check the network
list), and PDF, Excel and CSV/JSON exports still download working files.

## Task 2: Material form uses the shared Dialog

Files: `app/components/material-database/MaterialForm.tsx`,
`app/components/material-database/MaterialDatabase.tsx` if the open state lives there.
Use the existing `components/ui/dialog.tsx`.

- The add/edit material form is a hand-rolled `div role="dialog"` overlay. Move it onto the
  shadcn Dialog so it gets focus trapping, Escape to close, scroll lock and the standard look.
  Keep the form fields, validation and submit behaviour unchanged; the body scrolls inside the
  dialog on small screens.

Done when: Add Material and Edit open the dialog, Tab stays inside it, Escape and Cancel close
it without saving, Save still works, and it fits at 375 px in both themes.

## Task 3: Sentence case for UI labels

Files: `app/components/comparison/*`, `app/components/material-database/*`,
`app/components/climate/*`, `app/components/compliance/*`, `app/components/reporting/*`.

- The calculator and house pages use sentence case ("Wall assembly", "Roof pitch") but these
  areas use Title Case ("Wall Assembly Comparison", "Favorites Only", "Add Material",
  "Search Materials", "Material Type", "Sort By", "Quick Sort:", "Climate Information", ...).
  Change visible headings, labels, buttons and placeholders to sentence case. Keep proper nouns,
  units and standard names (ISO 6946, U-value, EPS) as they are. Do not change any logic,
  keys, ids or test selectors.

Done when: a scan of those tabs shows no Title Case labels left, and `bun run check` passes
(update a test only if it matches on the old text).

## Task 4: Describe the 3D canvases

Files: `app/components/calculator/WallVisualization3D.tsx`,
`app/components/house-sample/HouseVisualization.tsx`, `app/components/ExplodedWallViewClient.tsx`.

- The three WebGL canvases have no accessible name. Wrap each in an element with `role="img"` and
  an `aria-label` that summarises what is shown, built from real data (for example "3D view of a
  4 layer wall, 337 mm thick, U-value 0.137 W/m²K" or "House with a 30° roof and a cutaway of
  the wall layers"). Add a one-line visible hint under the wall and house canvases:
  "Drag to orbit, scroll or pinch to zoom".

Done when: each canvas has a sensible accessible name in the accessibility tree that updates
when the wall changes, and the hint shows in both themes without crowding mobile.
