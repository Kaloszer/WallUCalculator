import { MATERIALS } from '@/lib/constants/materials';

const FALLBACK = '#94a3b8';

/** Display colour for a material name; falls back to the user's material database, then grey. */
export function getComponentColor(material: string): string {
  const builtIn = MATERIALS.find((m) => m.name === material);
  if (builtIn) return builtIn.color;
  if (typeof window !== 'undefined') {
    try {
      const db = JSON.parse(localStorage.getItem('wallu_materials_db') ?? '[]');
      const match = Array.isArray(db) ? db.find((m: { name?: string }) => m?.name === material) : undefined;
      if (match && typeof match.color === 'string') return match.color;
    } catch {
      // ignore
    }
  }
  return FALLBACK;
}
