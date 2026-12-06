/**
 * Hygrothermal calculations: temperature profile and interstitial condensation.
 *
 * This is the single implementation used by the charts, the moisture timeline
 * and the condensation alerts. It follows ISO 13788 (Glaser method):
 *
 * - temperatures from thermal resistances, including Rsi/Rse
 * - vapour pressure from the sd-values (μ·d) of each layer
 * - where the straight vapour pressure line would cross saturation, the actual
 *   profile is the "taut string" under the saturation curve (its lower convex
 *   hull), and the kinks are condensation planes
 * - condensation/evaporation rates from the vapour flux difference, with
 *   δ0 = 2·10⁻¹⁰ kg/(m·s·Pa)
 */

import type { StudWallConfig, WallComponent } from '../types/domain';
import { MATERIALS } from '../constants/materials';
import { calculateLayerResistances, RSE, RSI } from './rValue';

/** Vapour permeability of still air, kg/(m·s·Pa) (ISO 13788) */
export const DELTA_0 = 2e-10;
/** Internal surface resistance for surface-humidity assessment (ISO 13788) */
export const RSI_SURFACE = 0.25;
/** Number of sub-slices per layer for the profile (captures condensation zones) */
const SLICES_PER_LAYER = 8;

const SECONDS_PER_MONTH = (365.25 / 12) * 24 * 3600;

type ComponentLike = WallComponent | Omit<WallComponent, 'id'>;

/** Saturation vapour pressure in Pa (ISO 13788 Annex E, over water / ice) */
export function saturationPressure(t: number): number {
  return t >= 0
    ? 610.5 * Math.exp((17.269 * t) / (237.3 + t))
    : 610.5 * Math.exp((21.875 * t) / (265.5 + t));
}

/** Dew point in °C for a given air temperature and relative humidity (%) */
export function dewPoint(t: number, rh: number): number {
  const p = (Math.min(Math.max(rh, 0.01), 100) / 100) * saturationPressure(t);
  const x = Math.log(p / 610.5);
  const overWater = (237.3 * x) / (17.269 - x);
  return overWater >= 0 ? overWater : (265.5 * x) / (21.875 - x);
}

/** Vapour diffusion resistance factor μ for a layer, falling back to the material library */
export function resolveMu(component: ComponentLike): number {
  if (typeof component.vaporResistance === 'number' && component.vaporResistance > 0) {
    return component.vaporResistance;
  }
  const fromLibrary = MATERIALS.find((m) => m.name === component.material)?.vaporResistance;
  return fromLibrary && fromLibrary > 0 ? fromLibrary : 1;
}

/** Equivalent air layer thickness sd = μ·d in metres */
export function sdValue(component: ComponentLike): number {
  const d = Math.max(component.thickness, 0) / 1000;
  return resolveMu(component) * d;
}

/** A point through the wall, from the inside surface (x = 0) outwards */
export interface ProfileNode {
  /** Distance from the inside surface, mm */
  x: number;
  /** Cumulative sd from the inside, m */
  sd: number;
  /** Temperature, °C */
  temperature: number;
  /** Saturation vapour pressure, Pa */
  saturationPressure: number;
  /** Actual vapour pressure (after Glaser correction), Pa */
  vaporPressure: number;
  /** Index of the layer this node belongs to (-1 for the inside surface) */
  layer: number;
  /** True when this node sits on a layer boundary (or a surface) */
  isInterface: boolean;
}

export interface CondensationPlane {
  nodeIndex: number;
  /** Layer index where condensation occurs */
  layer: number;
  /** Distance from inside surface, mm */
  x: number;
  /** Condensation rate, kg/(m²·s); negative means evaporation */
  rate: number;
}

export interface HygrothermalProfile {
  nodes: ProfileNode[];
  /** Total thermal resistance including surface resistances, m²K/W */
  totalR: number;
  /** Total sd of the wall, m */
  totalSd: number;
  insideVaporPressure: number;
  outsideVaporPressure: number;
  /** Planes where moisture condenses (or evaporates when pinned) */
  planes: CondensationPlane[];
  /** Net condensation rate over the whole wall, kg/(m²·s) */
  netRate: number;
  /** Inside surface temperature with Rsi = 0.25 (surface humidity check), °C */
  surfaceTemperature: number;
  /** Relative humidity at the inside surface, % */
  surfaceRH: number;
}

