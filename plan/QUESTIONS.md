# Mailbox for plan/visual-fixes-plan.md

DONE task 1: 77dcaba 3D wall view reworked: Bounds framing, studs by spacing and flush with their layer, opaque layers with a 6 mm minimum, in-scene face labels, contact shadows
DONE task 1: 5bbf90b fixes from review
DONE task 1: 2421ce3 sphere framing
DONE task 2: cf49747 house view rebuilt: closed corners, fitted roof, opaque layers, stepped cutaway with legend, sphere camera, themed scene and slider
DONE task 2: 423b880 fixes from review
DONE task 3: cba07b0 landing exploded wall rebuilt: opaque layers, studs by spacing, shared geometry helpers, sphere framing
DONE task 3: f8e0ba4 fixes from review

## Sweep

- Header, all pages: nav plus icon buttons needed about 376 px at 360 px and the page scrolled sideways. Tightened gaps and padding on small screens, 32 px icon buttons on mobile, and the nav scrolls inside itself as a fallback.
- Calculator tab bar: the 592 px tab list could push the page wide at 375 px. The scroll wrapper is now min-w-0 max-w-full and the list is shrink-0, so it scrolls only inside its own container.
- Compliance tab: the climate zone select was a fixed 288 px (w-72), wider than the card at 360 px. It is w-full below sm now.
- Compliance tab: card borders and pass/fail values used light-only green and red. Added dark variants and let the check rows wrap.
- Compare tab: the radar and bar charts used hard-coded colours and Chart.js defaults. They now use useChartTheme for axes, grid, ticks and legends.
- Compare tab: the view header and chart heading rows could not wrap. Added flex-wrap.
- Climate tab: the degree day cards were light-only blue and orange. They now use theme tokens with dark variants.
- Materials tab: the selected bar, quick sort row and header actions could not wrap at 375 px. Added flex-wrap.
- Materials tab: conductivity and insulation badges were light-only. Added dark variants.
- House page: zoom always moved toward the house centre. Added zoomToCursor to its OrbitControls, keeping the min/max distance limits.

DONE task 4: 7a7be08 mobile overflow, theme colours and chart theming sweep
DONE task 4: da75273 tab row left-aligned when it overflows, assembly plural fixed
ALL DONE


## Round 2 (plan/improvements-plan.md)

DONE task 1: cac9a27 house page metadata and a canvas-sized loading skeleton
DONE task 2: 388db51 delete confirms replaced with alert dialogs
DONE task 3: 47175b6 PCF shadow map instead of the removed PCFSoft
NOTE task 3: the "THREE.Clock: This module has been deprecated" warning comes from @react-three/fiber internals (it constructs a THREE.Clock), so it cannot be removed without a dependency change; left as is.
DONE task 4: 2d4a248 Compare empty state gets a save action and hides the search controls
ALL DONE

## Round 3 (plan/polish-plan.md)

DONE task 1: 5f34772 export libraries loaded on demand, xlsx and jspdf are separate chunks
NOTE task 1: no browser is attached to this session, so the exports could not be clicked in the browser. Verified instead with a production build (xlsx and jspdf are separate on-demand chunks not referenced by the calculator page) and a headless run of both libraries that produced a valid 4 KB PDF and 15 KB workbook.
DONE task 2: 3c0865d material form uses the shared dialog
DONE task 3: e54e8c7 sentence case for labels in the comparison, materials, climate, compliance and reporting tabs
DONE task 4: c4b3e39 accessible names for the 3D canvases and an orbit hint under the wall and house views
DONE task 4 follow-up: 4033291 format labels, mobile grid and typed filename for exports
ALL DONE

## Round 4 (plan/round4-plan.md)

DONE task 1: 7f9b9ce link previews, robots and sitemap
NOTE task 1: Next writes the generated metadata image as out/opengraph-image (no file extension, PNG content from the route's contentType export). og:image in every page head is the absolute /WallUCalculator URL.
DONE task 2: a89c983 web app manifest and generated icons
DONE task 3: e225407 styled not found page
DONE task 4: 3dc285e print styles for a clean wall summary
ALL DONE
DONE task 1 follow-up: e65a290 generated images served as og.png, icon-192.png, icon-512.png and apple-touch-icon.png with base-pathed links
DONE task 4 follow-up: 0679057 print layout of the layer rows, material picker and upgrade card
ALL DONE

## Round 5 (plan/round5-plan.md)

DONE task 1: 6c79203 three.js and chart.js load on demand from their tabs
DONE task 2: c5e4c2f larger touch targets for tabs, Apply and live wall layers on coarse pointers
DONE task 3: 109d3b6 tests for wall geometry, house roof maths and export naming, 54 tests total
DONE task 4: f0abcd5 layers mark in the link preview
ALL DONE

## Round 6

DONE task 1: 07aff6a calculator tab mirrored in the URL hash
DONE task 2: db5d1b9 lucide type icons, sentence case, vapour spelling and no quick sort row in Materials
DONE task 3: 6a2b723 clearer Compliance summary: standards met wording, U-value vs limit, single standard name
DONE task 3 follow-up: 2a20415 compliance detail card names the selected standard, chips expose aria-pressed
DONE task 2 follow-up: f9c8765 sort by uses the shared Select in the Materials tab
ALL DONE

## Round 7

DONE task 1: 901ca0c Compare tab: save from the header, row figures with favourite and delete, single selection count
DONE task 2: 4a1fe4d regional prices on the material cards with a labelled USD fallback
DONE task 3: a199517 Climate tab: sentence case, medium date, this wall vs the minimum R-value, duplicate places dropped
ALL DONE
DONE task 2 follow-up: a35b7f9 material cards map to regional product ids, priced with priceFor
DONE task 3 follow-up: cd7f90c geocoding drops same-named results within 25 km
DONE task 1 follow-up: 9e987f1 saved assembly names get a (2), (3) suffix when taken
DONE task 1 follow-up: 77766b8 Compare metrics use the saved thermal performance
DONE task 1 follow-up: 86634c4 cost effectiveness derived from the corrected R and cost
ALL DONE
