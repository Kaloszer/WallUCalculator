import { describe, it, expect } from 'vitest';
import type { StudWallConfig, WallComponent } from '@/lib/types/domain';
import {
  MIN_DRAWN_THICKNESS,
  drawnThickness,
  insulationSegments,
  layoutWall,
  studPositions,
} from '../wallGeometry';

function layer(overrides: Partial<WallComponent> = {}): WallComponent {
  return { id: 1, material: 'Test Material', thickness: 100, conductivity: 0.04, isInsulation: false, ...overrides };
}

function studConfig(overrides: Partial<StudWallConfig> = {}): StudWallConfig {
  return {
    type: 'standard',
    studWidth: 45,
    studDepth: 150,
    studSpacing: 400,
    studConductivity: 0.12,
    studArea: 0.15,
    ...overrides,
  };
}

describe('drawnThickness', () => {
  it('keeps the real thickness when it is above the minimum', () => {
    expect(drawnThickness(layer({ thickness: 150 }))).toBeCloseTo(0.15);
  });

  it('draws thin membranes at the 6 mm minimum', () => {
    expect(drawnThickness(layer({ thickness: 1 }))).toBe(MIN_DRAWN_THICKNESS);
  });

  it('returns 0 for layers that are not shown', () => {
    expect(drawnThickness(layer({ thickness: 0 }))).toBe(0);
    expect(drawnThickness(layer({ material: '' }))).toBe(0);
  });
});

describe('layoutWall', () => {
  it('lays layers out in order with accumulated offsets', () => {
    const { layers, total } = layoutWall([
      layer({ id: 1, thickness: 12.5 }),
      layer({ id: 2, thickness: 1 }),
      layer({ id: 3, thickness: 100 }),
    ]);

    expect(layers.map((l) => l.component.id)).toEqual([1, 2, 3]);
    expect(total).toBeCloseTo(0.0125 + MIN_DRAWN_THICKNESS + 0.1);
    expect(layers[0].start).toBeCloseTo(0);
    expect(layers[1].start).toBeCloseTo(0.0125);
    expect(layers[2].start).toBeCloseTo(0.0125 + MIN_DRAWN_THICKNESS);
    expect(layers[2].centre).toBeCloseTo(0.0125 + MIN_DRAWN_THICKNESS + 0.05);
  });

  it('skips layers without a material or thickness', () => {
    const { layers } = layoutWall([layer({ id: 1, thickness: 0 }), layer({ id: 2, material: '' }), layer({ id: 3 })]);
    expect(layers.map((l) => l.component.id)).toEqual([3]);
  });
});

describe('studPositions', () => {
  it('places studs at the given centres around the panel middle', () => {
    const positions = studPositions(studConfig(), 1.2);
    expect(positions).toHaveLength(3);
    expect(positions[0]).toBeCloseTo(-0.4);
    expect(positions[1]).toBeCloseTo(0);
    expect(positions[2]).toBeCloseTo(0.4);
  });

  it('keeps every stud whole inside the panel and evenly spaced', () => {
    for (const panel of [1, 1.2, 2.4]) {
      for (const spacing of [300, 400, 600]) {
        const config = studConfig({ studSpacing: spacing });
        const positions = studPositions(config, panel);
        expect(positions.length).toBeGreaterThan(0);
        for (const position of positions) {
          expect(Math.abs(position) + config.studWidth / 1000 / 2).toBeLessThanOrEqual(panel / 2 + 1e-9);
        }
        for (let i = 1; i < positions.length; i++) {
          expect(positions[i] - positions[i - 1]).toBeCloseTo(spacing / 1000);
        }
      }
    }
  });

  it('falls back to one central stud for a 0 spacing', () => {
    expect(studPositions(studConfig({ studSpacing: 0 }), 1.2)).toEqual([0]);
  });
});

describe('insulationSegments', () => {
  it('fills exactly the gaps between studs with no overlap', () => {
    const panel = 1.2;
    const studWidth = 0.045;
    const positions = studPositions(studConfig(), panel);
    const segments = insulationSegments(positions, studWidth, panel);

    const filled = segments.reduce((sum, s) => sum + s.width, 0);
    expect(filled + positions.length * studWidth).toBeCloseTo(panel);

    for (let i = 1; i < segments.length; i++) {
      const previousEnd = segments[i - 1].centre + segments[i - 1].width / 2;
      const start = segments[i].centre - segments[i].width / 2;
      expect(start).toBeGreaterThanOrEqual(previousEnd - 1e-9);
    }

    const edges = [-panel / 2];
    for (const position of positions) edges.push(position - studWidth / 2, position + studWidth / 2);
    edges.push(panel / 2);
    const gaps: number[] = [];
    for (let i = 0; i < edges.length; i += 2) {
      if (edges[i + 1] - edges[i] > 1e-6) gaps.push(edges[i + 1] - edges[i]);
    }
    expect(segments).toHaveLength(gaps.length);
    segments.forEach((segment, i) => expect(segment.width).toBeCloseTo(gaps[i]));
  });
});
