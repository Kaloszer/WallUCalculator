"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { roofSectionPoints } from "../utils/houseCalculations";

interface RoofSectionProps {
  /** Roof pitch in degrees */
  angle: number;
  /** Height of the eaves */
  eavesHeight: number;
  /** Half the house width to the outside face */
  halfSpan: number;
  /** Length of the roof along the ridge */
  depth: number;
  overhang?: number;
  thickness?: number;
}

/**
 * Both roof panels as one extruded cross-section: the underside touches the
 * outer top edge of the side walls and rises to the ridge, the panels meet in a
 * closed ridge cap, and the eaves overhang the walls.
 */
export function RoofSection({
  angle,
  eavesHeight,
  halfSpan,
  depth,
  overhang = 0.3,
  thickness = 0.25,
}: RoofSectionProps) {
  const shape = useMemo(() => {
    const pitchRad = (angle * Math.PI) / 180;
    const points = roofSectionPoints({ eaves: eavesHeight, halfSpan, pitchRad, overhang, thickness });
    const s = new THREE.Shape();
    points.forEach(([x, y], i) => (i === 0 ? s.moveTo(x, y) : s.lineTo(x, y)));
    s.closePath();
    return s;
  }, [angle, eavesHeight, halfSpan, overhang, thickness]);

  return (
    <mesh position={[0, 0, -depth / 2]} castShadow receiveShadow>
      <extrudeGeometry args={[shape, { depth, bevelEnabled: false }]} />
      <meshStandardMaterial color="#3f4650" roughness={0.85} metalness={0.05} />
    </mesh>
  );
}
