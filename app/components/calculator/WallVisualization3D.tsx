"use client"

import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { Geometry, Base, Subtraction } from '@react-three/csg'
import type { WallComponent, StudWallConfig } from "@/lib/types/domain"
import type { HygrothermalProfile } from "@/lib/calculations/hygrothermal";
import * as THREE from "three";
import { getComponentColor } from "./utils/visualizationHelpers";

interface WallVisualization3DProps {
  components: WallComponent[];
  studWallConfig?: StudWallConfig;
  profile?: HygrothermalProfile;
}

function Studs({ config }: { config: StudWallConfig }) {
  const studDepth = config.studDepth / 1000;
  const studWidth = config.studWidth / 1000;
  const woodColor = "#8B4513";
  const lightWoodColor = "#DEB887";

  const studPositions = [-0.5, 0, 0.5];

  const studs = studPositions.map((xPosition, i) => {
    if (config.type === 'i-joist') {
      const flangeWidth = 0.045;
      const halfStudDepth = studDepth / 2;

      return (
        <group key={i}>
          <mesh position={[xPosition, 0, -halfStudDepth + (flangeWidth / 2)]}>
            <boxGeometry args={[studWidth, 1, flangeWidth]} />
            <meshStandardMaterial color={woodColor} />
          </mesh>
          <mesh position={[xPosition, 0, halfStudDepth - (flangeWidth / 2)]}>
            <boxGeometry args={[studWidth, 1, flangeWidth]} />
            <meshStandardMaterial color={woodColor} />
          </mesh>
          <mesh position={[xPosition, 0, 0]}>
            <boxGeometry args={[studWidth, 1, (studDepth - (2 * flangeWidth))]} />
            <meshStandardMaterial color={lightWoodColor} />
          </mesh>
        </group>
      );
    } else {
      return (
        <mesh key={i} position={[xPosition, 0, 0]}>
          <boxGeometry args={[studWidth, 1, studDepth]} />
          <meshStandardMaterial color={woodColor} />
        </mesh>
      );
    }
  });

  return <>{studs}</>;
}

function StudVoids({ config }: { config: StudWallConfig }) {
  const studDepth = config.studDepth / 1000;
  const studWidth = config.studWidth / 1000;
  const studPositions = [-0.5, 0, 0.5];

  return studPositions.map((xPosition, i) => {
    if (config.type === 'i-joist') {
      return (
        <group key={i} position={[xPosition, 0, 0]}>
          <Subtraction>
            <boxGeometry args={[studWidth, 1, studDepth]} />
          </Subtraction>
        </group>
      );
    }

    return (
      <Subtraction key={i} position={[xPosition, 0, 0]}>
        <boxGeometry args={[studWidth, 1, studDepth]} />
      </Subtraction>
    );
  });
}

function WallMesh({ components, studWallConfig }: { components: WallComponent[], studWallConfig?: StudWallConfig }) {
  const totalThickness = components.reduce((sum, comp) => sum + comp.thickness, 0)
  // Distance of each layer start from the wall centre, inside first
  const starts = components.map((_, i) => -totalThickness / 2000 + components.slice(0, i).reduce((sum, c) => sum + c.thickness, 0) / 1000)

  return (
    <>
      {components.map((component, index) => {
        if (!(component.thickness > 0) || !component.material) return null;

        const isBarrier = component.material.toLowerCase().includes('barrier') ||
          component.material.toLowerCase().includes('break');
        const visualThickness = component.thickness / 1000;

        const position = starts[index] + (component.thickness / 1000) / 2

        const shouldRenderStuds = component.hasStuds &&
          studWallConfig &&
          studWallConfig.type !== 'none';

        const result = (
          <group key={component.id} rotation={[0, Math.PI / 2, 0]}>
            {shouldRenderStuds ? (
              <mesh position={[0, 0, -position]}>
                <Geometry>
                  <Base>
                    <boxGeometry args={[1, 1, visualThickness]} />
                    <meshStandardMaterial
                      color={getComponentColor(component.material)}
                      transparent={component.isInsulation || isBarrier}
                      opacity={isBarrier ? 0.9 : (component.isInsulation ? 0.7 : 1)}
                      roughness={isBarrier ? 0.4 : 0.8}
                      metalness={isBarrier ? 0.6 : 0.1}
                    />
                  </Base>
                  <StudVoids config={studWallConfig} />
                </Geometry>
              </mesh>
            ) : (
              <mesh position={[0, 0, -position]}>
                <boxGeometry args={[1, 1, visualThickness]} />
                <meshStandardMaterial
                  color={getComponentColor(component.material)}
                  transparent={component.isInsulation || isBarrier}
                  opacity={isBarrier ? 0.9 : (component.isInsulation ? 0.7 : 1)}
                  roughness={isBarrier ? 0.4 : 0.8}
                  metalness={isBarrier ? 0.6 : 0.1}
                />
              </mesh>
            )}
            {shouldRenderStuds && studWallConfig && (
              <group position={[0, 0, -position]}>
                <Studs config={studWallConfig} />
              </group>
            )}
          </group>
        )

        return result;
      })}
    </>
  )
}

export function WallVisualization3D({ components, studWallConfig, profile }: WallVisualization3DProps) {
  const visible = components.filter((c) => c.thickness > 0 && c.material);
  if (visible.length === 0) {
    return (
      <div className="flex h-96 items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
        Add layers in the Assembly tab to see them in 3D.
      </div>
    );
  }

  const totalThicknessMeters = visible.reduce((sum, c) => sum + c.thickness, 0) / 1000;
  const centerOffset = totalThicknessMeters / 2;
  const planes = (profile?.planes ?? []).filter((p) => p.rate > 0).map((p) => p.x / 1000);

  return (
    <div className="relative h-[28rem] overflow-hidden rounded-lg border bg-muted/30">
      <Canvas camera={{ position: [0.9, 0.6, 1.1], fov: 45 }}>
        <hemisphereLight args={["#ffffff", "#9aa5b1", 0.9]} />
        <directionalLight position={[3, 4, 2]} intensity={1.4} />
        <WallMesh components={visible} studWallConfig={studWallConfig} />
        {planes.map((x, i) => (
          <mesh key={i} position={[centerOffset - x, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[1.08, 1.08]} />
            <meshBasicMaterial color="#ef4444" opacity={0.35} transparent side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
        ))}
        <OrbitControls maxAzimuthAngle={Math.PI / 3} minAzimuthAngle={-Math.PI / 3} enablePan={false} minDistance={0.8} maxDistance={4} />
      </Canvas>
      <span className="pointer-events-none absolute left-3 top-3 rounded bg-background/80 px-2 py-0.5 text-xs font-medium tracking-wider text-muted-foreground">
        OUTSIDE
      </span>
      <span className="pointer-events-none absolute right-3 top-3 rounded bg-background/80 px-2 py-0.5 text-xs font-medium tracking-wider text-muted-foreground">
        INSIDE
      </span>
    </div>
  )
}
