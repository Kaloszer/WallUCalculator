/**
 * Regional building-materials database for the wall U-value calculator.
 *
 * Thermal data: manufacturer-declared values where verified, EN ISO 10456 /
 * EN 12524 / ASHRAE generic values otherwise. See `conductivityBasis` per item.
 * Prices: material only, per m2 of installed layer. PL = PLN incl. VAT retail,
 * US = USD pre-tax retail. Retrieval date is stored per price entry.
 * Full method and gaps: plan/materials-research.md
 */

export type Region = 'PL' | 'US'

export type MaterialCategory =
  | 'insulation'
  | 'board'
  | 'masonry'
  | 'finish'
  | 'membrane'
  | 'timber'

/** 'listed' = number read from a retailer page; 'estimate' = not verified, see notes. */
export type PriceConfidence = 'listed' | 'estimate'

/**
 * Where the lambda value comes from.
 * declared: manufacturer datasheet or retailer spec for this exact product
 * derived: back-calculated from a listed R value
 * generic: EN ISO 10456 / EN 12524 / ASHRAE table value
 * unverified: recalled from product-line knowledge, check the datasheet before relying on it
 */
export type ConductivityBasis = 'declared' | 'derived' | 'generic' | 'unverified'

export interface RegionInfo {
  name: string
  currency: string
  currencySymbol: string
}

export interface PricePoint {
  thicknessMm: number
  /** Price per m2 of installed layer in the region currency. */
  price: number
}

export interface RegionPrice {
  currency: string
  /** null when the product is not sold or not priced in the region. */
  pricePerM2: PricePoint[] | null
  unit: string
  sourceUrl: string | null
  /** ISO date the price was read or estimated. */
  retrievedAt: string
  confidence: PriceConfidence
  note?: string
}

export interface Material {
  id: string
  name: string
  category: MaterialCategory
  /** Design thermal conductivity, W/mK. */
  conductivity: number
  conductivityBasis: ConductivityBasis
  /** Water vapour diffusion resistance factor (dimensionless). */
  vaporResistance: number
  /** Water vapour diffusion-equivalent air layer thickness in metres, for products specified by sd. */
  sd?: number
  /** kg/m3 */
  density: number
  typicalThicknessesMm: number[]
  /** Cross-section drawing colour. */
  color: string
  isInsulation: boolean
  regions: Region[]
  prices: Partial<Record<Region, RegionPrice>>
  notes: string
}

export const REGIONS: Record<Region, RegionInfo> = {
  PL: { name: 'Poland', currency: 'PLN', currencySymbol: 'zł' },
  US: { name: 'United States', currency: 'USD', currencySymbol: '$' },
}

const RETRIEVED = '2026-12-06'
const SQFT_PER_M2 = 10.7639

const usdPerM2 = (perSqft: number): number => Math.round(perSqft * SQFT_PER_M2 * 100) / 100

type Points = ReadonlyArray<readonly [number, number]>

function pl(
  points: Points | null,
  sourceUrl: string | null,
  confidence: PriceConfidence,
  note?: string,
  unit = 'PLN per m2, VAT incl., material only'
): RegionPrice {
  return {
    currency: 'PLN',
    pricePerM2: points ? points.map(([thicknessMm, price]) => ({ thicknessMm, price })) : null,
    unit,
    sourceUrl,
    retrievedAt: RETRIEVED,
    confidence,
    note,
  }
}

/** Points are [thicknessMm, USD per sq ft]; converted to USD per m2. */
function us(
  pointsPerSqft: Points | null,
  sourceUrl: string | null,
  confidence: PriceConfidence,
  note?: string,
  unit = 'USD per m2 (converted from per sq ft), pre-tax, material only'
): RegionPrice {
  return {
    currency: 'USD',
    pricePerM2: pointsPerSqft
      ? pointsPerSqft.map(([thicknessMm, perSqft]) => ({ thicknessMm, price: usdPerM2(perSqft) }))
      : null,
    unit,
    sourceUrl,
    retrievedAt: RETRIEVED,
    confidence,
    note,
  }
}

const CASTO_WOOL_100 =
  'https://www.castorama.pl/izolacja/cieplna/welna-mineralna.cat?Grubo%C5%9B%C4%87+(mm)=100&Marka=Rockwool'
const CASTO_WOOL_50 =
  'https://www.castorama.pl/izolacja/cieplna/welna-mineralna.cat?Grubo%C5%9B%C4%87+%28mm%29=50'
const CASTO_EPS_CAT = 'https://www.castorama.pl/izolacja/cieplna/styropian.cat'
const CASTO_MASONRY_CAT = 'https://www.castorama.pl/materialy-budowlane/cegly-bloczki-pustaki.cat'
const HD_FOAM_EPS =
  'https://www.homedepot.com/b/Building-Materials-Insulation-Foam-Board-Insulation/EPS/N-5yc1vZbaxxZ1z0w1xr'

