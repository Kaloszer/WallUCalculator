# Improvements round 2

Branch: `improvements-2026-12`. One commit per task (plus mailbox notes). Same rules as before:
CRLF line endings, no em dashes or exclamation marks in UI copy, dark-mode first, no changes to
`lib/calculations` or `lib/data`, no new dependencies, only the files each task names.
Run `bun run check` before every commit. Append `DONE task N: <sha> <summary>` to
`plan/QUESTIONS.md` after each task, and ask questions there with `QUESTION:`.

## Task 1: House page metadata and loading state

Files: `app/houseSamplePage/page.tsx`, `app/houseSamplePage/HouseSampleClient.tsx`, a new
`app/houseSamplePage/HouseSampleLoader.tsx` if needed.

- `page.tsx` is a client component, so the page has no title (browser tab shows the bare site
  name). Make `page.tsx` a server component exporting `metadata` (title "House view", a one-line
  description like the calculator page has), and move the `dynamic(..., { ssr: false })` import
  into a small client component.
- Replace the bare `Loading...` fallback with a skeleton the size of the house canvas
  (`bg-muted animate-pulse rounded-lg`, same height as the real canvas) so the layout does not jump.

Done when: the tab title reads "House view · Wall U-Value Calculator", there is no layout shift
when the canvas mounts, static export still builds.

## Task 2: Replace native confirm() with AlertDialog

Files: `app/components/material-database/MaterialDatabase.tsx`,
`app/components/material-database/MaterialList.tsx`, `app/components/material-database/MaterialCard.tsx`
if the delete trigger lives there. Use the existing `components/ui/alert-dialog.tsx`.

- Deleting one material and bulk-deleting selected materials both use `window.confirm`. Use the
  shadcn AlertDialog instead: title "Delete material?" / "Delete N materials?", the material name in
  the description, Cancel and a destructive "Delete" action. Keep the existing `skipConfirm` path.

Done when: no `confirm(` left in `app/`, the dialog looks right in dark and light at 375 and
1280 px, Escape and Cancel keep the material, Delete removes it.

## Task 3: Three.js console warnings

Files: `app/components/house-sample/HouseVisualization.tsx`,
`app/components/calculator/WallVisualization3D.tsx`, `app/components/ExplodedWallViewClient.tsx`.

- The house canvas logs "THREE.WebGLShadowMap: PCFSoftShadowMap has been removed". Pass an
  explicit shadow type supported by three 0.187 (e.g. `shadows={{ type: THREE.PCFShadowMap }}` or
  the r3f string form that maps to it) so no warning is logged and shadows still look soft enough
  (raise `shadow-radius` if needed).
- "THREE.Clock: This module has been deprecated" comes from react-three-fiber internals. If it
  cannot be removed without a dependency change, leave it and say so in the mailbox. Do not
  upgrade packages.

Done when: the house page console shows no PCFSoftShadowMap warning and shadows are unchanged
visually.

## Task 4: Compare tab empty state

Files: `app/components/comparison/ComparisonView.tsx`,
`app/components/comparison/AssemblySelector.tsx`.

- With no saved assemblies, Compare shows "No assemblies found" and tells the user to go to the
  Assembly tab. Add a "Save current assembly" button in that empty state that saves the current
  assembly the same way the Assembly tab's save action does (reuse the existing context/action,
  do not duplicate storage logic), then shows it in the list.
- Hide the search box and "Favorites Only" toggle while there is nothing to search.

Done when: on a fresh browser profile, Compare has one obvious action that leads to a populated
list, and the rest of the comparison flow is unchanged.
