# Round 7: Compare tab, regional prices in Materials, Climate tab

Branch: `round7-2026-12`. Same rules: one commit per task plus a mailbox note, CRLF, no em dashes
or exclamation marks in UI copy, dark-mode first, nothing in `lib/calculations` or `lib/data`
(importing from them is fine), no new dependencies, only the files each task names,
`bun run check` before every commit, and `NODE_ENV=production bun run build` must pass. Append
`DONE task N: <sha> <summary>` under "## Round 7" in `plan/QUESTIONS.md`.

## Task 1: Make the Compare tab usable with few saved walls

Files: `app/components/comparison/AssemblySelector.tsx`,
`app/components/comparison/ComparisonView.tsx`. Use the existing helpers in
`lib/storage/assemblyStorage.ts` (`saveAssembly`, `updateAssembly`, `deleteAssembly`) and the
existing save path the empty state already uses; do not change the storage file.

- "Save current assembly" is only offered when the list is empty. Show it in the card header
  all the time (disabled when the current wall has no layers), so a second wall can be saved
  without leaving the tab.
- With exactly one saved assembly, show a short hint under the list: "Save one more wall to
  compare". With 2 or more, keep the current flow.
- "0/4 selected" is shown twice (header badge and above the list). Keep one.
- Each assembly row only shows its name and tags. Add the U-value (3 decimals, W/m²K), total
  thickness in mm and the saved date (`toLocaleDateString` with `dateStyle: 'medium'`), plus
  small icon buttons with aria-labels: favourite toggle (star, `aria-pressed`) and delete
  (AlertDialog "Delete assembly?" naming it, destructive Delete). Clicking these must not toggle
  the row selection.
- Rows still work at 375 px: name and figures wrap, buttons stay 40 px on coarse pointers.

Done when: on a profile with one saved wall you can save the current wall from Compare, select
both, see the comparison, favourite and delete rows, and the list refreshes without a reload.

## Task 2: Regional prices on material cards

Files: `app/components/material-database/MaterialCard.tsx`,
`app/components/material-database/MaterialDatabase.tsx` (only if the region must be passed down).

- Cards always show the old dollar range (`costPerSqM`) even when the calculator is set to
  Polish prices. Read `region` from `useWallCalculator()`. When a region is set and
  `layerCost({ material: material.name, thickness: material.thickness }, region)` from
  `lib/calculations/cost.ts` returns a price, show that with `formatMoney(price, region)` and
  "/m² at N mm", prefixed with "~" when `estimate` is true and with a small muted "typical
  product" note when `standIn` is set (same wording style as the palette tiles in
  `MaterialPalette.tsx`).
- Otherwise fall back to the existing range but label it clearly as USD ("$50 - $80/m² (USD)").
- Do not change sorting or any stored data.

Done when: with region PL the cards that have a regional price show złoty, with region US they
show dollars from the price list, with prices off they show the labelled USD range, and nothing
overflows at 375 px.

## Task 3: Climate tab polish

Files: `app/components/climate/ClimateDisplay.tsx`, `app/components/climate/LocationSelector.tsx`,
`lib/api/geocode.ts` (only the result mapping).

- "Climate Information" is still Title Case: make it "Climate information".
- The cached date shows as `12/10/2026`, which is ambiguous. Use
  `toLocaleDateString(undefined, { dateStyle: 'medium' })`.
- The minimum R-value note says "Minimum wall R-value for Cool-humid: 3.5 m²K/W" but does not
  say how this wall does. If the component can get the current wall from `useWallCalculator()`
  (results.totalR or the equivalent field), add "This wall: R 7.29 m²K/W" with a green check
  or red cross icon, without changing any calculation.
- Searching "Krakow" lists "Krakow, Lesser Poland Voivodeship, Poland" and "Kraków, Lesser
  Poland Voivodeship, Poland" as separate results for the same place. Drop results whose
  coordinates are within about 1 km of an earlier result.

Done when: the Climate tab shows sentence case, a clear date, the wall vs minimum line, and a
Krakow search lists each place once; everything fits at 375 px in both themes.
