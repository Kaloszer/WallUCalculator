"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { WallComponent } from "@/app/components/calculator/types";
import { getComponentColor } from "@/app/components/calculator/utils/visualizationHelpers";
import { gablePoints, wallLayers } from "../utils/houseCalculations";

interface WallSectionProps {
  components: WallComponent[];
  /** Inside width of the house, in metres */
  width: number;
  /** Inside depth of the house, in metres */
  depth: number;
  eavesHeight: number;
  roofAngle: number;
  /** Step per layer of the stepped cutaway at the front right corner, in metres */
  cutStep?: number;
}
/** Small overlaps keep touching boxes from sharing a face exactly. */
const OVERLAP = 0.001;
const CORNER_INSET = 0.002;

function toShape(points: [number, number][]): THREE.Shape {
  const shape = new THREE.Shape();
  points.forEach(([x, y], i) => (i === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y)));
  shape.closePath();
  return shape;
}

/**
 * The four walls of the house, one set of boxes per wall layer. Gable walls run
 * the full width and side walls fit between them, so every layer closes at the
 * corners. The front right corner is stepped back per layer to show the layers.
 */
export function WallSection({
  components,
  width,
  depth,
  eavesHeight,
  roofAngle,
  cutStep = 0.35,
}: WallSectionProps) {
  const { layers, total } = useMemo(() => wallLayers(components), [components]);
  const pitchRad = (roofAngle * Math.PI) / 180;
  const halfWidth = width / 2;
  const halfDepth = depth / 2;
  const halfSpan = halfWidth + total;
  // Keep the deepest step inside the house even for assemblies with many layers.
  const step = Math.min(cutStep, 1.8 / Math.max(layers.length, 1));

  return (
    <group>
      {layers.map((layer, index) => {
        const thickness = layer.thickness;
        const inner = layer.start;
        const outer = layer.end;
        const a = halfWidth + inner;
        const A = halfWidth + outer;
        const b = halfDepth + inner;
        const B = halfDepth + outer;
        const cut = (index + 1) * step;
        const cutX = Math.max(0.001, A - cut);
        const cutZ = Math.max(0.001, B - cut);
        const inset = Math.min(CORNER_INSET, thickness / 2);
        const color = getComponentColor(layer.component.material);

        const sideInset = index > 0 ? OVERLAP : 0;
        const zMin = -B + inset;
        const zMax = cutZ;
        const rightLength = Math.max(zMax - zMin, 0.001);
        const leftLength = Math.max(2 * B - 2 * inset, 0.001);

        const frontShape = toShape(
          gablePoints({ halfWidth: A, cutX, eaves: eavesHeight, halfSpan, pitchRad })
        );
        const backShape = toShape(
          gablePoints({ halfWidth: A, cutX: A, eaves: eavesHeight, halfSpan, pitchRad })
        );
        const frontDepth = thickness + sideInset;
        const frontZ = b - sideInset;

        return (
          <group key={layer.component.id}>
            {/* Right side wall, cut back at the front right corner */}
            <mesh position={[a + (thickness - inset) / 2, eavesHeight / 2, zMin + rightLength / 2]} castShadow receiveShadow>
              <boxGeometry args={[thickness - inset, eavesHeight, rightLength]} />
              <meshStandardMaterial color={color} roughness={0.85} metalness={0.05} />
            </mesh>

            {/* Left side wall */}
            <mesh position={[-(a + (thickness - inset) / 2), eavesHeight / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[thickness - inset, eavesHeight, leftLength]} />
              <meshStandardMaterial color={color} roughness={0.85} metalness={0.05} />
            </mesh>

            {/* Back gable wall */}
            <mesh position={[0, 0, -(b + thickness)]} castShadow receiveShadow>
              <extrudeGeometry args={[backShape, { depth: thickness + sideInset, bevelEnabled: false }]} />
              <meshStandardMaterial color={color} roughness={0.85} metalness={0.05} />
            </mesh>

            {/* Front gable wall, cut back at the front right corner */}
            <mesh position={[0, 0, frontZ]} castShadow receiveShadow>
              <extrudeGeometry args={[frontShape, { depth: frontDepth, bevelEnabled: false }]} />
              <meshStandardMaterial color={color} roughness={0.85} metalness={0.05} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
