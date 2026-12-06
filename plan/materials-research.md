# Materials dataset research

Data lives in `lib/data/regionalMaterials.ts`. Research date: 2026-12-06. 48 materials, regions PL (PLN) and US (USD).

## Sources actually used

- Castorama.pl product and category pages (read directly): EPS, graphite EPS, Isover and Rockwool wool, OSB, Ytong, bricks, PE foil. These are the `listed` PL prices.
- Search-result snippets of Castorama, Home Depot and Lowe's pages: used for the US prices and a few PL ones (Rockslab 150 mm, GKF board, Frontrock). The snippet quoted a price and a product URL, but I did not open the page.
- Thermal values: Castorama spec tables (lambda, R) where shown; EN ISO 10456 / EN 12524 generic tables for masonry, boards, plasters, timber; R-per-inch figures from US retail listings, converted to lambda.
- Not reachable: Leroy Merlin and Home Depot product pages returned HTTP 403 to automated fetch. OBI, PSB Mrówka and Lowe's product pages were not tried. Manufacturer datasheets were not opened, so most lambda values for named branded products are marked `unverified` (see below).

## How prices were normalised

All prices are material only, per m2 of installed layer. PL is VAT-inclusive retail, US is pre-tax retail.

- Boards and rolls: pack price / pack coverage (the retailer usually shows zł per m2 already).
- Blocks and bricks: price per piece x pieces per m2 of wall. Ytong 20x60 cm face: 8.33 per m2. Standard brick 250x120x65 with 10 mm joints: 51.3 per m2 at 120 mm wall, 102.6 at 250 mm. US 8x8x16 CMU: 0.0826 m2 face per block. Mortar, glue and labour excluded.
- US prices: per sq ft x 10.7639 = per m2 (done in code by `usdPerM2`, so source numbers stay readable). Siding is priced per sq ft of exposed wall, not per sq ft of board.
- Spray foam kit: kit price / advertised board feet. Reviewers report real yield well below the claim.
- Timber: priced as a solid layer; multiply by the framing fraction.
- Thicknesses with no listed price scale proportionally from the nearest point (`priceFor`). That is crude for products where price is not proportional to thickness, such as mineral wool boards.

## Confidence

Counts of price entries with a number (separate from `null` entries):

| Region | listed | estimate | null (not sold at retail) |
|---|---|---|---|
| PL | 15 | 23 | 2 |
| US | 9 | 18 | 2 |

`lambda` basis per material is in `conductivityBasis`: declared (retailer/datasheet spec), derived (from a listed R), generic (standard tables), unverified (recalled from the product range, check before relying on it).

## Known gaps

- US OSB, plywood, XPS, studs, membranes, and most finishes are estimates; Home Depot pages were not readable. The Foamular price is for the F-150 sibling.
- PL: no XPS, PIR, wood fibre, Porotherm, silicate block, plaster or render prices. These are estimates, and the wood fibre one uses a UK listing as the anchor.
- Retail prices for the same US item varied by 20 to 60 percent between snapshots (EPS, batts). Treat US prices as a band, not a point.
- Lambda for Rockwool PL products, Knauf Ekoroll, Porotherm, MgO board, Steico Therm is unverified.
- Membrane sd values are typical, not product specific. The variable retarder sd is a range (0.25 to 10 m) stored as one mid value.
- Castorama listings contain obvious typos in places (U values, 0.15 mm vs 15 micrometres).
- Prices are retail, single store. Contractors and builders merchants (PSB, Mrówka, trade counters) are usually 10 to 25 percent lower.

## Refreshing prices

1. Open each material's `sourceUrl` in a browser. Entries with `confidence: 'listed'` have one; update the price points and `retrievedAt`.
2. For `estimate` entries, find a real listing, add the URL, change `confidence` to `'listed'`, and drop the explanatory note.
3. Keep PL prices VAT-inclusive and US prices pre-tax. Convert US per sq ft with `us([[thicknessMm, perSqft]], ...)`.
4. Run `node node_modules/typescript-7/bin/tsc --noEmit` and `bun run lint`.
5. To add a region: extend `Region` and `REGIONS`, add `prices.<region>` to the materials sold there, and add the region to `regions`.
