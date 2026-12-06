"use client"

import { useEffect, useMemo, useRef, type RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, Edges, OrbitControls } from '@react-three/drei'
import type { WallComponent, StudWallConfig } from "@/lib/types/domain"
import type { HygrothermalProfile } from "@/lib/calculations/hygrothermal";
import * as THREE from "three";
import { getComponentColor } from "./utils/visualizationHelpers";

interface WallVisualization3DProps {
  components: WallComponent[];
  studWallConfig?: StudWallConfig;
  profile?: HygrothermalProfile;
}

/** Panel size in metres. Wall thickness runs along x, width along z, height along y. */
const PANEL_WIDTH = 1.2;
const PANEL_HEIGHT = 1.0;
/** Membranes are 1 mm or less, draw them at 6 mm so they stay visible. */
const MIN_DRAWN_THICKNESS = 0.006;
/** Fixed flange depth of an I-joist, in metres. */
const IJOIST_FLANGE = 0.045;
/** Height of the face labels above the top edge, in metres. */
const LABEL_LIFT = 0.06;

const WOOD_COLOR = "#8B4513";
const WEB_COLOR = "#DEB887";

interface DrawnLayer {
  component: WallComponent;
  /** Thickness actually drawn, in metres (after the minimum) */
  thickness: number;
  /** Centre of the layer on the x axis */
  x: number;
}

/** Thickness a component gets in the drawing: 0 when it is not shown, at least 6 mm otherwise. */
function drawnThickness(component: WallComponent): number {
  if (!(component.thickness > 0) || !component.material) return 0;
  return Math.max(component.thickness / 1000, MIN_DRAWN_THICKNESS);
}

/** Map a real depth from the inside surface (mm) onto the drawn wall (m). */
function mapToDrawn(xMm: number, components: WallComponent[]): number {
  const x = xMm / 1000;
  let real = 0;
  let drawn = 0;
  for (const component of components) {
    const t = component.thickness / 1000;
    if (!(t > 0)) continue;
    const d = drawnThickness(component);
    if (x <= real + t + 1e-9) {
      const f = Math.min(1, Math.max(0, (x - real) / t));
      return drawn + f * d;
    }
    real += t;
    drawn += d;
  }
  return drawn;
}

function layout(components: WallComponent[]): { layers: DrawnLayer[]; total: number } {
  const total = components.reduce((sum, c) => sum + drawnThickness(c), 0);
  let start = 0;
  const layers = components.map((component) => {
    const thickness = drawnThickness(component);
    const layer = { component, thickness, x: total / 2 - start - thickness / 2 };
    start += thickness;
    return layer;
  });
  return { layers, total };
}

/** Stud centres across the panel, from the spacing, keeping every stud fully inside. */
function studPositions(config: StudWallConfig): number[] {
  const spacing = config.studSpacing / 1000;
  const studWidth = Math.min(config.studWidth / 1000, PANEL_WIDTH);
  const maxOffset = PANEL_WIDTH / 2 - studWidth / 2;
  if (!(spacing > 0) || maxOffset <= 0) return [0];
  const count = Math.floor(maxOffset / spacing + 1e-9);
  const positions: number[] = [];
  for (let i = -count; i <= count; i++) positions.push(i * spacing);
  return positions;
}

/** Gaps between the studs, as z centre and width, so studs and insulation never overlap. */
function insulationSegments(positions: number[], studWidth: number): { z: number; width: number }[] {
  const segments: { z: number; width: number }[] = [];
  let cursor = -PANEL_WIDTH / 2;
  for (const position of [...positions].sort((a, b) => a - b)) {
    const left = position - studWidth / 2;
    const right = position + studWidth / 2;
    if (left - cursor > 1e-6) segments.push({ z: (cursor + left) / 2, width: left - cursor });
    cursor = Math.max(cursor, right);
  }
  if (PANEL_WIDTH / 2 - cursor > 1e-6) {
    segments.push({ z: (cursor + PANEL_WIDTH / 2) / 2, width: PANEL_WIDTH / 2 - cursor });
  }
  return segments;
}

