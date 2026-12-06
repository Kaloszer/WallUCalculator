/**
 * Collection of utility functions for house visualization calculations
 */

import type { WallComponent } from "@/app/components/calculator/types";

export interface WallLayer {
  component: WallComponent;
  /** Layer thickness in metres */
  thickness: number;
  /** Distance from the inside face to the start of the layer, in metres */
  start: number;
  /** Distance from the inside face to the end of the layer, in metres */
  end: number;
}

/** Layers in assembly order (inside to outside) with their offsets from the inside face. */
export function wallLayers(components: WallComponent[]): { layers: WallLayer[]; total: number } {
  let cursor = 0;
  const layers = components
    .filter((c) => c.thickness > 0)
    .map((component) => {
      const thickness = component.thickness / 1000;
      const start = cursor;
      cursor += thickness;
      return { component, thickness, start, end: cursor };
    });
  return { layers, total: cursor };
}

/** Roof rise from the eaves to the ridge over half the house width. */
export function calculateRoofHeight(angle: number, width: number): number {
  const angleRad = (angle * Math.PI) / 180;
  return Math.tan(angleRad) * (width / 2);
}

/** Height of the roof underside above a point x measured from the ridge. */
export function roofUnderside(x: number, eaves: number, halfSpan: number, pitchRad: number): number {
  return eaves + Math.tan(pitchRad) * (halfSpan - Math.abs(x));
}

/**
 * Outline of one gable wall layer: a pentagon up to the ridge, with the right
 * corner cut back for the stepped cutaway. The sloped edges sit just inside the
 * roof slab so no face is coplanar with the roof underside.
 */
export function gablePoints({
  halfWidth,
  cutX,
  eaves,
  halfSpan,
  pitchRad,
  penetration = 0.002,
}: {
  halfWidth: number;
  cutX: number;
  eaves: number;
  halfSpan: number;
  pitchRad: number;
  penetration?: number;
}): [number, number][] {
  const edge = (x: number) => roofUnderside(x, eaves, halfSpan, pitchRad) + penetration / Math.cos(pitchRad);
  const right = Math.max(0.001, Math.min(halfWidth, cutX));

  if (right >= halfWidth - 1e-6) {
    return [
      [-halfWidth, 0],
      [halfWidth, 0],
      [halfWidth, edge(halfWidth)],
      [0, edge(0)],
      [-halfWidth, edge(halfWidth)],
    ];
  }

  return [
    [-halfWidth, 0],
    [right, 0],
    [right, edge(right)],
    [0, edge(0)],
    [-halfWidth, edge(halfWidth)],
  ];
}

/**
 * Cross-section of the roof in the x-y plane, extruded along z. The underside
 * runs from the ridge down past the eaves, the top is offset by the roof
 * thickness, and the ridge is closed with a flat cap.
 */
export function roofSectionPoints({
  eaves,
  halfSpan,
  pitchRad,
  overhang,
  thickness,
}: {
  eaves: number;
  halfSpan: number;
  pitchRad: number;
  overhang: number;
  thickness: number;
}): [number, number][] {
  const sin = Math.sin(pitchRad);
  const cos = Math.cos(pitchRad);
  const ridge: [number, number] = [0, eaves + Math.tan(pitchRad) * halfSpan];
  const rightEave: [number, number] = [halfSpan + overhang * cos, eaves - overhang * sin];
  const leftEave: [number, number] = [-rightEave[0], rightEave[1]];
  const up = (point: [number, number], sign: number): [number, number] => [
    point[0] + sign * thickness * sin,
    point[1] + thickness * cos,
  ];

  return [
    rightEave,
    up(rightEave, 1),
    up(ridge, 1),
    up(ridge, -1),
    up(leftEave, -1),
    leftEave,
    ridge,
  ];
}

/** Bounding sphere of the house above the ground, for framing the camera. */
export function houseBoundingSphere(
  halfWidth: number,
  halfDepth: number,
  minY: number,
  maxY: number
): { centreY: number; radius: number } {
  const centreY = (minY + maxY) / 2;
  const radius = Math.sqrt(halfWidth ** 2 + halfDepth ** 2 + ((maxY - minY) / 2) ** 2);
  return { centreY, radius };
}
