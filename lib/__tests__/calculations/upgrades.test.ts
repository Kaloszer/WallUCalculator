import { describe, it, expect } from 'vitest';
import { suggestUpgrades, gradeFor, scoreWall } from '../../calculations/upgrades';
import { STUD_WALL_CONFIGS } from '../../constants/studWalls';

const winter = { insideTemp: 20, insideRH: 50, outsideTemp: -5, outsideRH: 85 };
const L = (material: string, thickness: number, conductivity: number, vaporResistance: number, isInsulation = false, hasStuds = false) => ({
  material,
  thickness,
  conductivity,
  vaporResistance,
  isInsulation,
  hasStuds,
});

describe('suggestUpgrades', () => {
  it('puts a vapour barrier first when the wall condenses', () => {
    const wall = [L('Gypsum Board', 12.5, 0.2, 8), L('Mineral Wool λ0.036', 150, 0.036, 1, true), L('OSB', 12, 0.13, 150)];
    const ups = suggestUpgrades(wall, undefined, winter);
    expect(ups[0].kind).toBe('moisture');
    expect(ups[0].after.condensation).toBeLessThan(ups[0].before.condensation);
    expect(scoreWall(ups[0].layers, undefined, winter).condensation).toBe(ups[0].after.condensation);
  });

  it('moves a vapour barrier that sits on the cold side', () => {
    const wall = [L('Gypsum Board', 12.5, 0.2, 8), L('Mineral Wool λ0.036', 200, 0.036, 1, true), L('Vapour Barrier', 1, 0.4, 100000), L('OSB', 12, 0.13, 150)];
    const ups = suggestUpgrades(wall, undefined, winter);
    expect(ups.some((u) => u.id === 'move-barrier')).toBe(true);
  });

  it('only offers thermal upgrades for a dry wall, and every one lowers U', () => {
    const wall = [
      L('Gypsum Board', 12.5, 0.2, 8),
      L('Vapour Barrier', 1, 0.4, 100000),
      L('Mineral Wool λ0.036', 150, 0.036, 1, true, true),
      L('Windbreak', 1, 0.2, 100),
    ];
    const ups = suggestUpgrades(wall, STUD_WALL_CONFIGS.standard, winter);
    expect(ups.length).toBeGreaterThan(0);
    for (const u of ups) {
      expect(u.kind).toBe('thermal');
      expect(u.after.uValue).toBeLessThan(u.before.uValue);
      expect(u.after.condensation).toBe(0);
    }
  });

  it('returns nothing for an empty wall', () => {
    expect(suggestUpgrades([], undefined, winter)).toEqual([]);
  });
});

describe('gradeFor', () => {
  it('maps U-values to grades and progress', () => {
    expect(gradeFor(0.09).current.grade).toBe('A+');
    expect(gradeFor(0.09).next).toBeNull();
    const c = gradeFor(0.225);
    expect(c.current.grade).toBe('C');
    expect(c.next?.grade).toBe('B');
    expect(c.progress).toBeCloseTo(0.5, 5);
  });
});