function Stud({ config, x, z, thickness }: { config: StudWallConfig; x: number; z: number; thickness: number }) {
  const studWidth = Math.min(config.studWidth / 1000, PANEL_WIDTH);

  if (config.type === 'i-joist') {
    const flange = Math.min(IJOIST_FLANGE, thickness / 2);
    const web = thickness - 2 * flange;
    return (
      <group>
        <mesh position={[x + thickness / 2 - flange / 2, 0, z]}>
          <boxGeometry args={[flange, PANEL_HEIGHT, studWidth]} />
          <meshStandardMaterial color={WOOD_COLOR} roughness={0.8} metalness={0.05} />
        </mesh>
        <mesh position={[x - thickness / 2 + flange / 2, 0, z]}>
          <boxGeometry args={[flange, PANEL_HEIGHT, studWidth]} />
          <meshStandardMaterial color={WOOD_COLOR} roughness={0.8} metalness={0.05} />
        </mesh>
        {web > 0 && (
          <mesh position={[x, 0, z]}>
            <boxGeometry args={[web, PANEL_HEIGHT, studWidth]} />
            <meshStandardMaterial color={WEB_COLOR} roughness={0.8} metalness={0.05} />
          </mesh>
        )}
      </group>
    );
  }

  return (
    <mesh position={[x, 0, z]}>
      <boxGeometry args={[thickness, PANEL_HEIGHT, studWidth]} />
      <meshStandardMaterial color={WOOD_COLOR} roughness={0.8} metalness={0.05} />
    </mesh>
  );
}

/** A stud layer: insulation boxes between the studs, studs flush with both faces. */
function StuddedLayer({ component, config, x, thickness }: { component: WallComponent; config: StudWallConfig; x: number; thickness: number }) {
  const color = getComponentColor(component.material);
  const positions = studPositions(config);
  const studWidth = Math.min(config.studWidth / 1000, PANEL_WIDTH);
  const segments = insulationSegments(positions, studWidth);

  return (
    <group>
      {segments.map((segment, i) => (
        <mesh key={`cavity-${i}`} position={[x, 0, segment.z]}>
          <boxGeometry args={[thickness, PANEL_HEIGHT, segment.width]} />
          <meshStandardMaterial color={color} roughness={0.9} metalness={0.02} />
        </mesh>
      ))}
      {positions.map((z, i) => (
        <Stud key={`stud-${i}`} config={config} x={x} z={z} thickness={thickness} />
      ))}
    </group>
  );
}

function Layer({ layer, studWallConfig }: { layer: DrawnLayer; studWallConfig?: StudWallConfig }) {
  const { component, thickness, x } = layer;

  if (component.hasStuds && studWallConfig && studWallConfig.type !== 'none') {
    return <StuddedLayer component={component} config={studWallConfig} x={x} thickness={thickness} />;
  }

  const material = component.material.toLowerCase();
  const isBarrier = material.includes('barrier') || material.includes('break');

  return (
    <mesh position={[x, 0, 0]}>
      <boxGeometry args={[thickness, PANEL_HEIGHT, PANEL_WIDTH]} />
      <meshStandardMaterial
        color={getComponentColor(component.material)}
        roughness={isBarrier ? 0.4 : 0.85}
        metalness={isBarrier ? 0.2 : 0.05}
      />
    </mesh>
  );
}

interface OrbitControlsLike {
  target: THREE.Vector3;
  update: () => void;
}

/**
 * Frame the wall by its bounding sphere, which looks the same from every orbit
 * angle, so the fit holds while the wall is rotated.
 */
function FrameWall({ radius }: { radius: number }) {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const controls = useThree((state) => state.controls);

  const distance = useMemo(() => {
    if (!(camera instanceof THREE.PerspectiveCamera) || !size.width || !size.height) return 0;
    const vFov = THREE.MathUtils.degToRad(camera.fov);
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * (size.width / size.height));
    const fov = Math.min(vFov, hFov);
    return (radius * 1.15) / Math.sin(fov / 2);
  }, [radius, camera, size.width, size.height]);

  useEffect(() => {
    if (!distance) return;
    camera.position.set(1.4, 0.9, 1.8).normalize().multiplyScalar(distance);
    camera.lookAt(0, 0, 0);
    if (controls) {
      const orbit = controls as unknown as OrbitControlsLike;
      orbit.target.set(0, 0, 0);
      orbit.update();
    }
  }, [distance, camera, controls]);

  return (
    <OrbitControls
      makeDefault
      enablePan={false}
      minDistance={distance * 0.6}
      maxDistance={distance ? distance * 3 : Infinity}
      minPolarAngle={0.15}
      maxPolarAngle={Math.PI - 0.15}
    />
  );
}

