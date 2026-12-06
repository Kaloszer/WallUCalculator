# Visual fixes: 3D wall view, house view, glitch sweep

Branch: `visual-fixes-2026-12` (already created from `main`). One commit per task, in order.
Questions and progress notes go in `plan/QUESTIONS.md` (append only, see the end of this file).

## Ground rules

- Stack: Next 16 static export, React 19, react-three-fiber 9, drei, @react-three/csg, Tailwind v4, shadcn. Bun 1.2.
- Before every commit run `bun run check` (typecheck, lint, tests). It must pass with 0 lint problems.
- Do not change anything under `lib/calculations/`, `lib/data/`, or the tests there. This work is visual only.
- Do not add dependencies. Everything here can be done with three, r3f and drei, which are already installed.
- Commit messages: short and plain, say what changed. Never mention AI, assistants or tools.
- Do not push, do not merge, do not touch `main`.
- Repo files use CRLF line endings. Keep them as they are.
- UI copy: plain sentences. No em dashes, no exclamation marks, no marketing tone.
- The dev server is already running on http://localhost:5200 (`/calculator/`, `/houseSamplePage/`). Do not start another one.
- The app is dark-mode first (class `dark` on `<html>`), light mode must also work. Read colours from CSS variables where it matters (see `app/components/calculator/useChartTheme.ts` for how the charts do it).

Coordinate convention used below: 1 three.js unit = 1 metre. Wall layers are ordered inside to outside (`components[0]` is the room side).

---

## Task 1. 3D wall view: framing, studs, labels

File: `app/components/calculator/WallVisualization3D.tsx` (used on the "3D view" tab of `/calculator/`).

Glitches seen and their causes:

1. **The wall is cut off at the bottom of the canvas.** The camera is fixed at `[0.9, 0.6, 1.1]` with fov 45 and `minDistance 0.8`, which is too close for a 1 m panel. Fix: frame the wall automatically. Use drei `<Bounds fit clip observe margin={1.2}>` around the wall group (or compute the distance from the bounding box). The whole wall must be visible at load, at any wall thickness from 50 mm to 600 mm, in a 28rem high canvas at 375 px and 1280 px widths.
2. **Half studs stick out of the sides of the panel, and a dark stud stripe runs down the side face.** `Studs` and `StudVoids` place studs at x = -0.5, 0, 0.5 on a 1 m wide panel, so the outer two are half outside it. Fix: place studs from `studWallConfig.studSpacing` (mm, centre to centre), centred on the panel, and only where the whole stud fits inside the panel width. For 400 mm spacing on a 1.2 m wide panel that gives studs at -0.4, 0, 0.4. Make the panel 1.2 m wide and 1.0 m tall so three studs show.
3. **Studs don't match the layer they sit in.** Stud depth comes from `config.studDepth`, but the layer can be thicker or thinner. Fix: studs take the full thickness of the layer that has `hasStuds` (flush on both faces). The I-joist flange depth stays 45 mm, the web fills the rest.
4. **Floating stud pieces seen through the top face, flicker on coincident faces.** Insulation is drawn at 0.7 opacity, so studs and voids show through and sort wrongly, and the CSG void faces coincide with the stud faces. Fix: draw all layers opaque. Drop the CSG subtraction completely: build the stud layer as alternating insulation boxes and stud boxes side by side (no overlapping geometry at all). Then remove the `@react-three/csg` import from this file.
5. **Membranes (1 mm or less) flicker or vanish.** Give every layer a minimum drawn thickness of 6 mm and shift the following layers by the extra so nothing overlaps. Keep the real thickness in any labels.
6. **"OUTSIDE" and "INSIDE" are fixed HTML corner labels,** so they are wrong as soon as the wall is rotated. Fix: remove them and put labels in the scene with drei `<Html>` (small pill, same style as before) just in front of the inside face and the outside face, at the top of the wall. They must track the faces when the wall is rotated.
7. **Condensation planes.** Keep the red planes, but size them to the new panel (slightly larger than 1.2 x 1.0) and place them with the same mapping as the layers, including the minimum-thickness shift from item 5. Check with the "Timber frame with service layer" example after deleting its Vapour Barrier row: a red plane must sit at the outer face of the mineral wool.
8. Lighting: add a soft contact shadow under the wall (drei `<ContactShadows>`) so it doesn't float, and make sure the side faces are lit well enough to tell layers apart in dark mode.

Done when: every example wall (all four buttons on the Assembly tab) is fully in frame, studs sit inside the panel and flush with their layer, no flicker when orbiting slowly, labels follow the faces, and the red plane shows in the case above.

## Task 2. House view: a house that holds together

Files: `app/components/house-sample/HouseVisualization.tsx`, `components/WallSection.tsx`, `components/RoofSection.tsx`, `utils/houseCalculations.ts`. Page: `/houseSamplePage/`.

Glitches seen and their causes:

