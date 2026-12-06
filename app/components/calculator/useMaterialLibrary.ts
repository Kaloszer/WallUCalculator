'use client'

import { useEffect, useState } from 'react';
import { MATERIALS } from '@/lib/constants/materials';
import { loadMaterials, MATERIALS_CHANGED_EVENT } from '@/lib/storage/materialsClient';

export interface LibraryMaterial {
  name: string;
  conductivity: number;
  vaporResistance: number;
  isInsulation: boolean;
  color: string;
  group: 'Common' | 'Material database';
}

function buildLibrary(): LibraryMaterial[] {
  const common: LibraryMaterial[] = MATERIALS.map((m) => ({ ...m, group: 'Common' }));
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
export function useMaterialLibrary(): LibraryMaterial[] {
  const [library, setLibrary] = useState<LibraryMaterial[]>(buildLibrary);

  useEffect(() => {
    const refresh = () => setLibrary(buildLibrary());
    window.addEventListener(MATERIALS_CHANGED_EVENT, refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener(MATERIALS_CHANGED_EVENT, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  return library;
}