export const MATERIALS: Material[] = [
  // ---------------------------------------------------------------- insulation
  {
    id: 'glass-wool-roll-038',
    name: 'Glass wool roll 038 (Isover Uni-Mata)',
    category: 'insulation',
    conductivity: 0.038,
    conductivityBasis: 'declared',
    vaporResistance: 1,
    density: 12,
    typicalThicknessesMm: [50, 100, 150, 200],
    color: '#F2E26B',
    isInsulation: true,
    regions: ['PL'],
    prices: {
      PL: pl(
        [
          [50, 14.48],
          [100, 23.48],
        ],
        'https://www.castorama.pl/welna-isover-uni-mata-38-100-mm-9-m2/5901644645914_CAPL.prd',
        'listed',
        '100 mm from product page (211.32 PLN / 9 m2 roll). 50 mm from the Castorama 50 mm category page.'
      ),
    },
    notes: 'Lambda 0.038 and R 2.63 at 100 mm from the Castorama listing. Density is a typical value for light glass wool rolls.',
  },
  {
    id: 'glass-wool-roll-044',
    name: 'Glass wool roll 044 economy (Knauf Ekoroll)',
    category: 'insulation',
    conductivity: 0.044,
    conductivityBasis: 'unverified',
    vaporResistance: 1,
    density: 10,
    typicalThicknessesMm: [50, 100, 150],
    color: '#E8D95C',
    isInsulation: true,
    regions: ['PL'],
    prices: {
      PL: pl([[50, 9.98]], CASTO_WOOL_50, 'listed', 'Knauf Insulation Ekoroll MPR 44, 18.72 m2 roll, 50 mm. Only the 50 mm size was seen.'),
    },
    notes: 'Lambda taken from the "44" in the product name; not checked against the declaration of performance.',
  },
  {
    id: 'glass-wool-batt-r13-us',
    name: 'Glass wool batt R-13 (3.5 in)',
    category: 'insulation',
    conductivity: 0.039,
    conductivityBasis: 'derived',
    vaporResistance: 1,
    density: 9,
    typicalThicknessesMm: [89],
    color: '#F4A6C0',
    isInsulation: true,
    regions: ['US'],
    prices: {
      US: us(
        [[89, 0.85]],
        'https://www.homedepot.com/p/Owens-Corning-R-13-Kraft-Faced-Fiberglass-Insulation-Batt-15-in-x-93-in-BF10/202676829',
        'listed',
        'Owens Corning BF10, $90.45 per bag of 106.56 sq ft. Other snapshots of the same page showed $0.71 to $0.91 per sq ft.'
      ),
    },
    notes: 'Lambda derived from R-13 over 3.5 in (RSI 2.29). Kraft facing has sd of a few metres in practice; not modelled here. Use the membrane entries for vapour layers.',
  },
  {
    id: 'glass-wool-batt-r15-us',
    name: 'Glass wool batt R-15 high density (3.5 in)',
    category: 'insulation',
    conductivity: 0.0336,
    conductivityBasis: 'derived',
    vaporResistance: 1,
    density: 13,
    typicalThicknessesMm: [89],
    color: '#F08FB0',
    isInsulation: true,
    regions: ['US'],
    prices: {
      US: us(
        [[89, 1.08]],
        'https://homedepot.com/p/Owens-Corning-R-15-Kraft-Faced-Fiberglass-Insulation-Batt-15-in-x-93-in-10-Bags-ME21/315133518',
        'listed',
        'Owens Corning ME21, $72.97 per bag of 67.81 sq ft. Pallet price about $1.25 per sq ft on another snapshot; listings disagree.'
      ),
    },
    notes: 'Lambda derived from R-15 over 3.5 in. The listing did not state thickness; R-15 high density is the 2x4 product.',
  },
  {
    id: 'mineral-wool-roll-037',
    name: 'Stone wool roll 037 (Rockwool Rockroll Plus)',
    category: 'insulation',
    conductivity: 0.037,
    conductivityBasis: 'unverified',
    vaporResistance: 1,
    density: 28,
    typicalThicknessesMm: [100, 150, 200],
    color: '#E6B84A',
    isInsulation: true,
    regions: ['PL'],
    prices: {
      PL: pl(
        [
          [100, 27.48],
          [150, 38.98],
        ],
        CASTO_WOOL_100,
        'listed',
        'Rockroll Plus 100 mm 4.0 m2 pack and 150 mm 3 m2 pack. The 150 mm figure is from the 150 mm category page.'
      ),
    },
    notes: 'Castorama does not show lambda for this product. Value recalled from the Rockwool PL range; verify.',
  },
  {
    id: 'mineral-wool-roll-035',
    name: 'Stone wool roll 035 (Rockwool Rockroll Super)',
    category: 'insulation',
    conductivity: 0.035,
    conductivityBasis: 'unverified',
    vaporResistance: 1,
    density: 40,
    typicalThicknessesMm: [100, 150, 200],
    color: '#D9A93E',
    isInsulation: true,
    regions: ['PL'],
    prices: {
      PL: pl(
        [
          [100, 39.98],
          [150, 46.98],
        ],
        CASTO_WOOL_100,
        'listed',
        'Rockroll Super 100 mm 5 m2 pack and 150 mm 3.5 m2 pack.'
      ),
    },
    notes: 'Lambda not shown by the retailer; recalled from the Rockwool PL range, verify.',
  },
  {
    id: 'mineral-wool-board-036',
    name: 'Stone wool board 036 (Rockwool Rockslab)',
    category: 'insulation',
    conductivity: 0.036,
    conductivityBasis: 'unverified',
    vaporResistance: 1,
    density: 45,
    typicalThicknessesMm: [50, 70, 100, 150],
    color: '#C99A35',
    isInsulation: true,
    regions: ['PL'],
    prices: {
      PL: pl(
        [
          [50, 17.48],
          [100, 35.48],
          [150, 64.98],
        ],
        'https://www.castorama.pl/welna-rockwool-rockslab-acoustic-100-mm-2-44-m2/5901193232375_CAPL.prd',
        'listed',
        'Rockslab Acoustic. 50 mm from category page, 100 mm from product page (86.57 PLN / 2.44 m2), 150 mm from a search result snippet only. Price per mm is not linear across the sizes, so interpolation is rough.'
      ),
    },
    notes: 'Used for partition and cavity-fill boards. Leroy Merlin sells Rockslab Sonic 036 (name carries the lambda). Density varies by grade.',
  },
  {
    id: 'mineral-wool-facade-036',
    name: 'Stone wool facade board (Rockwool Frontrock Super)',
    category: 'insulation',
    conductivity: 0.036,
    conductivityBasis: 'unverified',
    vaporResistance: 1,
    density: 120,
    typicalThicknessesMm: [100, 150, 200],
    color: '#BF8F2E',
    isInsulation: true,
    regions: ['PL'],
    prices: {
      PL: pl(
        [[100, 97.48]],
        'https://www.castorama.pl/izolacja/cieplna/welna-mineralna/welna-skalna.cat',
        'estimate',
        'A search snippet quoted 97.48 PLN per m2 (175.46 PLN per 1.8 m2 pack) at Castorama, but the product page was not opened. Treat as indicative.'
      ),
    },
    notes: 'Dual-density ETICS board. Lambda and density approximate.',
  },
  {
    id: 'mineral-wool-batt-us-r15',
    name: 'Stone wool batt R-15 (Rockwool Comfortbatt)',
    category: 'insulation',
    conductivity: 0.0335,
    conductivityBasis: 'derived',
    vaporResistance: 1,
    density: 40,
    typicalThicknessesMm: [89, 140],
    color: '#C9B27A',
    isInsulation: true,
    regions: ['US'],
    prices: {
      US: us(
        [[89, 1.42]],
        'https://www.homedepot.com/p/ROCKWOOL-R-15-Comfortbatt-3-1-2-in-x-15-in-x-47-in-Fire-Resistant-Stone-Wool-Insulation-Batt-59-7-sq-ft-RXCB351525/202090820',
        'listed',
        'RXCB351525, $84.98 per 59.7 sq ft. Snapshots ranged from $1.38 to $1.51 per sq ft.'
      ),
    },
    notes: 'Lambda derived from R-15 over 3.5 in.',
  },
  {
    id: 'mineral-wool-board-us-comfortboard',
    name: 'Stone wool sheathing board (Rockwool Comfortboard 80)',
    category: 'insulation',
    conductivity: 0.034,
    conductivityBasis: 'derived',
    vaporResistance: 1,
    density: 128,
    typicalThicknessesMm: [38, 51, 76],
    color: '#A89C7C',
    isInsulation: true,
    regions: ['US'],
    prices: {
      US: us(
        [
          [38, 1.7],
          [51, 2.2],
        ],
        null,
        'estimate',
        'No US price could be read (retail pages blocked automated access). Anchor: one Canadian listing at CAD 88.12 per 48 sq ft for 1.5 in (about CAD 1.83 per sq ft). The 2 in figure is scaled.'
      ),
    },
    notes: 'Lambda from R-4.2 per inch. Hydrophobic exterior board.',
  },
  {
    id: 'eps-045',
    name: 'EPS 045 facade (economy)',
    category: 'insulation',
    conductivity: 0.045,
    conductivityBasis: 'unverified',
    vaporResistance: 40,
    density: 12,
    typicalThicknessesMm: [50, 100, 150],
    color: '#FFFFFF',
    isInsulation: true,
    regions: ['PL'],
    prices: {
      PL: pl(
        [
          [50, 11.48],
          [100, 21.98],
        ],
        CASTO_EPS_CAT,
        'listed',
        'Castorama "PRO 45" and "Yetico Gamma" facade boards, 3 m2 / 6 m2 packs. Lambda inferred from the name.'
      ),
    },
    notes: 'Cheapest facade EPS. Fine for walls with a high thickness budget, poor for thin retrofits.',
  },
  {
    id: 'eps-040',
    name: 'EPS 040 white facade',
    category: 'insulation',
    conductivity: 0.04,
    conductivityBasis: 'declared',
    vaporResistance: 40,
    density: 15,
    typicalThicknessesMm: [50, 100, 150, 200, 250],
    color: '#F7F7F7',
    isInsulation: true,
    regions: ['PL'],
    prices: {
      PL: pl(
        [
          [100, 26.98],
          [150, 40.48],
          [200, 53.98],
        ],
        'https://www.castorama.pl/styropian-fasadowy-eps-100-mm-6-szt-/5903771322072_CAPL.prd',
        'listed',
        'Castorama generic white facade EPS, packs of 3, 2 and 1.5 m2. Price is almost exactly 0.27 PLN per m2 per mm.'
      ),
    },
    notes: 'Lambda 0.040 and R 2.5 / 3.75 / 5.0 from the listings. Page also printed U values that are plainly typos. Typical EN 13163 mu range 30 to 70, 40 used.',
  },
  {
    id: 'eps-graphite-033',
    name: 'Graphite EPS 033',
    category: 'insulation',
    conductivity: 0.033,
    conductivityBasis: 'derived',
    vaporResistance: 40,
    density: 15,
    typicalThicknessesMm: [100, 150, 200, 250],
    color: '#8A8A8F',
    isInsulation: true,
    regions: ['PL'],
    prices: {
      PL: pl(
        [
          [100, 29.98],
          [150, 44.98],
          [200, 59.98],
        ],
        'https://www.castorama.pl/styropian-fasadowy-pro-33-100-mm-3-m2/5903771321686_CAPL.prd',
        'listed',
        'Castorama PRO 33. 100 mm from product page, 150 and 200 mm from the category listing.'
      ),
    },
    notes: 'Lambda derived from the listed R 3.03 at 100 mm (the page does not state it). Graphite EPS is not a standard retail item in US big-box stores.',
  },
  {
    id: 'eps-graphite-031',
    name: 'Graphite EPS 031 (passive grade)',
    category: 'insulation',
    conductivity: 0.031,
    conductivityBasis: 'unverified',
    vaporResistance: 40,
    density: 17,
    typicalThicknessesMm: [150, 200, 250, 300],
    color: '#6F6F75',
    isInsulation: true,
    regions: ['PL'],
    prices: {
      PL: pl(
        [
          [150, 47.98],
          [200, 63.98],
        ],
        CASTO_EPS_CAT,
        'listed',
        'Castorama PRO 31 / Yetico Alfa Passive, packs of 2 and 1.5 m2.'
      ),
    },
    notes: 'Lambda inferred from the "31" in the name.',
  },
  {
    id: 'eps-board-us',
    name: 'EPS foam board R-3.85/in',
    category: 'insulation',
    conductivity: 0.0375,
    conductivityBasis: 'derived',
    vaporResistance: 40,
    density: 18,
    typicalThicknessesMm: [25, 51, 76],
    color: '#EDEDED',
    isInsulation: true,
    regions: ['US'],
    prices: {
      US: us(
        [
          [25, 0.5],
          [51, 1.13],
        ],
        HD_FOAM_EPS,
        'listed',
        'Henry R-3.85 1 in 4x8 board at $15.98 on one page, but $20.73 and $25.93 on other snapshots, so the real range is about $0.50 to $0.81 per sq ft. 2 in Henry R-7.7 at $36.30.'
      ),
    },
    notes: 'Lambda derived from R-3.85 per inch. Pricing varies a lot by store.',
  },
  {
    id: 'xps-034',
    name: 'XPS 034 (EU grade)',
    category: 'insulation',
    conductivity: 0.034,
    conductivityBasis: 'unverified',
    vaporResistance: 100,
    density: 35,
    typicalThicknessesMm: [30, 50, 100, 150],
    color: '#6CC4B8',
    isInsulation: true,
    regions: ['PL'],
    prices: {
      PL: pl(
        [
          [50, 38],
          [100, 75],
        ],
        null,
        'estimate',
        'Castorama category pages returned no XPS and Leroy Merlin blocks automated access. Figures are a guess from general market knowledge; check a current listing.'
      ),
    },
    notes: 'Typical EN 13164 values; mu 80 to 250 in EN ISO 10456, 100 used.',
  },
  {
    id: 'xps-us-r5',
    name: 'XPS foam board R-5/in (Foamular)',
    category: 'insulation',
    conductivity: 0.0288,
    conductivityBasis: 'derived',
    vaporResistance: 100,
    density: 28,
    typicalThicknessesMm: [25, 38, 51, 76],
    color: '#F2A7C3',
    isInsulation: true,
    regions: ['US'],
    prices: {
      US: us(
        [
          [25, 0.58],
          [51, 1.2],
        ],
        null,
        'estimate',
        'Anchor: Foamular NGX F-150 1 in 4x8 at $18.52 on a Home Depot page (a sibling of the F-250 product). The 2 in figure is an estimate. Prices seen for the same board varied from $18.52 to $25.73.'
      ),
    },
    notes: 'Lambda derived from R-5 per inch (aged value declared by Owens Corning).',
  },
  {
    id: 'pir-board-pl',
    name: 'PIR board foil-faced 022',
    category: 'insulation',
    conductivity: 0.022,
    conductivityBasis: 'unverified',
    vaporResistance: 60,
    density: 32,
    typicalThicknessesMm: [50, 80, 100, 120, 150],
    color: '#E9C46A',
    isInsulation: true,
    regions: ['PL'],
    prices: {
      PL: pl(
        [
          [50, 65],
          [100, 120],
        ],
        null,
        'estimate',
        'No PL retail price could be read. Rough market level only.'
      ),
    },
    notes: 'Typical declared 0.022 to 0.024 for foil-faced PIR (Kingspan, Recticel, Termo Organika). Facings are vapour tight; mu here is the core value.',
  },
  {
    id: 'pir-board-us',
    name: 'Polyiso board foil-faced R-5.7/in',
    category: 'insulation',
    conductivity: 0.0253,
    conductivityBasis: 'derived',
    vaporResistance: 60,
    density: 32,
    typicalThicknessesMm: [25, 38, 51, 76, 102],
    color: '#E9C46A',
    isInsulation: true,
    regions: ['US'],
    prices: {
      US: us(
        [
          [25, 0.73],
          [51, 1.87],
        ],
        'https://lowes.com/pl/Polyisocyanurate--Foam-board-insulation-Insulation-accessories-Building-supplies/4294858106?refinement=4294837592',
        'listed',
        'Kingspan unfaced 4x8 polyiso at Lowe\'s: $23.48 (1 in) and $59.98 (2 in), seen via search results.'
      ),
    },
    notes: 'Lambda from aged R about 5.7 per inch; thin-slice or unaged values are better, so this is conservative.',
  },
  {
    id: 'wood-fibre-batt-038',
    name: 'Wood fibre batt 038 (Steico Flex)',
    category: 'insulation',
    conductivity: 0.038,
    conductivityBasis: 'declared',
    vaporResistance: 2,
    density: 50,
    typicalThicknessesMm: [60, 100, 140, 180, 220],
    color: '#C79B5F',
    isInsulation: true,
    regions: ['PL'],
    prices: {
      PL: pl([[100, 70]], null, 'estimate', 'No PL retailer price found. Rough level only; verify with a distributor.'),
    },
    notes: 'STEICOflex 038 datasheet (PL) lists 0.038. A 036 grade also exists. US: niche import, no retail price.',
  },
  {
    id: 'wood-fibre-board-therm',
    name: 'Wood fibre sheathing board (Steico Therm)',
    category: 'insulation',
    conductivity: 0.039,
    conductivityBasis: 'unverified',
    vaporResistance: 5,
    density: 110,
    typicalThicknessesMm: [40, 60, 80, 100, 120],
    color: '#A6743F',
    isInsulation: true,
    regions: ['PL'],
    prices: {
      PL: pl(
        [[100, 120]],
        null,
        'estimate',
        'Only a UK listing was found (about GBP 28 per m2 incl. VAT for 100 mm), converted loosely. Not a PL price.'
      ),
    },
    notes: 'Back-ventilated or ETICS wood fibre board. Lambda recalled from the product range, not checked.',
  },
  {
    id: 'cellulose-blown',
    name: 'Cellulose, blown (dense pack)',
    category: 'insulation',
    conductivity: 0.04,
    conductivityBasis: 'generic',
    vaporResistance: 2,
    density: 50,
    typicalThicknessesMm: [89, 140, 200],
    color: '#9A9A8C',
    isInsulation: true,
    regions: ['PL', 'US'],
    prices: {
      PL: pl([[140, 45]], null, 'estimate', 'Material cost only, rough. Normally priced installed by contractors.'),
      US: us([[89, 0.6]], null, 'estimate', 'Rough bag-cost estimate; no listing read.'),
    },
    notes: 'Typical declared 0.039 to 0.041 for dense-pack cavity fill.',
  },
  {
    id: 'spray-foam-closed',
    name: 'Spray foam closed cell',
    category: 'insulation',
    conductivity: 0.023,
    conductivityBasis: 'derived',
    vaporResistance: 60,
    density: 32,
    typicalThicknessesMm: [25, 51, 76, 100],
    color: '#F4D35E',
    isInsulation: true,
    regions: ['US'],
    prices: {
      US: us(
        [
          [25, 2.1],
          [51, 4.2],
        ],
        'https://www.homedepot.com/p/FROTH-PAK-200-Insulation-and-Sealant-Spray-Foam-System-12031949/316253042',
        'listed',
        'DIY Froth-Pak 200 kit: $419 for a claimed 200 board feet (1 in over 200 sq ft). Reviewers report yields well below the claim, so real cost per layer is likely higher. Contractor-installed foam is priced per board foot installed.'
      ),
      PL: pl(null, null, 'estimate', 'Sold almost only as contractor-applied service in Poland; no retail price per m2.'),
    },
    notes: 'Lambda derived from about R-6.2 per inch at kit level.',
  },
  {
    id: 'spray-foam-open',
    name: 'Spray foam open cell',
    category: 'insulation',
    conductivity: 0.038,
    conductivityBasis: 'generic',
    vaporResistance: 4,
    density: 9,
    typicalThicknessesMm: [89, 140, 200],
    color: '#F6E8A6',
    isInsulation: true,
    regions: ['US'],
    prices: {
      US: us([[25, 0.55]], null, 'estimate', 'Rough contractor-level cost per board foot, not a retail listing.'),
      PL: pl(null, null, 'estimate', 'Contractor-applied only; no retail price.'),
    },
    notes: 'About R-3.6 to 3.8 per inch.',
  },

  // -------------------------------------------------------------------- boards
  {
    id: 'osb-3',
    name: 'OSB/3 sheathing',
    category: 'board',
    conductivity: 0.13,
    conductivityBasis: 'generic',
    vaporResistance: 50,
    density: 650,
    typicalThicknessesMm: [9, 11, 12, 15, 18, 22],
    color: '#C8A56B',
    isInsulation: false,
    regions: ['PL', 'US'],
    prices: {
      PL: pl(
        [[12, 24.46]],
        'https://www.castorama.pl/plyta-osb-3-kronobuild-2500-x-1250-x-12-mm-3-125-m2/5902115300134_CAPL.prd',
        'listed',
        'Kronobuild OSB/3 12 mm, 76.44 PLN per 3.125 m2 sheet. Swiss Krono 12 mm was 25.27 PLN per m2. Other thicknesses scale proportionally, which is only approximate.'
      ),
      US: us(
        [[11, 0.55]],
        null,
        'estimate',
        '7/16 in 4x8 sheet. Home Depot pages were not readable and no sheet price came back in search; roughly $17 to $20 per sheet.'
      ),
    },
    notes: 'EN ISO 10456: OSB lambda 0.13, mu 30 (wet) / 50 (dry).',
  },
  {
    id: 'plywood',
    name: 'Plywood',
    category: 'board',
    conductivity: 0.13,
    conductivityBasis: 'generic',
    vaporResistance: 150,
    density: 550,
    typicalThicknessesMm: [9, 12, 15, 18],
    color: '#D8B27A',
    isInsulation: false,
    regions: ['PL', 'US'],
    prices: {
      PL: pl([[12, 40]], null, 'estimate', 'Softwood construction plywood, rough market level.'),
      US: us([[12, 1.0]], null, 'estimate', '1/2 in CDX 4x8, rough market level; not read from a listing.'),
    },
    notes: 'EN ISO 10456: plywood lambda 0.13 at 500 kg/m3, mu 70 (wet) / 200 (dry); 150 used.',
  },
  {
    id: 'gypsum-board',
    name: 'Gypsum board (plasterboard)',
    category: 'board',
    conductivity: 0.25,
    conductivityBasis: 'generic',
    vaporResistance: 10,
    density: 900,
    typicalThicknessesMm: [9.5, 12.5, 15],
    color: '#E4E1D6',
    isInsulation: false,
    regions: ['PL', 'US'],
    prices: {
      PL: pl(
        [[12.5, 14.1]],
        'https://www.castorama.pl/plyta-gipsowa-ognioochronna-norgips-1200-x-2600-mm-12-5-mm-3-12-m2/5907651692576_CAPL.prd',
        'listed',
        'Price is for the fire-rated GKF type (43.98 PLN / 3.12 m2). Standard GKB is a little cheaper; only GKF was found. Seen through a search result.'
      ),
      US: us(
        [[12.7, 0.49]],
        'https://Homedepot.com/b/Building-Materials-Drywall-Drywall-Sheets/4x8/N-5yc1vZbb52Z1z18jbl',
        'listed',
        'USG Sheetrock 1/2 in UltraLight 4x8 at $15.58 per sheet ($13.24 each from 34 sheets). Bulk and single-sheet prices differ.'
      ),
    },
    notes: 'EN ISO 10456: gypsum board lambda 0.25 at 900 kg/m3, mu 4 (wet) / 10 (dry).',
  },
  {
    id: 'fibre-cement-board',
    name: 'Fibre-cement board',
    category: 'board',
    conductivity: 0.35,
    conductivityBasis: 'generic',
    vaporResistance: 40,
    density: 1650,
    typicalThicknessesMm: [8, 10, 12],
    color: '#B9B5AE',
    isInsulation: false,
    regions: ['PL', 'US'],
    prices: {
      PL: pl([[8, 60]], null, 'estimate', 'Rough level for flat sheathing board; not read from a listing.'),
      US: us([[8, 1.2]], null, 'estimate', 'Cement backer or fibre-cement panel, rough; not read from a listing.'),
    },
    notes: 'Generic value; manufacturers quote 0.25 to 0.45 depending on density.',
  },
  {
    id: 'mgo-board',
    name: 'Magnesium oxide (MgO) board',
    category: 'board',
    conductivity: 0.25,
    conductivityBasis: 'unverified',
    vaporResistance: 20,
    density: 1050,
    typicalThicknessesMm: [8, 10, 12, 15],
    color: '#CFC4A8',
    isInsulation: false,
    regions: ['PL', 'US'],
    prices: {
      PL: pl([[10, 75]], null, 'estimate', 'Rough level; MgO board is a specialist item in Poland.'),
      US: us([[10, 1.8]], null, 'estimate', 'Rough level; not read from a listing.'),
    },
    notes: 'Properties vary widely between makers (lambda 0.2 to 0.35). Check the datasheet of the actual product.',
  },

  // ------------------------------------------------------------------ masonry
  {
    id: 'solid-clay-brick',
    name: 'Solid clay brick (full brick)',
    category: 'masonry',
    conductivity: 0.77,
    conductivityBasis: 'generic',
    vaporResistance: 10,
    density: 1800,
    typicalThicknessesMm: [120, 250, 380],
    color: '#B5543C',
    isInsulation: false,
    regions: ['PL'],
    prices: {
      PL: pl(
        [
          [120, 153],
          [250, 306],
        ],
        CASTO_MASONRY_CAT,
        'listed',
        '2.98 PLN per 250x120x65 brick. About 51.3 bricks per m2 for a 120 mm wall (10 mm joints), 102.6 for 250 mm. Mortar excluded.'
      ),
      US: us(null, null, 'estimate', 'Structural solid brick is not a normal US wall build-up; see brick veneer.'),
    },
    notes: 'EN 12524 ceramic brick at 1800 kg/m3: 0.77 W/mK.',
  },
  {
    id: 'hollow-ceramic-block-25',
    name: 'Hollow ceramic block (Porotherm 25 P+W type)',
    category: 'masonry',
    conductivity: 0.18,
    conductivityBasis: 'unverified',
    vaporResistance: 10,
    density: 800,
    typicalThicknessesMm: [250, 300, 380, 440],
    color: '#C96F4A',
    isInsulation: false,
    regions: ['PL'],
    prices: {
      PL: pl(
        [
          [250, 135],
          [300, 165],
          [380, 210],
        ],
        null,
        'estimate',
        'No Porotherm price found on Castorama or in search. Estimate is block price per m2 of wall, without mortar. Castorama sells older-style CP/PC hollow blocks with much higher lambda.'
      ),
    },
    notes: 'Equivalent homogeneous lambda for the tongue-and-groove P+W block with insulating-grade fill; actual values range from about 0.13 (filled) to 0.25. Confirm with the Wienerberger datasheet.',
  },
  {
    id: 'aac-600',
    name: 'Aerated concrete 600 (Ytong / Solbet PP4)',
    category: 'masonry',
    conductivity: 0.16,
    conductivityBasis: 'generic',
    vaporResistance: 8,
    density: 600,
    typicalThicknessesMm: [115, 180, 240, 300],
    color: '#D6D3CA',
    isInsulation: false,
    regions: ['PL'],
    prices: {
      PL: pl(
        [
          [50, 32.33],
          [75, 48.17],
          [100, 63.17],
          [115, 69.83],
          [240, 124.83],
        ],
        CASTO_MASONRY_CAT,
        'listed',
        'Castorama Ytong blocks 20x60 cm face: 240 mm at 14.98 PLN per block (124.83 PLN per m2), 115 mm 8.38 PLN. Glue and mortar excluded.'
      ),
      US: us(null, null, 'estimate', 'AAC is rare in the US (Aercon, Contec, specialist dealers) and has no big-box retail price.'),
    },
    notes: 'Class not stated on the Castorama page for 240 mm; secondary source says PP4/0.6. Generic AAC 600 lambda about 0.16 to 0.18.',
  },
  {
    id: 'aac-400',
    name: 'Aerated concrete 400 (Ytong Energo / Solbet 400)',
    category: 'masonry',
    conductivity: 0.1,
    conductivityBasis: 'unverified',
    vaporResistance: 8,
    density: 400,
    typicalThicknessesMm: [240, 300, 365, 420],
    color: '#E2E0D8',
    isInsulation: false,
    regions: ['PL'],
    prices: {
      PL: pl(
        [
          [240, 150],
          [365, 244],
        ],
        null,
        'estimate',
        'Only data point: Ytong EnergoUltra+ 365 mm at 243.53 PLN per m2 on Castorama (a lower-lambda product than plain 400). 240 mm figure is a guess.'
      ),
    },
    notes: 'Lambda for plain 400 kg/m3 block; Ytong Energo+ is lower (about 0.08).',
  },
  {
    id: 'silicate-block',
    name: 'Calcium silicate block (Silka)',
    category: 'masonry',
    conductivity: 0.99,
    conductivityBasis: 'generic',
    vaporResistance: 15,
    density: 1800,
    typicalThicknessesMm: [120, 180, 240],
    color: '#E8E4DA',
    isInsulation: false,
    regions: ['PL'],
    prices: {
      PL: pl(
        [
          [120, 80],
          [180, 115],
          [240, 150],
        ],
        null,
        'estimate',
        'No silicate block listing found. Rough level for full blocks, without mortar.'
      ),
    },
    notes: 'EN 12524: calcium silicate at 1800 kg/m3 about 0.99 W/mK. Hollow Silka E blocks are lower.',
  },
  {
    id: 'concrete-block-cmu',
    name: 'Concrete block 8 in (CMU, hollow)',
    category: 'masonry',
    conductivity: 1.0,
    conductivityBasis: 'generic',
    vaporResistance: 25,
    density: 1300,
    typicalThicknessesMm: [92, 143, 194, 295],
    color: '#9A9A98',
    isInsulation: false,
    regions: ['US'],
    prices: {
      US: {
        currency: 'USD',
        pricePerM2: [{ thicknessMm: 194, price: 22.28 }],
        unit: 'USD per m2 of wall face, pre-tax, block only',
        sourceUrl: 'https://www.homedepot.com/p/8-in-x-8-in-x-16-in-Concrete-Block-597767/202532685',
        retrievedAt: RETRIEVED,
        confidence: 'listed',
        note: '$1.84 per 8x8x16 block, 0.0826 m2 face per block incl. joint. Search results showed other 8x8x16 blocks from $1.78 to $3.61. Mortar and grout excluded.',
      },
    },
    notes: 'Equivalent homogeneous lambda for an ungrouted hollow normal-weight block (ASHRAE R about 1.1 per 8 in); grouted cores conduct more.',
  },
  {
    id: 'reinforced-concrete',
    name: 'Reinforced concrete',
    category: 'masonry',
    conductivity: 2.3,
    conductivityBasis: 'generic',
    vaporResistance: 100,
    density: 2400,
    typicalThicknessesMm: [150, 200, 250, 300],
    color: '#7D7D7D',
    isInsulation: false,
    regions: ['PL', 'US'],
    prices: {
      PL: pl([[200, 150]], null, 'estimate', 'Ready-mix plus rebar at about 740 PLN per m3. Formwork and labour excluded.'),
      US: us([[200, 5.5]], null, 'estimate', 'Ready-mix plus rebar at about $300 per m3. Formwork and labour excluded.'),
    },
    notes: 'EN ISO 10456: concrete 2400 kg/m3 with 1 percent steel: 2.3 W/mK; mu 80 (wet) to 130 (dry).',
  },

  // ------------------------------------------------------------------ finishes
  {
    id: 'gypsum-plaster',
    name: 'Gypsum plaster (interior)',
    category: 'finish',
    conductivity: 0.4,
    conductivityBasis: 'generic',
    vaporResistance: 10,
    density: 1000,
    typicalThicknessesMm: [10, 15],
    color: '#EFEBE0',
    isInsulation: false,
    regions: ['PL'],
    prices: {
      PL: pl([[10, 9]], null, 'estimate', 'About 9 kg per m2 at 10 mm and about 1 PLN per kg.'),
    },
    notes: 'EN ISO 10456: gypsum plaster 1000 kg/m3 about 0.4 W/mK. Wet plaster is rare in US new construction, which uses drywall.',
  },
  {
    id: 'lime-cement-plaster',
    name: 'Lime-cement plaster',
    category: 'finish',
    conductivity: 0.87,
    conductivityBasis: 'generic',
    vaporResistance: 15,
    density: 1800,
    typicalThicknessesMm: [15, 20],
    color: '#D8D3C6',
    isInsulation: false,
    regions: ['PL'],
    prices: {
      PL: pl([[15, 18]], null, 'estimate', 'Dry mortar at roughly 0.65 PLN per kg and 27 kg per m2 at 15 mm.'),
    },
    notes: 'EN ISO 10456 lime-cement plaster 1800 kg/m3.',
  },
  {
    id: 'cement-render',
    name: 'Cement render / stucco',
    category: 'finish',
    conductivity: 1.0,
    conductivityBasis: 'generic',
    vaporResistance: 25,
    density: 1900,
    typicalThicknessesMm: [15, 20, 22],
    color: '#B3AFA6',
    isInsulation: false,
    regions: ['PL', 'US'],
    prices: {
      PL: pl([[20, 24]], null, 'estimate', 'Dry mortar cost for 20 mm; not read from a listing.'),
      US: us([[22, 1.0]], null, 'estimate', 'Three-coat stucco, materials only, rough.'),
    },
    notes: 'EN ISO 10456 cement mortar / render 1900 kg/m3 about 1.0 W/mK.',
  },
  {
    id: 'thin-silicone-render',
    name: 'Thin silicone / acrylic render',
    category: 'finish',
    conductivity: 0.8,
    conductivityBasis: 'generic',
    vaporResistance: 40,
    density: 1800,
    typicalThicknessesMm: [2, 3],
    color: '#E6DFD0',
    isInsulation: false,
    regions: ['PL', 'US'],
    prices: {
      PL: pl([[3, 22]], null, 'estimate', 'About 3 to 4 kg per m2 of ready-mixed render at 5 to 7 PLN per kg; excludes primer and base coat.'),
      US: us([[3, 0.8]], null, 'estimate', 'EIFS finish coat, rough; excludes base coat and mesh.'),
    },
    notes: 'Layer is so thin it hardly changes U; mu 20 to 80 depending on binder. Silicone is the most open.',
  },
  {
    id: 'wood-cladding',
    name: 'Timber cladding (boards)',
    category: 'finish',
    conductivity: 0.13,
    conductivityBasis: 'generic',
    vaporResistance: 50,
    density: 500,
    typicalThicknessesMm: [19, 22, 25],
    color: '#A57444',
    isInsulation: false,
    regions: ['PL', 'US'],
    prices: {
      PL: pl([[19, 65]], null, 'estimate', 'Pine or spruce cladding, rough; larch costs more.'),
      US: us([[19, 3.2]], null, 'estimate', 'Cedar or similar, rough; not read from a listing.'),
    },
    notes: 'EN ISO 10456 softwood 500 kg/m3: 0.13 W/mK.',
  },
  {
    id: 'vinyl-siding',
    name: 'Vinyl siding',
    category: 'finish',
    conductivity: 0.17,
    conductivityBasis: 'generic',
    vaporResistance: 20000,
    density: 1390,
    typicalThicknessesMm: [1],
    color: '#D9D6C9',
    isInsulation: false,
    regions: ['PL', 'US'],
    prices: {
      PL: pl([[1, 70]], null, 'estimate', 'PVC facade panels, rough.'),
      US: us([[1, 1.6]], null, 'estimate', 'Builder grade, about $160 per 100 sq ft, rough.'),
    },
    notes: 'PVC lambda 0.17 per EN ISO 10456. Siding is lapped and ventilated, so its mu has no practical effect on walls.',
  },
  {
    id: 'fibre-cement-siding',
    name: 'Fibre-cement siding',
    category: 'finish',
    conductivity: 0.35,
    conductivityBasis: 'generic',
    vaporResistance: 40,
    density: 1400,
    typicalThicknessesMm: [8, 10, 12],
    color: '#A8B0B5',
    isInsulation: false,
    regions: ['PL', 'US'],
    prices: {
      PL: pl([[10, 130]], null, 'estimate', 'Cedral-type board, rough; not read from a listing.'),
      US: us(
        [[8, 1.86]],
        'https://www.homedepot.com/p/James-Hardie-Hardie-Plank-HZ10-8-25-in-x-144-in-Primed-Cedarmill-Fiber-Cement-Lap-Siding-215572/100064049',
        'listed',
        'HardiePlank HZ10 8.25 in x 12 ft primed at $13.48 per plank; 7.25 sq ft of wall exposure per plank. Another store showed $12.25.'
      ),
    },
    notes: 'Primed board only. Trim, nails and paint excluded.',
  },
  {
    id: 'brick-veneer',
    name: 'Brick veneer (facing brick)',
    category: 'finish',
    conductivity: 0.9,
    conductivityBasis: 'generic',
    vaporResistance: 15,
    density: 1900,
    typicalThicknessesMm: [90, 120],
    color: '#A8452F',
    isInsulation: false,
    regions: ['PL', 'US'],
    prices: {
      PL: pl(
        [[120, 117]],
        CASTO_MASONRY_CAT,
        'listed',
        'Lode facing brick 250x120x65 at 2.28 PLN each (lowest price shown), about 51.3 bricks per m2. Mortar excluded.'
      ),
      US: us([[92, 4.5]], null, 'estimate', 'Modular face brick at about $0.65 each and 6.75 per sq ft, rough; mortar excluded.'),
    },
    notes: 'Clinker and facing brick are denser than common brick; 0.9 is a middle value.',
  },

  // ----------------------------------------------------------------- membranes
  {
    id: 'pe-vapour-barrier',
    name: 'PE vapour barrier foil',
    category: 'membrane',
    conductivity: 0.33,
    conductivityBasis: 'generic',
    vaporResistance: 250000,
    sd: 50,
    density: 980,
    typicalThicknessesMm: [0.2],
    color: '#4A7FB5',
    isInsulation: false,
    regions: ['PL', 'US'],
    prices: {
      PL: pl(
        [[0.15, 3.48]],
        'https://www.castorama.pl/folia-paroizolacyjna-volden-0-15-mm-20-m2/5063022038333_CAPL.prd',
        'listed',
        'Volden foil, 69.60 PLN per 20 m2 roll. The title says 0.15 mm but the spec table says 15 micrometres; thickness is unclear. Overlaps and tape add roughly 10 to 15 percent.'
      ),
      US: us([[0.15, 0.07]], null, 'estimate', '6 mil polyethylene sheeting, rough; not read from a listing.'),
    },
    notes: 'sd 50 m is a typical figure for 0.2 mm PE; datasheets run from 20 to over 100 m. Lambda is irrelevant at this thickness.',
  },
  {
    id: 'variable-vapour-retarder',
    name: 'Variable vapour retarder (smart membrane)',
    category: 'membrane',
    conductivity: 0.17,
    conductivityBasis: 'generic',
    vaporResistance: 5000,
    sd: 2,
    density: 400,
    typicalThicknessesMm: [0.4],
    color: '#7FB069',
    isInsulation: false,
    regions: ['PL', 'US'],
    prices: {
      PL: pl([[0.4, 12]], null, 'estimate', 'Rough level for Intello/Majrex-type membranes per m2 incl. VAT; not read from a listing.'),
      US: us([[0.4, 0.3]], null, 'estimate', 'Rough level for MemBrain-type film; not read from a listing.'),
    },
    notes: 'sd varies with humidity, from about 0.25 m (wet) to 10 m (dry). 2 m is a mid value; a calculator should treat this as a range.',
  },
  {
    id: 'breather-membrane',
    name: 'Breather / house wrap membrane',
    category: 'membrane',
    conductivity: 0.17,
    conductivityBasis: 'generic',
    vaporResistance: 40,
    sd: 0.02,
    density: 400,
    typicalThicknessesMm: [0.5],
    color: '#E8E8E8',
    isInsulation: false,
    regions: ['PL', 'US'],
    prices: {
      PL: pl([[0.5, 5]], null, 'estimate', 'Wind-barrier membrane, rough level per m2 incl. VAT.'),
      US: us([[0.5, 0.12]], null, 'estimate', 'Tyvek-type wrap, rough; not read from a listing.'),
    },
    notes: 'sd of 0.02 m is typical for a wind and water barrier, open to vapour.',
  },

  // -------------------------------------------------------------------- timber
  {
    id: 'softwood-stud',
    name: 'Softwood stud / timber',
    category: 'timber',
    conductivity: 0.13,
    conductivityBasis: 'generic',
    vaporResistance: 50,
    density: 500,
    typicalThicknessesMm: [38, 45, 89, 140, 184],
    color: '#C69C6D',
    isInsulation: false,
    regions: ['PL', 'US'],
    prices: {
      PL: pl(
        [
          [45, 63],
          [95, 133],
        ],
        null,
        'estimate',
        'Priced as a solid layer at about 1400 PLN per m3. Studs cover only 10 to 20 percent of the wall; multiply by the framing fraction.'
      ),
      US: us(
        [[89, 3.5]],
        null,
        'estimate',
        'Priced as a solid layer at about $420 per m3 (2x4 stud near $3.5). Multiply by the framing fraction. Not read from a listing.'
      ),
    },
    notes: 'EN ISO 10456 softwood 500 kg/m3: 0.13 W/mK, mu 20 (wet) / 50 (dry).',
  },
]

