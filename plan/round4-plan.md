# Round 4: sharing, install, 404, print

Branch: `round4-2026-12`. Same rules: one commit per task plus a mailbox note, CRLF, no em dashes
or exclamation marks in UI copy, dark-mode first, nothing in `lib/calculations` or `lib/data`,
no new dependencies, only the files each task names, `bun run check` before every commit, and
`NODE_ENV=production bun run build` must still succeed (the site is a static export served
from GitHub Pages under the `/WallUCalculator` base path). Append
`DONE task N: <sha> <summary>` under "## Round 4" in `plan/QUESTIONS.md`.

## Task 1: Link previews and search metadata

Files: `app/layout.tsx`, `app/page.tsx`, `app/calculator/page.tsx`, `app/houseSamplePage/page.tsx`,
new `app/opengraph-image.tsx`, new `app/robots.ts`, new `app/sitemap.ts`.

- Set `metadataBase` to `https://kaloszer.github.io/WallUCalculator/` and add `openGraph` and
  `twitter` (summary_large_image) metadata with the site name, title and description.
- Add a 1200x630 `opengraph-image.tsx` using `next/og` `ImageResponse` (built in to Next, not a
  new dependency): dark background matching the dark theme, "Wall U-Value Calculator" title and a
  one-line subtitle about ISO 6946 and condensation checks. It must be statically generated
  (`export const dynamic = 'force-static'` if needed for `output: 'export'`).
- `robots.ts` allowing all, pointing at the sitemap; `sitemap.ts` listing `/`, `/calculator/`
  and `/houseSamplePage/` with the full base URL. Both force-static.
- Give each page its own description.

Done when: the production build emits `opengraph-image.png`, `robots.txt` and `sitemap.xml`
in `out/`, the HTML head of each page has og:title, og:description, og:image with absolute URLs
including `/WallUCalculator`, and dev mode still works.

## Task 2: Web app manifest and icons

Files: new `app/manifest.ts`, new `app/icon.tsx` and `app/apple-icon.tsx` (generated with
`ImageResponse`, force-static), `app/layout.tsx` only if needed.

- Manifest: name "Wall U-Value Calculator", short_name "WallU", `start_url` and `scope` that
  work under `/WallUCalculator/`, `display: standalone`, theme and background colours matching
  the dark theme (`#0b1020`), icons 192 and 512.
- Icons: a simple mark that matches the header logo (look at `Header.tsx` for the logo shape and
  colours), legible at 32 px.
- Keep `favicon.ico` as is.

Done when: the build emits `manifest.webmanifest` and the icons, paths resolve under the base
path, and the browser tab shows the new icon in dev.

## Task 3: Not found page

Files: new `app/not-found.tsx`.

- GitHub Pages serves `404.html` for unknown paths. Add a styled not-found page in the site
  layout: short heading ("Page not found"), one sentence, and two buttons linking to the
  calculator and home (use `next/link` so the base path is applied). Works in both themes and
  at 375 px.

Done when: visiting `/does-not-exist/` in dev shows the page inside the normal header and footer,
and the build emits `out/404.html` with that content.

## Task 4: Print the results cleanly

Files: `app/globals.css`, `app/calculator/CalculatorApp.tsx` or `app/components/calculator/Calculator.tsx`
(only to add `print:` classes or a wrapper class), `app/components/Header.tsx`,
`app/components/Footer.tsx` (only `print:hidden` style classes).

- Printing the Assembly tab (Ctrl+P) currently prints the header, tabs, buttons and dark
  backgrounds. Add print styles: hide header nav, theme toggle, tab list, action buttons
  (Save, Share, Export, PDF, Clear, Apply, Add layer), the examples picker and the 3D/live wall
  canvas; force light colours (white background, dark text) regardless of theme; keep the layer
  list with thicknesses, the Result card and the moisture summary; avoid page breaks inside cards.

Done when: Chrome print preview of the Assembly tab in dark mode shows a clean, light, one or two
page summary of the layers and result, and the screen layout is unchanged.