1. **Walls don't meet at the corners.** Gable walls sit centred on z = ±depth/2 with width `width + width/7` (a fudge), the side walls are pushed out by half the wall thickness with length `depth + thickness`. The result is gaps on some corners and overlaps on others. Fix: define the house by its inside footprint (e.g. 6 m x 8 m, eaves height 2.7 m). Each wall's layers are built outward from the inside face. Side walls run the full outside length; gable walls fit between them (or the other way round, but pick one and be consistent per layer so every layer wraps the corner cleanly). No layer may poke out past the outside face of another wall.
2. **Gable triangles are flat and the wrong size.** The triangle is a zero-thickness `shapeGeometry`, its width uses the roof width including overhang, and its height uses a roof height computed from a different width. Fix: build each gable layer as an extruded shape (`ExtrudeGeometry`, depth = layer thickness, no bevel): a pentagon with the rectangle up to eaves height and the triangle up to the ridge. The slope must match the roof pitch exactly, for that layer's position in the wall.
3. **The roof doesn't sit on the walls.** `RoofSection` positions the two panels at ±width/4 using the overhang width, computes the rise from that width, and uses a 0.1 m slab. The panels float, don't meet at the ridge, and don't cover the gable tops. Fix: compute the roof from the outside wall faces: each panel spans from the ridge line down past the eaves by the overhang (0.3 m) along the slope, with its underside touching the top outer edge of the side walls and the gable slopes. Panels meet at the ridge without a gap (mitre or a small ridge cap box). Overhang at the gable ends too. Roof thickness 0.25 m, dark grey tiles colour, not saddle brown.
4. **Everything is see-through.** Insulation layers use opacity 0.7, so the house looks washed out and you see the inner layers through the outer ones. Fix: all layers opaque.
5. **Show the wall build-up.** Since layers are now opaque, cut away one corner (front right) to show the layers: for that corner, step each layer back by an increasing amount (a stepped cutaway, like a cross-section model) so you can see every layer and its colour. Add an `<Html>` legend next to the cutaway listing the layers inside to outside with their colour swatch and thickness. Keep it readable in dark and light mode.
6. **A few details so it reads as a house:** a door and two windows on the front gable (dark boxes set slightly into the outer layer, no CSG needed), a simple floor slab, and a grey eaves trim is optional.
7. **Ground and grid flicker.** `gridHelper` sits at the same height as the ground plane. Drop the grid, use a plain ground disc in a muted green with `<ContactShadows>` or real shadows (enable `shadows` on the Canvas, `castShadow` on walls and roof, `receiveShadow` on the ground).
8. **Scene look:** the background is a hard-coded light grey (`#eef2f6`) even in dark mode. Use a background that follows the theme (light: pale sky, dark: dark slate), and keep the house well lit in both.
9. **Camera:** frame the whole house at load (drei `<Bounds>`), limit orbit so the camera can't go under the ground, keep zoom, disable pan or limit it.
10. **Roof angle control:** replace the raw `<input type="range">` with the shadcn Slider from `components/ui/slider.tsx`. Label it "Roof pitch: 30°" (sentence case). Range 15 to 50 degrees.

Done when: from every orbit angle, the four walls close at the corners with no gaps or overlaps, the roof sits on the walls with overhang all round and no gap at the ridge, the gable tops are fully covered, the cutaway shows every layer of the current calculator wall, and it looks right in dark and light mode. Try it with a thin wall (Concrete with EPS) and a thick one (I-joist wall).

## Task 3. Landing page exploded wall

File: `app/components/ExplodedWallViewClient.tsx` (on `/`). Known issue: it renders small and dark in dark mode. Apply the same lessons: frame it with `<Bounds>`, opaque layers, studs placed by spacing and flush with their layer, no CSG overlap flicker, lighting that works in both themes. Keep its explode and compress animation.

Done when: the landing wall fills its box, is clearly lit in dark mode, and has no flicker while animating.

## Task 4. Glitch sweep across the app

Go through every tab of `/calculator/` (Assembly, Moisture, Climate, Compliance, Compare, Materials, 3D view), the landing page and the house view at 1280 px and 375 px wide, in dark and light mode. Look for:

- content cut off or overflowing its card, horizontal scroll on mobile
- text that is unreadable in one theme (hard-coded colours, white on light, dark on dark)
- charts whose axes, gridlines or legends don't follow the theme
- elements overlapping, misaligned columns, buttons wrapping badly
- console errors or React warnings (check the browser console and `bun run lint`)

Fix what you find, smallest change that fixes it. List each fix in `plan/QUESTIONS.md` under a "Sweep" heading as you go (one line each: page, what was wrong, what you changed). If something needs a design decision, write it down there instead of guessing.

## Mailbox

`plan/QUESTIONS.md`, append only. Use these line formats:

- `QUESTION task N: ...` when you are blocked. Then stop work on that task and continue with the next one.
- `DONE task N: <commit hash> <one line summary>` after each commit.
- `ALL DONE` as the very last line when every task is finished.

Answers will be appended below a question as `ANSWER: ...`. Re-read the file before starting each task.
