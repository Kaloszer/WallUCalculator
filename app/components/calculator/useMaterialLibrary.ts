'use client'

import { useEffect, useMemo, useState } from 'react';
import { MATERIALS } from '@/lib/constants/materials';
import { loadMaterials, MATERIALS_CHANGED_EVENT } from '@/lib/storage/materialsClient';
import { getMaterialsForRegion, REGIONS, type Region } from '@/lib/data/regionalMaterials';

export interface LibraryMaterial {
  name: string;
  conductivity: number;
  vaporResistance: number;
  isInsulation: boolean;
  color: string;
  /** Usual thickness in mm, when known */
  thickness?: number;
  /** "Common", "Sold in Poland" etc., or "Material database" for the user's own */
  group: string;
}

export const regionGroup = (region: Region) => `Sold in ${region === 'US' ? 'the US' : REGIONS[region].name}`;

function buildLibrary(region: Region | null): LibraryMaterial[] {
  const common: LibraryMaterial[] = MATERIALS.map((m) => ({ ...m, group: 'Common' }));
  const regional: LibraryMaterial[] = region
    ? getMaterialsForRegion(region).map((m) => ({
        name: m.name,
        conductivity: m.conductivity,
        // Membranes are specified by sd; the app works with μ, so convert at the usual thickness
        vaporResistance: m.sd ? Math.round(m.sd / (m.typicalThicknessesMm[0] / 1000)) : m.vaporResistance,
        isInsulation: m.isInsulation,
        color: m.color,
        group: regionGroup(region),
        thickness: m.typicalThicknessesMm[0],
      }))
    : [];
  common.push(...regional);
  const names = new Set(common.map((m) => m.name));
  const database: LibraryMaterial[] = loadMaterials()
    .filter((m) => !names.has(m.name))
    .map((m) => ({
      name: m.name,
      conductivity: m.conductivity,
      vaporResistance: m.vaporResistance > 0 ? m.vaporResistance : 1,
      isInsulation: m.isInsulation,
      color: m.color,
      group: 'Material database',
    }));
  return [...common, ...database];
}

/** Built-in materials plus everything in the user's material database, kept in sync with edits. */
export function useMaterialLibrary(region: Region | null): LibraryMaterial[] {
  const [version, setVersion] = useState(0);
  const library = useMemo(() => {
    void version;
    return buildLibrary(region);
  }, [region, version]);

  useEffect(() => {
    const refresh = () => setVersion((v) => v + 1);
    window.addEventListener(MATERIALS_CHANGED_EVENT, refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener(MATERIALS_CHANGED_EVENT, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  return library;
}