export interface Conditions {
  insideTemp: number;
  insideRH: number;
  outsideTemp: number;
  outsideRH: number;
}

/**
 * Temperature and saturation pressure profile without any vapour analysis.
 * Returns nodes with vaporPressure set to the uncorrected linear profile.
 */
export function calculateProfile(
  components: ComponentLike[],
  studConfig: StudWallConfig | undefined,
  conditions: Conditions,
  pinned: ReadonlySet<number> = new Set()
): HygrothermalProfile {
  const { insideTemp: ti, outsideTemp: te } = conditions;
  const layerR = calculateLayerResistances(components, studConfig);
  const totalR = RSI + layerR.reduce((a, b) => a + b, 0) + RSE;
  const dT = ti - te;

  const pIn = (clampRH(conditions.insideRH) / 100) * saturationPressure(ti);
  const pOut = (clampRH(conditions.outsideRH) / 100) * saturationPressure(te);

  const nodes: ProfileNode[] = [];
  let x = 0;
  let r = RSI;
  let sd = 0;
  const tempAt = (rCum: number) => (totalR > 0 ? ti - (rCum / totalR) * dT : ti);

  nodes.push(makeNode(0, 0, tempAt(r), -1, true));
  components.forEach((component, layer) => {
    const thickness = Math.max(component.thickness, 0);
    const slices = thickness > 0 ? SLICES_PER_LAYER : 1;
    const layerSd = sdValue(component);
    for (let s = 1; s <= slices; s++) {
      const f = 1 / slices;
      x += thickness * f;
      r += layerR[layer] * f;
      sd += layerSd * f;
      nodes.push(makeNode(x, sd, tempAt(r), layer, s === slices));
    }
  });

  const totalSd = sd;
  const { pressures, planes } = glaserProfile(nodes, pIn, pOut, totalSd, pinned);
  nodes.forEach((n, i) => (n.vaporPressure = pressures[i]));

  const surfaceTemperature = totalR > 0 ? ti - (RSI_SURFACE / (totalR - RSI + RSI_SURFACE)) * dT : ti;
  const surfaceRH = Math.min(100, (pIn / saturationPressure(surfaceTemperature)) * 100);

  return {
    nodes,
    totalR,
    totalSd,
    insideVaporPressure: pIn,
    outsideVaporPressure: pOut,
    planes,
    netRate: planes.reduce((sum, p) => sum + p.rate, 0),
    surfaceTemperature,
    surfaceRH,
  };
}

function makeNode(x: number, sd: number, temperature: number, layer: number, isInterface: boolean): ProfileNode {
  return { x, sd, temperature, saturationPressure: saturationPressure(temperature), vaporPressure: 0, layer, isInterface };
}

function clampRH(rh: number): number {
  return Math.min(Math.max(rh, 0), 100);
}

interface HullPoint {
  sd: number;
  p: number;
  node: number; // -1 for the inside air, -2 for the outside air
}

/**
 * Vapour pressure through the wall per the Glaser method.
 *
 * Interior nodes cap the pressure at saturation. Pinned nodes (planes that
 * still hold moisture from earlier months) are forced to saturation.
 */