export function getMaterialsForRegion(region: Region): Material[] {
  return MATERIALS.filter((m) => m.regions.includes(region))
}

/**
 * Price per m2 of a material at a given thickness.
 * Interpolates linearly per mm between listed thicknesses; outside the listed
 * range (and for single-point entries) it scales proportionally from the
 * nearest listed thickness. Returns null when no price exists for the region.
 */
export function priceFor(
  material: Material,
  region: Region,
  thicknessMm: number
): { price: number; currency: string } | null {
  const entry = material.prices[region]
  if (!entry || !entry.pricePerM2 || entry.pricePerM2.length === 0) return null
  if (!Number.isFinite(thicknessMm) || thicknessMm <= 0) return null

  const pts = [...entry.pricePerM2].sort((a, b) => a.thicknessMm - b.thicknessMm)
  const first = pts[0]
  const last = pts[pts.length - 1]
  const round2 = (n: number): number => Math.round(n * 100) / 100

  if (thicknessMm <= first.thicknessMm) {
    return { price: round2((first.price * thicknessMm) / first.thicknessMm), currency: entry.currency }
  }
  if (thicknessMm >= last.thicknessMm) {
    return { price: round2((last.price * thicknessMm) / last.thicknessMm), currency: entry.currency }
  }
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i]
    const b = pts[i + 1]
    if (thicknessMm >= a.thicknessMm && thicknessMm <= b.thicknessMm) {
      const f = (thicknessMm - a.thicknessMm) / (b.thicknessMm - a.thicknessMm)
      return { price: round2(a.price + f * (b.price - a.price)), currency: entry.currency }
    }
  }
  return null
}
