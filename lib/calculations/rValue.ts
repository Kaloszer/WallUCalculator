/**
 * R-value (thermal resistance) and U-value calculations per ISO 6946.
 *
 * Homogeneous layers: R = d / λ.
 * A layer bridged by studs uses the ISO 6946 combined method: the total
 * resistance is the mean of the upper bound (parallel heat-flow paths through
 * the whole wall) and the lower bound (isothermal planes, with an area-weighted
 * equivalent conductivity in the bridged layer).
 */

import type { WallComponent, StudWallConfig } from '../types/domain';
import { MM_TO_M } from '../constants/calculations';

/** Surface resistances for horizontal heat flow (ISO 6946), m²K/W */
export const RSI = 0.13;
export const RSE = 0.04;

type ComponentLike = WallComponent | Omit<WallComponent, 'id'>;

function isStudConfig(config?: StudWallConfig): config is StudWallConfig {
  return !!config && config.type !== 'none' && config.studArea > 0 && config.studConductivity > 0;
}

/** R of a homogeneous layer; blank layers (no material or no thickness) count as 0 */
function homogeneousR(component: ComponentLike): number {
  if (!(component.thickness > 0) || !(component.conductivity > 0)) return 0;
  return (component.thickness * MM_TO_M) / component.conductivity;
}

/**
 * R-value of a single layer on its own.
 *
 * For a stud-bridged layer this is the isothermal-plane (lower bound) value,
 * which is what the layer contributes when looked at in isolation. Whole-wall
 * results should use {@link calculateLayerResistances} or {@link calculateTotalRValue}.
 */
export function calculateComponentRValue(component: ComponentLike, studWallConfig?: StudWallConfig): number {
  if (component.hasStuds && isStudConfig(studWallConfig) && component.thickness > 0 && component.conductivity > 0) {
    const f = studWallConfig.studArea;
    const lambdaEq = f * studWallConfig.studConductivity + (1 - f) * component.conductivity;
    return (component.thickness * MM_TO_M) / lambdaEq;
  }
  return homogeneousR(component);
}

/**
 * Effective R of each layer inside the assembly, in order.
 *
 * Layers sum to the ISO 6946 total minus the surface resistances, so the same
 * numbers drive the U-value, the table and the temperature profile.
 */
export function calculateLayerResistances(components: ComponentLike[], studWallConfig?: StudWallConfig): number[] {
  const base = components.map(homogeneousR);
  const studIndex = components.findIndex((c) => c.hasStuds);
  if (studIndex === -1 || !isStudConfig(studWallConfig)) return base;

  const layer = components[studIndex];
  if (!(layer.thickness > 0) || !(layer.conductivity > 0)) return base;

  const d = layer.thickness * MM_TO_M;
  const f = studWallConfig.studArea;
  const rCavity = base[studIndex];
  const rStud = d / studWallConfig.studConductivity;
  const others = base.reduce((sum, r, i) => (i === studIndex ? sum : sum + r), 0);

  // Upper bound: two parallel paths through the whole wall
  const rPathStud = RSI + others + rStud + RSE;
  const rPathCavity = RSI + others + rCavity + RSE;
  const upper = 1 / (f / rPathStud + (1 - f) / rPathCavity);

  // Lower bound: equivalent homogeneous layer
  const lower = RSI + others + calculateComponentRValue(layer, studWallConfig) + RSE;

  const total = (upper + lower) / 2;
  base[studIndex] = total - RSI - RSE - others;
  return base;
}

/**
 * Total thermal resistance of a wall assembly, m²K/W.
 *
 * @param includeAirFilms - add Rsi + Rse (default true)
 */
export function calculateTotalRValue(
  components: ComponentLike[],
  studWallConfig?: StudWallConfig,
  includeAirFilms: boolean = true
): number {
  const layers = calculateLayerResistances(components, studWallConfig).reduce((a, b) => a + b, 0);
  return includeAirFilms ? layers + RSI + RSE : layers;
}

/** U = 1 / R, W/m²K (0 when R ≤ 0) */
export function calculateUValue(rValue: number): number {
  return rValue > 0 ? 1 / rValue : 0;
}

/** Share of each layer in the total layer resistance, 0-100 */
export function calculateRValueContributions(components: WallComponent[], studWallConfig?: StudWallConfig): number[] {
  const layers = calculateLayerResistances(components, studWallConfig);
  const total = layers.reduce((a, b) => a + b, 0);
  if (total === 0) return components.map(() => 0);
  return layers.map((r) => (r / total) * 100);
}