function glaserProfile(
  nodes: ProfileNode[],
  pIn: number,
  pOut: number,
  totalSd: number,
  pinned: ReadonlySet<number>
): { pressures: number[]; planes: CondensationPlane[] } {
  const n = nodes.length;
  if (totalSd <= 0) {
    // No vapour resistance anywhere: the wall is open, pressure falls straight to outside.
    return { pressures: nodes.map((_, i) => (i === 0 ? pIn : pOut)), planes: [] };
  }

  // Split the wall at pinned nodes; each segment is a taut string between fixed ends.
  const anchors: HullPoint[] = [{ sd: 0, p: pIn, node: -1 }];
  for (let i = 0; i < n; i++) {
    if (pinned.has(i)) anchors.push({ sd: nodes[i].sd, p: nodes[i].saturationPressure, node: i });
  }
  anchors.push({ sd: totalSd, p: pOut, node: -2 });

  const vertices: HullPoint[] = [anchors[0]];
  for (let a = 0; a < anchors.length - 1; a++) {
    const start = anchors[a];
    const end = anchors[a + 1];
    const candidates: HullPoint[] = [start];
    for (let i = 0; i < n; i++) {
      const node = nodes[i];
      if (pinned.has(i)) continue;
      if (node.sd <= start.sd || node.sd >= end.sd) continue;
      candidates.push({ sd: node.sd, p: node.saturationPressure, node: i });
    }
    candidates.push(end);
    const hull = lowerHull(candidates);
    vertices.push(...hull.slice(1));
  }

  // Interpolate the actual pressure at every node along the hull polyline.
  const pressures = nodes.map((node) => interpolate(vertices, node.sd));

  // Nodes sharing sd with an anchor (e.g. zero-μ layers) take the anchor value, but never exceed saturation.
  nodes.forEach((node, i) => {
    pressures[i] = Math.min(pressures[i], Math.max(node.saturationPressure, 0));
  });
  pressures[0] = Math.min(pIn, nodes[0].saturationPressure);

  const planes: CondensationPlane[] = [];
  for (let v = 1; v < vertices.length - 1; v++) {
    const prev = vertices[v - 1];
    const cur = vertices[v];
    const next = vertices[v + 1];
    if (cur.node < 0) continue;
    const fluxIn = cur.sd > prev.sd ? (DELTA_0 * (prev.p - cur.p)) / (cur.sd - prev.sd) : 0;
    const fluxOut = next.sd > cur.sd ? (DELTA_0 * (cur.p - next.p)) / (next.sd - cur.sd) : 0;
    const rate = fluxIn - fluxOut;
    if (Math.abs(rate) < 1e-15 && !pinned.has(cur.node)) continue;
    planes.push({ nodeIndex: cur.node, layer: nodes[cur.node].layer, x: nodes[cur.node].x, rate });
  }
  return { pressures, planes };
}

/** Lower convex hull of points sorted by sd (endpoints are always kept). */
function lowerHull(points: HullPoint[]): HullPoint[] {
  const sorted = [...points].sort((a, b) => a.sd - b.sd || a.p - b.p);
  const hull: HullPoint[] = [];
  for (const pt of sorted) {
    while (hull.length >= 2) {
      const o = hull[hull.length - 2];
      const a = hull[hull.length - 1];
      const cross = (a.sd - o.sd) * (pt.p - o.p) - (a.p - o.p) * (pt.sd - o.sd);
      if (cross <= 0) hull.pop();
      else break;
    }
    // Collapse points with the same sd to the lower one
    const last = hull[hull.length - 1];
    if (last && last.sd === pt.sd) {
      if (pt.p < last.p || pt === sorted[sorted.length - 1]) hull[hull.length - 1] = pt;
      continue;
    }
    hull.push(pt);
  }
  return hull;
}

function interpolate(vertices: HullPoint[], sd: number): number {
  if (sd <= vertices[0].sd) return vertices[0].p;
  for (let i = 1; i < vertices.length; i++) {
    const a = vertices[i - 1];
    const b = vertices[i];
    if (sd <= b.sd) {
      if (b.sd === a.sd) return b.p;
      return a.p + ((sd - a.sd) / (b.sd - a.sd)) * (b.p - a.p);
    }
  }
  return vertices[vertices.length - 1].p;
}

/** Monthly outdoor climate */
export interface MonthClimate {
  temperature: number;
  relativeHumidity: number;
}

export interface MonthResult {
  month: number;
  profile: HygrothermalProfile;
  /** Moisture held in the wall at the end of this month, kg/m² */
  accumulated: number;
  /** Net change during this month, kg/m² (positive = wetting) */
  change: number;
  /** Accumulated moisture per layer at the end of the month, kg/m² */
  perLayer: number[];
}

export interface AnnualCondensationResult {
  months: MonthResult[];
  /** Month (0-11) in which the cycle starts, or null when nothing ever condenses */
  startMonth: number | null;
  /** Largest amount held in the wall at any time, kg/m² */
  maxAccumulated: number;
  /** Month index (0-11) with the largest amount */
  peakMonth: number;
  /** Moisture left after a full year: if > 0 the wall keeps getting wetter */
  remainingAfterYear: number;
  /** Months in which there is moisture in the wall */
  wetMonths: number;
}

/**
 * ISO 13788 monthly cycle. Starts in the first month that condenses after a dry
 * month, carries moisture forward, and lets pinned planes evaporate.
 */