/**
 * Place the face labels in screen space from their 3D anchors. A label fades out
 * as its face turns away from the camera, so it never shows through the wall.
 */
function FaceLabelTracker({
  insideRef,
  outsideRef,
  insideX,
  outsideX,
}: {
  insideRef: RefObject<HTMLSpanElement | null>;
  outsideRef: RefObject<HTMLSpanElement | null>;
  insideX: number;
  outsideX: number;
}) {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const projected = useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    const place = (el: HTMLSpanElement | null, x: number, normal: number) => {
      if (!el) return;
      const point = projected.set(x, PANEL_HEIGHT / 2 + LABEL_LIFT, 0).project(camera);
      const facing = (camera.position.x - x) * normal;
      const opacity = THREE.MathUtils.smoothstep(facing, 0, 0.12);
      if (point.z > 1 || opacity < 0.02) {
        el.style.display = 'none';
        return;
      }
      el.style.display = 'block';
      el.style.opacity = String(opacity);
      el.style.transform = `translate(-50%, -50%) translate(${(point.x * 0.5 + 0.5) * size.width}px, ${(-point.y * 0.5 + 0.5) * size.height}px)`;
    };
    place(insideRef.current, insideX, 1);
    place(outsideRef.current, outsideX, -1);
  });

  return null;
}

const labelClass =
  'pointer-events-none absolute left-0 top-0 rounded bg-background/80 px-2 py-0.5 text-xs font-medium tracking-wider text-muted-foreground';

export function WallVisualization3D({ components, studWallConfig, profile }: WallVisualization3DProps) {
  const visible = components.filter((c) => c.thickness > 0 && c.material);
  const insideRef = useRef<HTMLSpanElement>(null);
  const outsideRef = useRef<HTMLSpanElement>(null);

  if (visible.length === 0) {
    return (
      <div className="flex h-96 items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
        Add layers in the Assembly tab to see them in 3D.
      </div>
    );
  }

  const { layers, total } = layout(visible);
  const planes = (profile?.planes ?? []).filter((p) => p.rate > 0).map((p) => total / 2 - mapToDrawn(p.x, components));
  const radius = 0.5 * Math.sqrt(PANEL_WIDTH ** 2 + PANEL_HEIGHT ** 2 + total ** 2);

  return (
    <div className="relative h-[28rem] overflow-hidden rounded-lg border bg-muted/30">
      <Canvas camera={{ position: [1.4, 0.9, 1.8], fov: 45 }} dpr={[1, 2]}>
        <hemisphereLight args={["#ffffff", "#9aa5b1", 0.8]} />
        <ambientLight intensity={0.35} />
        <directionalLight position={[3, 4, 2]} intensity={1.6} />
        <directionalLight position={[-3, 2, -2]} intensity={0.8} />
        <FrameWall radius={radius} />
        {layers.map((layer) => (
          <Layer key={layer.component.id} layer={layer} studWallConfig={studWallConfig} />
        ))}
        {planes.map((x, i) => (
          <mesh key={`plane-${i}`} position={[x, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[PANEL_WIDTH + 0.06, PANEL_HEIGHT + 0.06]} />
            <meshBasicMaterial
              color="#ef4444"
              opacity={0.5}
              transparent
              side={THREE.DoubleSide}
              depthWrite={false}
              polygonOffset
              polygonOffsetFactor={-1}
              polygonOffsetUnits={-1}
            />
            <Edges color="#ef4444" />
          </mesh>
        ))}
        <ContactShadows position={[0, -PANEL_HEIGHT / 2 - 0.02, 0]} opacity={0.4} scale={4} blur={2.2} far={1.2} resolution={512} />
        <FaceLabelTracker
          insideRef={insideRef}
          outsideRef={outsideRef}
          insideX={total / 2 + 0.02}
          outsideX={-total / 2 - 0.02}
        />
      </Canvas>
      <span ref={insideRef} className={labelClass} style={{ display: 'none' }}>
        INSIDE
      </span>
      <span ref={outsideRef} className={labelClass} style={{ display: 'none' }}>
        OUTSIDE
      </span>
    </div>
  )
}
