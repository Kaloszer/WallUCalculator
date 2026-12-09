import { describe, it, expect, vi } from 'vitest';
import type { ThermalPerformance, WallComponent } from '../../types/domain';

const { saveAs } = vi.hoisted(() => ({ saveAs: vi.fn() }));
vi.mock('file-saver', () => ({ saveAs }));

import { createExportData, exportData, getFileExtension } from '../../utils/export';

const components: WallComponent[] = [
  { id: 1, material: 'Gypsum Board', thickness: 12.5, conductivity: 0.2, isInsulation: false },
  { id: 2, material: 'Mineral Wool', thickness: 150, conductivity: 0.036, isInsulation: true, hasStuds: true },
];

const performance: ThermalPerformance = {
  totalRValue: 4.2,
  uValue: 0.238,
  totalCost: 80,
  costEffectiveness: 0.5,
};

const savedName = () => saveAs.mock.calls.at(-1)?.[1];

describe('export filenames', () => {
  it('keeps hyphens and underscores', async () => {
    saveAs.mockClear();
    await exportData(createExportData(components, undefined, performance), {
      format: 'json',
      filename: 'wall-assembly_v2',
    });
    expect(saveAs).toHaveBeenCalledOnce();
    expect(savedName()).toBe('wall-assembly_v2.json');
  });

  it('replaces other characters and lowercases', async () => {
    saveAs.mockClear();
    await exportData(createExportData(components, undefined, performance), {
      format: 'csv',
      filename: 'My Wall (2)/X',
    });
    expect(savedName()).toBe('my_wall__2__x.csv');
  });
});

describe('getFileExtension', () => {
  it('maps every export format', () => {
    expect(getFileExtension('json')).toBe('.json');
    expect(getFileExtension('csv')).toBe('.csv');
    expect(getFileExtension('excel')).toBe('.xlsx');
    expect(getFileExtension('pdf')).toBe('.pdf');
  });
});
