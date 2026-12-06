import { describe, it, expect } from 'vitest';
import {
  saturationPressure,
  dewPoint,
  calculateProfile,
  calculateAnnualCondensation,
  condensingLayers,
} from '../../calculations/hygrothermal';
import { calculateTotalRValue, calculateUValue } from '../../calculations/rValue';
import { STUD_WALL_CONFIGS } from '../../constants/studWalls';
import type { WallComponent } from '../../types/domain';

const layer = (material: string, thickness: number, conductivity: number, vaporResistance: number): WallComponent => ({
  id: Math.random(),
  material,
  thickness,
  conductivity,
  isInsulation: conductivity < 0.06,
  vaporResistance,
});

const gypsum = layer('Gypsum Board', 12.5, 0.2, 8);
const membrane = layer('Vapour Barrier', 0.2, 0.4, 500000); // sd = 100 m
const wool = layer('Mineral Wool', 150, 0.036, 1);
const osb = layer('OSB', 12, 0.13, 150); // sd = 1.8 m

const winter = { insideTemp: 20, insideRH: 50, outsideTemp: -5, outsideRH: 85 };

describe('saturation pressure and dew point', () => {
  it('matches ISO 13788 reference values', () => {
    expect(saturationPressure(20)).toBeCloseTo(2337, -1);
    expect(saturationPressure(0)).toBeCloseTo(610.5, 1);
    expect(saturationPressure(-10)).toBeCloseTo(260, -1);
  });

  it('gives about 9.3°C at 20°C / 50%', () => {
    expect(dewPoint(20, 50)).toBeCloseTo(9.3, 1);
  });

  it('round-trips through saturation pressure below zero', () => {
    const td = dewPoint(0, 60);
    expect(td).toBeLessThan(0);
    expect(saturationPressure(td)).toBeCloseTo(0.6 * saturationPressure(0), 0);
  });
});

describe('temperature profile', () => {
  it('runs from the inside surface to the outside surface including Rsi/Rse', () => {
    const profile = calculateProfile([gypsum, wool, osb], undefined, winter);
    const first = profile.nodes[0];
    const last = profile.nodes[profile.nodes.length - 1];
    const dT = 25;
    expect(first.temperature).toBeCloseTo(20 - (0.13 / profile.totalR) * dT, 6);
    expect(last.temperature).toBeCloseTo(-5 + (0.04 / profile.totalR) * dT, 6);
    expect(profile.totalR).toBeCloseTo(calculateTotalRValue([gypsum, wool, osb]), 9);
  });

  it('treats blank layers as zero resistance instead of NaN', () => {
    const blank = { ...wool, material: '', conductivity: 0, thickness: 0 };
    const profile = calculateProfile([gypsum, blank, wool], undefined, winter);
    expect(profile.nodes.every((n) => Number.isFinite(n.temperature) && Number.isFinite(n.vaporPressure))).toBe(true);
  });
});

describe('Glaser condensation', () => {
  it('finds no condensation with an inside vapour barrier', () => {
    const profile = calculateProfile([gypsum, membrane, wool, osb], undefined, winter);
    expect(profile.planes.filter((p) => p.rate > 0)).toHaveLength(0);
    profile.nodes.forEach((n) => expect(n.vaporPressure).toBeLessThanOrEqual(n.saturationPressure + 1e-6));
  });

  it('finds condensation behind the OSB when the vapour barrier is missing', () => {
    const profile = calculateProfile([gypsum, wool, osb], undefined, winter);
    const condensing = condensingLayers(profile);
    expect(condensing.length).toBeGreaterThan(0);
    // The plane sits at the cold end of the insulation, just inside the OSB
    expect(Math.max(...condensing)).toBeLessThanOrEqual(2);
    expect(profile.netRate).toBeGreaterThan(0);
  });

  it('runs the annual cycle and dries out over summer', () => {
    const climate = [-5, -3, 2, 8, 13, 17, 19, 18, 14, 9, 4, -2].map((t) => ({
      temperature: t,
      relativeHumidity: 85,
    }));
    const result = calculateAnnualCondensation(
      [gypsum, wool, osb],
      undefined,
      { temperature: 20, relativeHumidity: 50 },
      climate
    );
    expect(result.startMonth).not.toBeNull();
    expect(result.maxAccumulated).toBeGreaterThan(0);
    expect(result.remainingAfterYear).toBe(0);

    const sealed = calculateAnnualCondensation(
      [gypsum, membrane, wool, osb],
      undefined,
      { temperature: 20, relativeHumidity: 50 },
      climate
    );
    expect(sealed.startMonth).toBeNull();
    expect(sealed.maxAccumulated).toBe(0);
  });
});

describe('ISO 6946 combined method', () => {
  it('lands between the upper and lower bound for a stud wall', () => {
    const studded = { ...wool, hasStuds: true };
    const config = STUD_WALL_CONFIGS.standard;
    const r = calculateTotalRValue([gypsum, studded, osb], config);
    const homogeneous = calculateTotalRValue([gypsum, wool, osb]);
    expect(r).toBeLessThan(homogeneous);
    // Upper bound 3.52, lower bound 3.41 m²K/W by hand: mean 3.46, U ≈ 0.289
    const u = calculateUValue(r);
    expect(u).toBeCloseTo(0.289, 3);
  });
});