export function calculateAnnualCondensation(
  components: ComponentLike[],
  studConfig: StudWallConfig | undefined,
  indoor: { temperature: number; relativeHumidity: number },
  climate: MonthClimate[]
): AnnualCondensationResult {
  const count = climate.length;
  const conditionsFor = (m: number): Conditions => ({
    insideTemp: indoor.temperature,
    insideRH: indoor.relativeHumidity,
    outsideTemp: climate[m].temperature,
    outsideRH: climate[m].relativeHumidity,
  });

  const dry = climate.map((_, m) => calculateProfile(components, studConfig, conditionsFor(m)));
  const condenses = dry.map((p) => p.planes.some((pl) => pl.rate > 0));

  let startMonth: number | null = null;
  if (condenses.some(Boolean)) {
    startMonth = 0;
    for (let m = 0; m < count; m++) {
      if (condenses[m] && !condenses[(m - 1 + count) % count]) {
        startMonth = m;
        break;
      }
    }
  }

  const layerCount = components.length;
  const months: MonthResult[] = new Array(count);
  if (startMonth === null) {
    for (let m = 0; m < count; m++) {
      months[m] = { month: m, profile: dry[m], accumulated: 0, change: 0, perLayer: new Array(layerCount).fill(0) };
    }
    return { months, startMonth, maxAccumulated: 0, peakMonth: 0, remainingAfterYear: 0, wetMonths: 0 };
  }

  const held = new Map<number, number>(); // node index -> kg/m²
  let maxAccumulated = 0;
  let peakMonth = startMonth;
  let wetMonths = 0;

  for (let step = 0; step < count; step++) {
    const m = (startMonth + step) % count;
    const pinned = new Set([...held.keys()]);
    const profile = pinned.size ? calculateProfile(components, studConfig, conditionsFor(m), pinned) : dry[m];

    let change = 0;
    for (const plane of profile.planes) {
      const before = held.get(plane.nodeIndex) ?? 0;
      const delta = plane.rate * SECONDS_PER_MONTH;
      const after = Math.max(0, before + delta);
      change += after - before;
      if (after > 0) held.set(plane.nodeIndex, after);
      else held.delete(plane.nodeIndex);
    }

    const perLayer = new Array(layerCount).fill(0);
    let accumulated = 0;
    for (const [nodeIndex, amount] of held) {
      accumulated += amount;
      const layer = profile.nodes[nodeIndex]?.layer ?? 0;
      if (layer >= 0) perLayer[layer] += amount;
    }
    if (accumulated > 0) wetMonths++;
    if (accumulated > maxAccumulated) {
      maxAccumulated = accumulated;
      peakMonth = m;
    }
    months[m] = { month: m, profile, accumulated, change, perLayer };
  }

  const remainingAfterYear = [...held.values()].reduce((a, b) => a + b, 0);
  return { months, startMonth, maxAccumulated, peakMonth, remainingAfterYear, wetMonths };
}

/** Interface-only view of a profile: the inside surface plus one node per layer boundary */
export function interfaceNodes(profile: HygrothermalProfile): ProfileNode[] {
  return profile.nodes.filter((n) => n.isInterface);
}

/** Layers in which a profile has a condensation plane (rate > 0) */
export function condensingLayers(profile: HygrothermalProfile): number[] {
  return [...new Set(profile.planes.filter((p) => p.rate > 0).map((p) => p.layer))].filter((l) => l >= 0);
}

/** Approximate monthly normals for a cold-temperate central European climate (Jan to Dec) */
export const DEFAULT_MONTHLY_CLIMATE: MonthClimate[] = [
  { temperature: -1.8, relativeHumidity: 86 },
  { temperature: -0.6, relativeHumidity: 83 },
  { temperature: 3.0, relativeHumidity: 77 },
  { temperature: 8.9, relativeHumidity: 68 },
  { temperature: 14.2, relativeHumidity: 68 },
  { temperature: 17.4, relativeHumidity: 69 },
  { temperature: 19.4, relativeHumidity: 70 },
  { temperature: 18.7, relativeHumidity: 71 },
  { temperature: 13.9, relativeHumidity: 78 },
  { temperature: 8.6, relativeHumidity: 83 },
  { temperature: 3.5, relativeHumidity: 88 },
  { temperature: -0.5, relativeHumidity: 88 },
];
