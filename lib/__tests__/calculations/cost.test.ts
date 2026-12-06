import { describe, it, expect } from 'vitest';
import { layerCost, wallCost, formatMoney } from '../../calculations/cost';
import { MATERIALS } from '../../data/regionalMaterials';
import { MATERIALS as BUILT_IN } from '../../constants/materials';

describe('regional materials data', () => {
  it('has unique ids and sane values', () => {
    expect(new Set(MATERIALS.map((m) => m.id)).size).toBe(MATERIALS.length);
    for (const m of MATERIALS) {
      expect(m.conductivity).toBeGreaterThan(0);
      expect(m.vaporResistance).toBeGreaterThan(0);
      expect(m.typicalThicknessesMm.length).toBeGreaterThan(0);
      for (const r of m.regions) {
        const p = m.prices[r];
        if (p?.pricePerM2) for (const pt of p.pricePerM2) expect(pt.price).toBeGreaterThan(0);
      }
    }
  });
});

describe('layerCost', () => {
  it('prices a regional product directly', () => {
    const c = layerCost({ material: 'EPS 040 white facade', thickness: 50 }, 'PL');
    expect(c?.currency).toBe('PLN');
    expect(c?.price).toBeGreaterThan(0);
    expect(c?.standIn).toBeUndefined();
  });

  it('prices built-in materials with a stand-in product', () => {
    const c = layerCost({ material: 'Gypsum Board', thickness: 12.5 }, 'US');
    expect(c?.standIn).toBeDefined();
    expect(c?.estimate).toBe(true);
  });

  it('does not scale membrane prices with thickness', () => {
    const thin = layerCost({ material: 'Vapour Barrier', thickness: 0.2 }, 'PL');
    const thick = layerCost({ material: 'Vapour Barrier', thickness: 1 }, 'PL');
    expect(thin?.price).toBe(thick?.price);
  });

  it('gives every built-in insulation a price in both regions', () => {
    for (const m of BUILT_IN.filter((x) => x.isInsulation)) {
      expect(layerCost({ material: m.name, thickness: 100 }, 'PL'), m.name).not.toBeNull();
      // Wood fibre board is hardly sold at US retail, so it stays unpriced there
      if (m.name !== 'Wood Fibre Board') expect(layerCost({ material: m.name, thickness: 100 }, 'US'), m.name).not.toBeNull();
    }
  });
});

describe('wallCost', () => {
  it('adds up layers and counts what it could not price', () => {
    const w = wallCost(
      [
        { material: 'Gypsum Board', thickness: 12.5 },
        { material: 'Mineral Wool λ0.036', thickness: 150 },
        { material: 'Unobtainium', thickness: 10 },
      ],
      'PL'
    );
    expect(w.total).toBeCloseTo((w.perLayer[0]?.price ?? 0) + (w.perLayer[1]?.price ?? 0), 6);
    expect(w.unpriced).toBe(1);
    expect(w.approximate).toBe(true);
  });

  it('formats money per region', () => {
    expect(formatMoney(245.4, 'US')).toBe('$245');
    expect(formatMoney(12.34, 'PL')).toMatch(/^12,3 zł$/);
  });
});
