/**
 * Share links: the wall assembly is packed into a compact array, compressed
 * with lz-string and put in the `w` query parameter of the calculator URL.
 */

import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string';
import type { StudWallType, WallComponent } from '../types/domain';

export const SHARE_PARAM = 'w';

export interface SharedWall {
  components: Omit<WallComponent, 'id'>[];
  studWallType: StudWallType;
  iJoistDepth?: number;
}

type PackedLayer = [string, number, number, number | null, 0 | 1, 0 | 1];
interface Packed {
  v: 2;
  c: PackedLayer[];
  s: StudWallType;
  j?: number;
}

const STUD_TYPES: StudWallType[] = ['none', 'standard', 'i-joist'];

export function encodeWall(wall: SharedWall): string {
  const packed: Packed = {
    v: 2,
    c: wall.components.map((c) => [
      c.material,
      round(c.thickness),
      round(c.conductivity, 4),
      typeof c.vaporResistance === 'number' ? c.vaporResistance : null,
      c.isInsulation ? 1 : 0,
      c.hasStuds ? 1 : 0,
    ]),
    s: wall.studWallType,
    ...(wall.studWallType === 'i-joist' && wall.iJoistDepth ? { j: wall.iJoistDepth } : {}),
  };
  return compressToEncodedURIComponent(JSON.stringify(packed));
}

export function decodeWall(encoded: string | null | undefined): SharedWall | null {
  if (!encoded) return null;
  try {
    const json = decompressFromEncodedURIComponent(encoded) ?? encoded;
    return sanitizeWall(JSON.parse(json));
  } catch {
    return null;
  }
}

/** Validate anything that claims to be a wall (packed share data or a plain object). */
export function sanitizeWall(raw: unknown): SharedWall | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  let components: Omit<WallComponent, 'id'>[] | null = null;
  if (obj.v === 2 && Array.isArray(obj.c)) {
    components = (obj.c as unknown[]).flatMap((entry) => {
      if (!Array.isArray(entry)) return [];
      const [material, thickness, conductivity, mu, insulation, studs] = entry;
      return sanitizeLayer({
        material,
        thickness,
        conductivity,
        vaporResistance: mu ?? undefined,
        isInsulation: insulation === 1,
        hasStuds: studs === 1,
      });
    });
  } else if (Array.isArray(obj.components)) {
    components = (obj.components as unknown[]).flatMap((c) => sanitizeLayer(c));
  }
  if (!components) return null;

  const studType = (obj.s ?? obj.studWallType) as StudWallType;
  const depth = Number(obj.j ?? obj.iJoistDepth);
  return {
    components: components.slice(0, 12),
    studWallType: STUD_TYPES.includes(studType) ? studType : 'none',
    iJoistDepth: Number.isFinite(depth) && depth > 0 ? depth : undefined,
  };
}

function sanitizeLayer(raw: unknown): Omit<WallComponent, 'id'>[] {
  if (!raw || typeof raw !== 'object') return [];
  const c = raw as Record<string, unknown>;
  const thickness = Number(c.thickness);
  const conductivity = Number(c.conductivity);
  const mu = Number(c.vaporResistance);
  if (!Number.isFinite(thickness) || !Number.isFinite(conductivity)) return [];
  return [
    {
      material: typeof c.material === 'string' ? c.material.slice(0, 80) : '',
      thickness: Math.max(0, Math.min(thickness, 2000)),
      conductivity: Math.max(0, Math.min(conductivity, 500)),
      isInsulation: !!c.isInsulation,
      hasStuds: !!c.hasStuds,
      ...(Number.isFinite(mu) && mu > 0 ? { vaporResistance: mu } : {}),
    },
  ];
}

/** Full URL of the calculator with the wall encoded, respecting the deploy base path. */
export function buildShareUrl(wall: SharedWall): string {
  const { origin, pathname } = window.location;
  const base = pathname.replace(/calculator\/?$/, '').replace(/\/?$/, '/');
  return `${origin}${base}calculator/?${SHARE_PARAM}=${encodeWall(wall)}`;
}

function round(n: number, digits = 2): number {
  const f = 10 ** digits;
  return Math.round(n * f) / f;
}
