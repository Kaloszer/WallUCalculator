# Round 6: tab in the URL, tidy Materials, clearer Compliance

Branch: `round6-2026-12`. Same rules: one commit per task plus a mailbox note, CRLF, no em dashes
or exclamation marks in UI copy, dark-mode first, nothing in `lib/calculations` or `lib/data`,
no new dependencies, only the files each task names, `bun run check` before every commit, and
`NODE_ENV=production bun run build` must pass. Append `DONE task N: <sha> <summary>` under
"## Round 6" in `plan/QUESTIONS.md`.

## Task 1: Keep the open tab in the URL

Files: `app/components/calculator/Calculator.tsx`.

- The calculator tab is plain component state, so a refresh, the back button or a copied link
  always lands on Assembly. Mirror the tab in the URL hash with readable names (`#assembly`,
  `#moisture`, `#climate`, `#compliance`, `#compare`, `#materials`, `#3d`). Read the hash on
  mount (ignore unknown values), update it with `history.replaceState` when the tab changes
  (no new history entry per click, no page jump), and follow `hashchange` so a pasted link with
  a hash switches tabs.
- Keep share links working: they use the query string (`?w=` or similar), so the hash must not
  break loading a shared wall, and Assembly stays the default with no hash.
- No hydration warnings: read the hash in an effect, not during render.

Done when: opening `/calculator/#moisture` shows Moisture, clicking Compare changes the hash to
`#compare` without scrolling, refresh stays on Compare, a share link still loads its wall, and
the console is clean.

## Task 2: Tidy the Materials tab

Files: `app/components/material-database/MaterialCard.tsx`,
`app/components/material-database/MaterialSearch.tsx`,
`app/components/material-database/MaterialList.tsx`,
`app/components/material-database/MaterialForm.tsx`, and in
`lib/constants/defaultMaterials.ts` only the `materialTypes` labels and icons.

- Replace the emoji type icons (🏗️ 🧊 🎨 🏠 🛡️ 💨) with lucide icons already in the project
  (for example Building2, Snowflake, Paintbrush, Home, Shield, Wind), sized like other inline
  icons and coloured with `text-muted-foreground`. Use them in the type filter, group headers
  and cards.
- Sentence case for type labels ("Interior finish", "Air space").
- Use the British spelling the calculator uses: "Vapour resistance" (labels and the validation
  message). Do not rename any field, key or prop.
- Remove the "Quick sort" button row; the "Sort by" select already does the same thing.

Done when: the Materials tab shows no emoji, filter, sort, select all, edit and delete still
work, and the tab looks right at 375 and 1280 px in both themes.

## Task 3: Clearer Compliance summary

Files: `app/components/compliance/ComplianceDashboard.tsx`.

- "3/3 passed" becomes "3 of 3 standards met" (singular when 1).
- "Avg. % of requirement 31.0%" is hard to read. Rename it to "U-value vs limit" with a one-line
  hint such as "Average across standards, lower is better", and round to whole percent.
- The standard name appears twice in a row above the detail card (once in the picker, once
  as plain text). Show it once.
- Check the zone select, standard switcher and the individual checks list at 375 px: no
  overflow, long check names wrap.

Done when: the Compliance tab reads clearly in both themes at 375 and 1280 px and nothing in
the calculations changed.
