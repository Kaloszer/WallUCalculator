"use client"

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { WallComponent, ExampleWall, exampleWalls, StudWallConfig } from './calculator/types';
import { getComponentColor } from './calculator/utils/visualizationHelpers';
import { insulationSegments, layoutWall, studPositions } from './calculator/utils/wallGeometry';

export type ExplodedWallViewProps = Record<string, never>;

type Ref<T> = { current: T };

/** Panel size in metres, thickness runs along y. */
const PANEL = 1;
/** Gap between layers when exploded. */
const SPACING = 0.15;
/** Gap between layers when compressed, so no faces ever coincide. */
const COMPRESSED_GAP = 0.001;
/** Fixed flange depth of an I-joist, in metres. */
const IJOIST_FLANGE = 0.045;

const WOOD_COLOR = "#8B4513";
const WEB_COLOR = "#DEB887";

interface LayerSpec {
  component: WallComponent;
  /** Thickness actually drawn, in metres */
  thickness: number;
  /** Centre of the layer when compressed */
  compressedY: number;
  /** Centre of the layer when exploded */
  explodedY: number;
}

/**
 * Positions for the compressed and exploded states, centred on the exploded
 * stack. The gap between neighbours only ever grows from 1 mm while animating.
 */
function buildSpecs(components: WallComponent[]): { specs: LayerSpec[]; halfExtent: number } {
  const { layers, total } = layoutWall(components);
  const gaps = Math.max(layers.length - 1, 0);
  const span = total + gaps * COMPRESSED_GAP;
  // Centre the visual middle of the stack, halfway between the exploded and
  // compressed extents, on the origin the camera looks at.
  const shift = (gaps * SPACING) / 2;

  let halfExtent = 0;
  const specs = layers.map((layer, index) => {
    const compressedY = -span / 2 + layer.start + index * COMPRESSED_GAP + layer.thickness / 2 - shift / 2;
    const explodedY = compressedY + index * SPACING;
    halfExtent = Math.max(halfExtent, Math.abs(explodedY) + layer.thickness / 2);
    return { component: layer.component, thickness: layer.thickness, compressedY, explodedY };
  });

  return { specs, halfExtent };
}

/** Frame the fully exploded wall by its bounding sphere, so the camera holds for every rotation. */
function FrameView({ radius }: { radius: number }) {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);

  const distance = useMemo(() => {
    if (!(camera instanceof THREE.PerspectiveCamera) || !size.width || !size.height) return 0;
    const vFov = THREE.MathUtils.degToRad(camera.fov);
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * (size.width / size.height));
    // The bounding sphere already carries slack, so no extra margin is added.
    return radius / Math.sin(Math.min(vFov, hFov) / 2);
  }, [radius, camera, size.width, size.height]);

  useEffect(() => {
    if (!distance) return;
    camera.position.set(3, 2, 3).normalize().multiplyScalar(distance);
    camera.lookAt(0, 0, 0);
  }, [distance, camera]);

  return null;
}

/** Studs placed by spacing, flush with the layer, with insulation boxes filling the gaps. */
function StudLayer({ config, thickness, color }: { config: StudWallConfig; thickness: number; color: string }) {
  const studWidth = Math.min(config.studWidth / 1000, PANEL);
  const positions = studPositions(config, PANEL);
  const segments = insulationSegments(positions, studWidth, PANEL);
  const flange = Math.min(IJOIST_FLANGE, thickness / 2);
  const web = thickness - 2 * flange;

  return (
    <group>
      {segments.map((segment, i) => (
        <mesh key={`cavity-${i}`} position={[segment.centre, 0, 0]}>
          <boxGeometry args={[segment.width, thickness, PANEL]} />
          <meshStandardMaterial color={color} roughness={0.9} metalness={0.02} />
        </mesh>
      ))}
      {positions.map((x) =>
        config.type === 'i-joist' ? (
          <group key={`stud-${x}`}>
            <mesh position={[x, thickness / 2 - flange / 2, 0]}>
              <boxGeometry args={[studWidth, flange, PANEL]} />
              <meshStandardMaterial color={WOOD_COLOR} roughness={0.8} metalness={0.05} />
            </mesh>
            <mesh position={[x, -thickness / 2 + flange / 2, 0]}>
              <boxGeometry args={[studWidth, flange, PANEL]} />
              <meshStandardMaterial color={WOOD_COLOR} roughness={0.8} metalness={0.05} />
            </mesh>
            {web > 0 && (
              <mesh position={[x, 0, 0]}>
                <boxGeometry args={[studWidth, web, PANEL]} />
                <meshStandardMaterial color={WEB_COLOR} roughness={0.8} metalness={0.05} />
              </mesh>
            )}
          </group>
        ) : (
          <mesh key={`stud-${x}`} position={[x, 0, 0]}>
            <boxGeometry args={[studWidth, thickness, PANEL]} />
            <meshStandardMaterial color={WOOD_COLOR} roughness={0.8} metalness={0.05} />
          </mesh>
        )
      )}
    </group>
  );
}

