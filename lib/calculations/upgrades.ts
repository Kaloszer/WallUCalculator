/**
 * Upgrade suggestions: small, concrete changes to a wall, each scored with the
 * same U-value and Glaser calculations the rest of the app uses. Only changes
 * that actually help (and don't create new condensation) are returned.
 */

import type { StudWallConfig, WallComponent } from '../types/domain';
import { MATERIALS } from '../constants/materials';
import { calculateTotalRValue } from './rValue';
import { calculateProfile, type Conditions } from './hygrothermal';

type Layer = Omit<WallComponent, 'id'> & { id?: number };

export interface WallScore {
  uValue: number;
  /** Condensation rate at the design conditions, g/m² per day */
  condensation: number;
}

export interface Upgrade {
  id: string;
  kind: 'moisture' | 'thermal';
  title: string;
  detail: string;
  /** New layer list (ids of untouched layers are kept) */
  layers: Layer[];
  before: WallScore;
  after: WallScore;
}

export function scoreWall(layers: Layer[], studConfig: StudWallConfig | undefined, conditions: Conditions): WallScore {
  const hasLayers = layers.some((l) => l.thickness > 0 && l.conductivity > 0);
  if (!hasLayers) return { uValue: 0, condensation: 0 };
  const r = calculateTotalRValue(layers, studConfig);
  const profile = calculateProfile(layers, studConfig, conditions);
  const rate = profile.planes.filter((p) => p.rate > 0).reduce((s, p) => s + p.rate, 0);
  return { uValue: r > 0 ? 1 / r : 0, condensation: rate * 86400 * 1000 };
}

function material(name: string): Layer {
  const m = MATERIALS.find((x) => x.name === name);
  if (!m) throw new Error(`Unknown material ${name}`);
  return { material: m.name, thickness: 0, conductivity: m.conductivity, isInsulation: m.isInsulation, vaporResistance: m.vaporResistance };
}

function mu(l: Layer): number {
  return l.vaporResistance ?? MATERIALS.find((m) => m.name === l.material)?.vaporResistance ?? 1;
}

function sd(l: Layer): number {
  return mu(l) * (l.thickness / 1000);
}

const isMembrane = (l: Layer) => l.thickness <= 2 && mu(l) * (l.thickness / 1000) >= 10;

