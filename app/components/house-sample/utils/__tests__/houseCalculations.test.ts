import { describe, it, expect } from 'vitest';
import type { WallComponent } from '@/app/components/calculator/types';
import {
  calculateRoofHeight,
  gablePoints,
  houseBoundingSphere,
  roofSectionPoints,
  roofUnderside,
  wallLayers,
} from '../houseCalculations';

const EAVES = 2.7;
/** Half the 6 m footprint plus a 337 mm wall. */
const HALF_SPAN = 3.337;

function layer(thickness: number): WallComponent {
  return { id: thickness, material: `${thickness} mm`, thickness, conductivity: 0.04, isInsulation: false };
}

describe('wallLayers', () => {
  it('keeps the assembly order and accumulates the offsets', () => {
    const { layers, total } = wallLayers([layer(12.5), layer(50), layer(150)]);
    expect(total).toBeCloseTo(0.2125);
    expect(layers[0].start).toBeCloseTo(0);
    expect(layers[1].start).toBeCloseTo(0.0125);
    expect(layers[2].start).toBeCloseTo(0.0625);
    expect(layers[2].end).toBeCloseTo(0.2125);
  });
});

describe('roof geometry', () => {
  it.each([15, 30, 50])('gives the expected ridge height at %i degrees', (angle) => {
    const pitch = (angle * Math.PI) / 180;
    expect(calculateRoofHeight(angle, 6)).toBeCloseTo(Math.tan(pitch) * 3);
    expect(roofUnderside(0, EAVES, HALF_SPAN, pitch)).toBeCloseTo(EAVES + Math.tan(pitch) * HALF_SPAN);
  });

  it('keeps the roof underside at the eaves height over the outer wall edge', () => {
    const pitch = Math.PI / 6;
    expect(roofUnderside(HALF_SPAN, EAVES, HALF_SPAN, pitch)).toBeCloseTo(EAVES);
    expect(roofUnderside(-HALF_SPAN, EAVES, HALF_SPAN, pitch)).toBeCloseTo(EAVES);
  });

  it('closes the roof section at the ridge with the roof thickness', () => {
    const pitch = Math.PI / 6;
    const thickness = 0.25;
    const points = roofSectionPoints({ eaves: EAVES, halfSpan: HALF_SPAN, pitchRad: pitch, overhang: 0.3, thickness });
    const ridgeUnder = EAVES + Math.tan(pitch) * HALF_SPAN;

    expect(points).toContainEqual([0, ridgeUnder]);
    const top = points.filter(([, y]) => Math.abs(y - (ridgeUnder + thickness * Math.cos(pitch))) < 1e-9);
    expect(top).toHaveLength(2);
    expect(Math.abs(top[0][0])).toBeCloseTo(thickness * Math.sin(pitch));
    expect(Math.abs(top[1][0])).toBeCloseTo(thickness * Math.sin(pitch));
    expect(top[0][0]).toBeCloseTo(-top[1][0]);
  });
});

describe('gablePoints', () => {
  const base = { halfWidth: 3.3, eaves: EAVES, halfSpan: HALF_SPAN, pitchRad: Math.PI / 6 };

  it('uses the full width when the cut is past the gable', () => {
    const points = gablePoints({ ...base, cutX: 10 });
    expect(Math.max(...points.map(([x]) => x))).toBeCloseTo(base.halfWidth);
  });

  it('clamps the cut to the gable edge', () => {
    const points = gablePoints({ ...base, cutX: -5 });
    expect(points[1][0]).toBeCloseTo(0.001);
  });

  it('puts the apex just inside the roof plane', () => {
    const points = gablePoints({ ...base, cutX: 2 });
    const apex = points.find(([x]) => x === 0);
    expect(apex).toBeDefined();
    expect(apex![1]).toBeCloseTo(roofUnderside(0, EAVES, HALF_SPAN, base.pitchRad) + 0.002 / Math.cos(base.pitchRad));
  });
});

describe('houseBoundingSphere', () => {
  it('centres on the content height and covers every corner', () => {
    const { centreY, radius } = houseBoundingSphere(3, 4, -0.1, 5);
    expect(centreY).toBeCloseTo(2.45);
    expect(radius).toBeCloseTo(Math.sqrt(3 ** 2 + 4 ** 2 + 2.55 ** 2));
    // the far corner is exactly on the sphere
    expect(radius).toBeGreaterThanOrEqual(Math.sqrt(3 ** 2 + 4 ** 2 + (5 - centreY) ** 2) - 1e-9);
  });
});