function WallLayer({
  spec,
  index,
  compressRef,
  studWallConfig,
}: {
  spec: LayerSpec;
  index: number;
  compressRef: Ref<boolean>;
  studWallConfig?: StudWallConfig;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const [initialY] = useState(spec.explodedY);
  const wasCompressingRef = useRef(false);
  const changedAtRef = useRef(0);

  const material = spec.component.material.toLowerCase();
  const isBarrier = material.includes('barrier') || material.includes('break');
  const shouldRenderStuds = spec.component.hasStuds && studWallConfig && studWallConfig.type !== 'none';

  useFrame(({ clock }) => {
    const group = groupRef.current;
    if (!group) return;

    const compressing = compressRef.current;
    if (compressing !== wasCompressingRef.current) {
      wasCompressingRef.current = compressing;
      changedAtRef.current = clock.elapsedTime;
    }

    // Stagger layers when compressing
    if (compressing && clock.elapsedTime - changedAtRef.current < index * 0.1) {
      return;
    }

    const targetY = compressing ? spec.compressedY : spec.explodedY;
    const diff = targetY - group.position.y;
    group.position.y = Math.abs(diff) > 0.001 ? group.position.y + diff * 0.08 : targetY;
  });

  return (
    <group ref={groupRef} position-y={initialY}>
      {shouldRenderStuds && studWallConfig ? (
        <StudLayer config={studWallConfig} thickness={spec.thickness} color={getComponentColor(spec.component.material)} />
      ) : (
        <mesh>
          <boxGeometry args={[PANEL, spec.thickness, PANEL]} />
          <meshStandardMaterial
            color={getComponentColor(spec.component.material)}
            roughness={isBarrier ? 0.4 : 0.85}
            metalness={isBarrier ? 0.2 : 0.05}
          />
        </mesh>
      )}
    </group>
  );
}

function AnimatedWallMesh({
  specs,
  studWallConfig,
  mouseRef,
  compressRef,
}: {
  specs: LayerSpec[];
  studWallConfig?: StudWallConfig;
  mouseRef: Ref<{ x: number; y: number }>;
  compressRef: Ref<boolean>;
}) {
  const rootRef = useRef<THREE.Group>(null);

  // Smoothly interpolate rotation toward the mouse-driven target
  useFrame(() => {
    const root = rootRef.current;
    if (!root) return;

    const easing = 0.08;
    const targetX = 0.2 + (mouseRef.current.y * Math.PI) / 4;
    const targetY = 0.3 + (mouseRef.current.x * Math.PI) / 4;
    root.rotation.x += (targetX - root.rotation.x) * easing;
    root.rotation.y += (targetY - root.rotation.y) * easing;
    root.rotation.z += (0 - root.rotation.z) * easing;
  });

  return (
    <group ref={rootRef}>
      {specs.map((spec, index) => (
        <WallLayer
          key={spec.component.id}
          spec={spec}
          index={index}
          compressRef={compressRef}
          studWallConfig={studWallConfig}
        />
      ))}
    </group>
  );
}

export default function ExplodedWallViewClient() {
  const mouseRef = useRef({ x: 0, y: 0 });
  const compressRef = useRef(false);
  const [selectedWall] = useState<ExampleWall>(() => {
    const randomIndex = Math.floor(Math.random() * exampleWalls.length);
    return exampleWalls[randomIndex];
  });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      // Convert mouse position to range -1 to 1
      mouseRef.current = {
        x: ((e.clientX / window.innerWidth) * 2 - 1) * 0.7,
        y: (-(e.clientY / window.innerHeight) * 2 + 1) * 0.7,
      };
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);

  const components = useMemo<WallComponent[]>(
    () => selectedWall.components.map((comp, index) => ({ ...comp, id: index })),
    [selectedWall]
  );

  const studWallConfig = useMemo<StudWallConfig | undefined>(
    () =>
      selectedWall.studWallType !== 'none'
        ? {
            type: selectedWall.studWallType,
            studWidth: 45,
            studDepth: selectedWall.iJoistDepth || 150,
            studSpacing: selectedWall.studWallType === 'i-joist' ? 600 : 400,
            studConductivity: selectedWall.studWallType === 'i-joist' ? 0.13 : 0.12,
            studArea: selectedWall.studWallType === 'i-joist' ? 0.1 : 0.15,
          }
        : undefined,
    [selectedWall]
  );

  const { specs, radius } = useMemo(() => {
    const { specs, halfExtent } = buildSpecs(components);
    const half = PANEL / 2;
    return { specs, radius: Math.sqrt(half * half * 2 + halfExtent * halfExtent) };
  }, [components]);

  // Purely decorative: never blocks navigation, skipped for reduced motion
  const setCompress = (value: boolean) => {
    if (value && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    compressRef.current = value;
  };

  return (
    <div className="mt-6 w-full max-w-5xl">
      <div
        role="img"
        aria-label={`Exploded 3D view of a ${specs.length} layer wall${studWallConfig ? ' with studs' : ''}`}
        className="h-[46vh] min-h-72 w-full sm:h-[52vh]"
      >
        <Canvas camera={{ position: [3, 2, 3], fov: 45 }}>
          <hemisphereLight args={["#ffffff", "#9aa5b1", 0.8]} />
          <ambientLight intensity={0.4} />
          <directionalLight position={[4, 6, 3]} intensity={1.8} />
          <directionalLight position={[-4, 3, -3]} intensity={0.8} />

          <FrameView radius={radius} />
          <AnimatedWallMesh
            specs={specs}
            studWallConfig={studWallConfig}
            mouseRef={mouseRef}
            compressRef={compressRef}
          />
          <ContactShadows
            position={[0, -radius - 0.02, 0]}
            opacity={0.45}
            scale={3}
            blur={2.5}
            far={radius * 2 + 1}
            resolution={512}
          />
          <OrbitControls enabled={false} />
        </Canvas>
      </div>
      <div className="mt-6 flex justify-center">
        <Link
          href="/calculator"
          onPointerEnter={() => setCompress(true)}
          onPointerLeave={() => setCompress(false)}
          onPointerDown={() => setCompress(true)}
          onFocus={() => setCompress(true)}
          onBlur={() => setCompress(false)}
          className="whitespace-nowrap rounded-lg bg-primary px-6 py-3 font-semibold text-primary-foreground shadow-lg transition-all duration-200 hover:shadow-xl hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          Go to Calculator
        </Link>
      </div>
    </div>
  );
}
