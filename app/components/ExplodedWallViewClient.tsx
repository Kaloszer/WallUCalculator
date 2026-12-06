"use client"

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Geometry, Base, Subtraction } from '@react-three/csg';
import * as THREE from 'three';
import { WallComponent, ExampleWall, exampleWalls, StudWallConfig } from './calculator/types';
import { getComponentColor } from './calculator/utils/visualizationHelpers';

export type ExplodedWallViewProps = Record<string, never>;

type Ref<T> = { current: T };

// Extracted WallLayer component to properly use hooks
function WallLayer({
  component,
  layerPosition,
  explodedOffset,
  compressRef,
  index,
  studWallConfig
}: {
  component: WallComponent;
  layerPosition: number;
  explodedOffset: number;
  compressRef: Ref<boolean>;
  index: number;
  studWallConfig?: StudWallConfig;
}) {
  const [initialY] = useState(layerPosition + explodedOffset);
  const groupRef = useRef<THREE.Group>(null);
  const meshRef = useRef<THREE.Mesh>(null);
  const wasCompressingRef = useRef(false);
  const changedAtRef = useRef(0);

  const isBarrier = component.material.toLowerCase().includes('barrier') ||
    component.material.toLowerCase().includes('break');
  const visualThickness = component.thickness / 1000;
  const shouldRenderStuds = component.hasStuds && studWallConfig && studWallConfig.type !== 'none';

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

    const targetY = compressing ? layerPosition : layerPosition + explodedOffset;
    const diff = targetY - group.position.y;
    group.position.y = Math.abs(diff) > 0.001 ? group.position.y + diff * 0.08 : targetY;
  });

  return (
    <group key={component.id}>
      <group ref={groupRef} position-y={initialY}>
        {shouldRenderStuds ? (
          <mesh ref={meshRef} castShadow receiveShadow>
            <Geometry>
              <Base>
                <boxGeometry args={[1, visualThickness, 1]} />
                <meshStandardMaterial
                  color={getComponentColor(component.material)}
                  transparent={component.isInsulation || isBarrier}
                  opacity={isBarrier ? 0.9 : (component.isInsulation ? 0.7 : 1)}
                  roughness={isBarrier ? 0.4 : 0.8}
                  metalness={isBarrier ? 0.6 : 0.1}
                />
              </Base>
              {studWallConfig && (
                <Subtraction position={[0, 0, 0]}>
                  <boxGeometry args={[studWallConfig.studWidth / 1000, visualThickness, studWallConfig.studDepth / 1000]} />
                </Subtraction>
              )}
            </Geometry>
          </mesh>
        ) : (
          <mesh ref={meshRef} castShadow receiveShadow>
            <boxGeometry args={[1, visualThickness, 1]} />
            <meshStandardMaterial
              color={getComponentColor(component.material)}
              transparent={component.isInsulation || isBarrier}
              opacity={isBarrier ? 0.9 : (component.isInsulation ? 0.7 : 1)}
              roughness={isBarrier ? 0.4 : 0.8}
              metalness={isBarrier ? 0.6 : 0.1}
            />
          </mesh>
        )}
      </group>
    </group>
  );
}

function AnimatedWallMesh({
  components,
  studWallConfig,
  mouseRef,
  compressRef
}: {
  components: WallComponent[],
  studWallConfig?: StudWallConfig,
  mouseRef: Ref<{ x: number, y: number }>,
  compressRef: Ref<boolean>
}) {
  const rootRef = useRef<THREE.Group>(null);

  // Smoothly interpolate rotation toward the mouse-driven target
  useFrame(() => {
    const root = rootRef.current;
    if (!root) return;

    const easing = 0.08;
    const targetX = 0.2 + mouseRef.current.y * Math.PI / 4;
    const targetY = 0.3 + mouseRef.current.x * Math.PI / 4;
    root.rotation.x += (targetX - root.rotation.x) * easing;
    root.rotation.y += (targetY - root.rotation.y) * easing;
    root.rotation.z += (0 - root.rotation.z) * easing;
  });

  // Calculate the total thickness and center position
  const totalThickness = components.reduce((sum, comp) => sum + comp.thickness, 0) / 1000; // Convert to meters
  const centerY = totalThickness / 2;
  const spacing = 0.15; // Space between layers when exploded

  return (
    <group ref={rootRef}>
      {components.map((component, index) => {
        if (!component.thickness || !component.material) return null;

        // Calculate the layer's position in the assembled wall
        let layerPosition = -centerY;
        for (let i = 0; i < index; i++) {
          layerPosition += (components[i].thickness || 0) / 1000;
        }
        layerPosition += (component.thickness || 0) / 2000; // Add half of current layer thickness

        // When exploded, offset each layer by the spacing
        const explodedOffset = index * spacing;

        return (
          <WallLayer
            key={component.id}
            component={component}
            layerPosition={layerPosition}
            explodedOffset={explodedOffset}
            compressRef={compressRef}
            index={index}
            studWallConfig={studWallConfig}
          />
        );
      })}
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
        y: (-(e.clientY / window.innerHeight) * 2 + 1) * 0.7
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
    () => selectedWall.studWallType !== 'none' ? {
      type: selectedWall.studWallType,
      studWidth: 45,
      studDepth: selectedWall.iJoistDepth || 150,
      studSpacing: selectedWall.studWallType === 'i-joist' ? 600 : 400,
      studConductivity: selectedWall.studWallType === 'i-joist' ? 0.13 : 0.12,
      studArea: selectedWall.studWallType === 'i-joist' ? 0.1 : 0.15
    } : undefined,
    [selectedWall]
  );

  // Purely decorative: never blocks navigation, skipped for reduced motion
  const setCompress = (value: boolean) => {
    if (value && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    compressRef.current = value;
  };

  return (
    <div className="relative mt-6 h-[46vh] min-h-72 w-full max-w-5xl sm:h-[52vh]">
      <Canvas camera={{ position: [3, 2, 3], fov: 45 }} shadows>
        <ambientLight intensity={0.6} />
        <pointLight
          position={[10, 10, 10]}
          intensity={1.0}
          castShadow
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
        />
        <pointLight
          position={[-10, -10, -10]}
          intensity={0.4}
        />
        <AnimatedWallMesh
          components={components}
          studWallConfig={studWallConfig}
          mouseRef={mouseRef}
          compressRef={compressRef}
        />
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, -0.5, 0]}
          receiveShadow
        >
          <planeGeometry args={[10, 10]} />
          <shadowMaterial opacity={0.2} />
        </mesh>
        <OrbitControls enabled={false} />
      </Canvas>
      <Link
        href="/calculator"
        onPointerEnter={() => setCompress(true)}
        onPointerLeave={() => setCompress(false)}
        onPointerDown={() => setCompress(true)}
        onFocus={() => setCompress(true)}
        onBlur={() => setCompress(false)}
        className="absolute bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-primary px-6 py-3 font-semibold text-primary-foreground shadow-lg transition-all duration-200 hover:shadow-xl hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        Go to Calculator
      </Link>
    </div>
  );
}
