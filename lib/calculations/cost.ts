/**
 * Material cost per m² of wall, from the regional price list in
 * lib/data/regionalMaterials.ts. Built-in generic materials are priced with a
 * typical product of the same kind, and flagged as such.
 */

import { MATERIALS as REGIONAL, REGIONS, priceFor, type Material, type Region } from '../data/regionalMaterials';

export type { Region };
export { REGIONS };

/** Typical regional products standing in for the built-in generic materials, first priced one wins */
const STAND_INS: Record<string, string[]> = {
  Brick: ['solid-clay-brick', 'brick-veneer'],
  Concrete: ['reinforced-concrete'],
  'Gypsum Board': ['gypsum-board'],
  Plywood: ['plywood'],
  OSB: ['osb-3'],
  'Wood Fibre Board': ['wood-fibre-board-therm'],
  Plaster: ['gypsum-plaster', 'cement-render'],
  'Mineral Wool λ0.036': ['mineral-wool-roll-037', 'mineral-wool-batt-us-r15'],
  'Mineral Wool λ0.034': ['mineral-wool-roll-035', 'mineral-wool-batt-us-r15'],
  'Insulation Foam': ['pir-board-pl', 'pir-board-us'],
  'Cellulose Insulation': ['cellulose-blown'],
  Fiberglass: ['glass-wool-roll-038', 'glass-wool-batt-r13-us'],
  'XPS Foam': ['xps-034', 'xps-us-r5'],
  'EPS Foam': ['eps-040', 'eps-board-us'],
  'Service Space': ['glass-wool-roll-038', 'glass-wool-batt-r13-us'],
  Windbreak: ['breather-membrane'],
  'Vapour Barrier': ['pe-vapour-barrier'],
  Vinyl: ['vinyl-siding'],
};

const byId = new Map(REGIONAL.map((m) => [m.id, m]));
const byName = new Map(REGIONAL.map((m) => [m.name, m]));

export interface LayerCost {
  price: number;
  currency: string;
  /** True when the price is a retailer estimate rather than a listed price */
  estimate: boolean;
  /** Set when a typical product stood in for a generic material */
  standIn?: string;
}

/** The regional product used to price a layer, if any */
export function pricedProduct(materialName: string, region: Region): { product: Material; standIn: boolean } | null {
  const direct = byName.get(materialName);
  if (direct?.prices[region]?.pricePerM2) return { product: direct, standIn: false };
  for (const id of STAND_INS[materialName] ?? []) {
    const m = byId.get(id);
    if (m?.prices[region]?.pricePerM2) return { product: m, standIn: true };
  }
  return null;
}

export function layerCost(layer: { material: string; thickness: number }, region: Region): LayerCost | null {
  if (!layer.material || !(layer.thickness > 0)) return null;
  const found = pricedProduct(layer.material, region);
  if (!found) return null;
  const { product, standIn } = found;
  // Membranes are sold by area: their price doesn't depend on the thickness typed in
  const thickness = product.category === 'membrane' ? product.typicalThicknessesMm[0] : layer.thickness;
  const p = priceFor(product, region, thickness);
  if (!p) return null;
  return {
    price: p.price,
    currency: p.currency,
    estimate: product.prices[region]?.confidence !== 'listed' || standIn,
    standIn: standIn ? product.name : undefined,
  };
}

export interface WallCost {
  total: number;
  currency: string;
  symbol: string;
  perLayer: (LayerCost | null)[];
  /** Layers that have a material but no price */
  unpriced: number;
  /** Some of the total comes from estimates or stand-in products */
  approximate: boolean;
}

export function wallCost(layers: { material: string; thickness: number }[], region: Region): WallCost {
  const perLayer = layers.map((l) => layerCost(l, region));
  const info = REGIONS[region];
  return {
    total: perLayer.reduce((s, c) => s + (c?.price ?? 0), 0),
    currency: info.currency,
    symbol: info.currencySymbol,
    perLayer,
    unpriced: layers.filter((l, i) => l.material && l.thickness > 0 && !perLayer[i]).length,
    approximate: perLayer.some((c) => c?.estimate),
  };
}

export function formatMoney(value: number, region: Region): string {
  const { currencySymbol } = REGIONS[region];
  const rounded = Math.abs(value) >= 100 ? Math.round(value) : Math.round(value * 10) / 10;
  const text = rounded.toLocaleString(region === 'PL' ? 'pl-PL' : 'en-US');
  return region === 'PL' ? `${text} ${currencySymbol}` : `${currencySymbol}${text}`;
}

/** Guess a region from the browser language; null means no prices until the user picks one */
export function guessRegion(): Region | null {
  if (typeof navigator === 'undefined') return null;
  const lang = navigator.language || '';
  if (/^pl/i.test(lang)) return 'PL';
  if (/^en-US$/i.test(lang)) return 'US';
  return null;
}

/** Total material cost per m² in the region's currency (unpriced layers count as 0) */
export function calculateTotalCost(layers: { material: string; thickness: number }[], region: Region = 'US'): number {
  return wallCost(layers, region).total;
}

/** Summary used by saved assemblies and reports */
export function calculateThermalPerformance(
  layers: { material: string; thickness: number }[],
  totalRValue: number,
  region: Region = 'US'
): { totalRValue: number; uValue: number; totalCost: number; costEffectiveness: number } {
  const totalCost = calculateTotalCost(layers, region);
  return {
    totalRValue,
    uValue: totalRValue > 0 ? 1 / totalRValue : 0,
    totalCost,
    // m²K/W per 100 units of currency
    costEffectiveness: totalCost > 0 ? (totalRValue / totalCost) * 100 : 0,
  };
}