export function suggestUpgrades(
  components: Layer[],
  studConfig: StudWallConfig | undefined,
  conditions: Conditions,
  limit = 4
): Upgrade[] {
  const layers = components.filter((l) => l.material);
  if (!layers.some((l) => l.thickness > 0 && l.conductivity > 0)) return [];
  const before = scoreWall(components, studConfig, conditions);
  const candidates: Omit<Upgrade, 'before' | 'after'>[] = [];

  const insulationIdx = components
    .map((l, i) => ({ l, i }))
    .filter(({ l }) => l.isInsulation && l.thickness > 0 && l.conductivity > 0 && l.conductivity < 0.06);
  const main = insulationIdx.sort((a, b) => b.l.thickness - a.l.thickness)[0];
  const firstInsulation = components.findIndex((l) => l.isInsulation && l.thickness > 0);

  // Moisture: vapour control on the warm side of the insulation
  const barrierIdx = components.findIndex(isMembrane);
  if (before.condensation > 0 && firstInsulation >= 0) {
    if (barrierIdx > firstInsulation) {
      const moved = [...components];
      const [barrier] = moved.splice(barrierIdx, 1);
      moved.splice(firstInsulation, 0, barrier);
      candidates.push({
        id: 'move-barrier',
        kind: 'moisture',
        title: `Move the ${barrier.material.toLowerCase()} to the warm side`,
        detail: 'A vapour barrier belongs on the room side of the insulation, not behind it.',
        layers: moved,
      });
    } else if (barrierIdx === -1) {
      const withBarrier = [...components];
      withBarrier.splice(firstInsulation, 0, { ...material('Vapour Barrier'), thickness: 1 });
      candidates.push({
        id: 'add-barrier',
        kind: 'moisture',
        title: 'Add a vapour barrier on the warm side',
        detail: 'Stops room moisture reaching the cold outer layers, where it would condense.',
        layers: withBarrier,
      });
    }

    // A vapour-tight layer on the cold side traps moisture: swap it for something open
    const insideSd = components.slice(0, firstInsulation + 1).reduce((s, l) => s + sd(l), 0);
    const coldIdx = components.findIndex((l, i) => i > firstInsulation && !l.isInsulation && sd(l) > Math.max(insideSd, 0.5));
    if (coldIdx > -1) {
      const swapped = [...components];
      const old = swapped[coldIdx];
      swapped[coldIdx] = { ...material('Wood Fibre Board'), thickness: Math.max(35, Math.round(old.thickness)), id: old.id };
      candidates.push({
        id: 'open-outside',
        kind: 'moisture',
        title: `Replace ${old.material} with wood fibre board`,
        detail: `${old.material} is more vapour-tight than the inside of the wall, so moisture gets stuck behind it.`,
        layers: swapped,
      });
    }
  }

  // Thermal: more of the main insulation
  if (main) {
    for (const extra of [50, 100]) {
      const thicker = components.map((l, i) => (i === main.i ? { ...l, thickness: l.thickness + extra } : l));
      candidates.push({
        id: `thicker-${extra}`,
        kind: 'thermal',
        title: `+${extra} mm of ${main.l.material}`,
        detail: `${main.l.thickness} → ${main.l.thickness + extra} mm.${main.l.hasStuds ? ' Needs deeper studs or a service layer.' : ''}`,
        layers: thicker,
      });
    }

    // Better grade of the same kind of insulation
    const better = MATERIALS.filter(
      (m) => m.isInsulation && m.conductivity < main.l.conductivity - 0.001 && Math.abs(m.vaporResistance - mu(main.l)) <= 5
    ).sort((a, b) => a.conductivity - b.conductivity)[0];
    if (better) {
      candidates.push({
        id: 'better-insulation',
        kind: 'thermal',
        title: `Switch to ${better.name}`,
        detail: `λ ${main.l.conductivity} → ${better.conductivity} W/mK at the same thickness.`,
        layers: components.map((l, i) =>
          i === main.i ? { ...l, material: better.name, conductivity: better.conductivity, vaporResistance: better.vaporResistance } : l
        ),
      });
    }
  }

  // Thermal: continuous insulation outside (breaks stud thermal bridges, keeps the wall warm)
  const last = components.length - 1;
  const outerIsFinish = last >= 0 && components[last].thickness <= 20 && !components[last].isInsulation;
  const insertAt = outerIsFinish ? last : components.length;
  const timber = components.some((l) => l.hasStuds);
  const board = timber ? { ...material('Wood Fibre Board'), thickness: 60 } : { ...material('EPS Foam'), thickness: 100 };
  const alreadyOutside = components.slice(Math.max(0, insertAt - 1), insertAt).some((l) => l.material === board.material);
  if (!alreadyOutside) {
    const added = [...components];
    added.splice(insertAt, 0, board);
    candidates.push({
      id: 'outside-board',
      kind: 'thermal',
      title: `Add ${board.thickness} mm ${board.material.replace(' Foam', '')} outside`,
      detail: timber
        ? 'Continuous insulation over the studs cuts thermal bridging and keeps the structure warm.'
        : 'External insulation keeps the masonry warm and dry.',
      layers: added,
    });
  }

  const scored = candidates.map((c) => ({ ...c, before, after: scoreWall(c.layers, studConfig, conditions) }));
  const useful = scored.filter((u) => {
    const fixesMoisture = before.condensation > 0 && u.after.condensation < before.condensation * 0.5;
    const betterU = u.after.uValue < before.uValue - 0.004;
    const noNewCondensation = u.after.condensation <= before.condensation + 1e-6;
    return u.kind === 'moisture' ? fixesMoisture && u.after.uValue <= before.uValue + 0.01 : betterU && noNewCondensation;
  });

  // Moisture fixes first, then the biggest U-value gain
  useful.sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === 'moisture' ? -1 : 1;
    if (a.kind === 'moisture') return a.after.condensation - b.after.condensation;
    return a.after.uValue - b.after.uValue;
  });

  // Keep one "thicker" option so the list stays varied
  const seen = new Set<string>();
  return useful
    .filter((u) => {
      const key = u.id.startsWith('thicker') ? 'thicker' : u.id;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, limit);
}

/** Letter grade bands for wall U-values, W/m²K */
export const GRADES = [
  { grade: 'A+', max: 0.1, label: 'Passive house' },
  { grade: 'A', max: 0.15, label: 'Excellent' },
  { grade: 'B', max: 0.2, label: 'Very good' },
  { grade: 'C', max: 0.25, label: 'Good' },
  { grade: 'D', max: 0.35, label: 'Fair' },
  { grade: 'E', max: 0.5, label: 'Poor' },
  { grade: 'F', max: Infinity, label: 'Very poor' },
] as const;

export type Grade = (typeof GRADES)[number];

export function gradeFor(u: number): { current: Grade; next: Grade | null; progress: number } {
  const index = GRADES.findIndex((g) => u <= g.max);
  const current = GRADES[index];
  const next = index > 0 ? GRADES[index - 1] : null;
  if (!next) return { current, next, progress: 1 };
  // Progress from the top of this band (worse) down to the next band
  const top = current.max === Infinity ? 1.0 : current.max;
  const progress = Math.min(1, Math.max(0, (top - u) / (top - next.max)));
  return { current, next, progress };
}
