"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { Slider } from "@/components/ui/slider";
import { WallComponent } from "@/app/components/calculator/types";
import { getComponentColor } from "@/app/components/calculator/utils/visualizationHelpers";
import { WallSection } from "./components/WallSection";
import { RoofSection } from "./components/RoofSection";
import { houseBoundingSphere, wallLayers, type WallLayer } from "./utils/houseCalculations";

interface HouseVisualizationProps {
  wallAssembly: {
    components: WallComponent[];
    studWallType: string;
  };
}

/** Inside footprint and height of the house, in metres. */
const WIDTH = 6;
const DEPTH = 8;
const EAVES = 2.7;
const OVERHANG = 0.3;
const ROOF_THICKNESS = 0.25;
const GROUND_Y = -0.1;

function subscribeTheme(callback: () => void) {
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}

/** Follows the `dark` class on <html> so the scene updates when the toggle is clicked. */
function useIsDarkMode(): boolean {
  return useSyncExternalStore(
    subscribeTheme,
    () => document.documentElement.classList.contains("dark"),
    () => false
  );
}

interface OrbitControlsLike {
  target: THREE.Vector3;
  update: () => void;
}

/**
 * Frame the house by its bounding sphere, which looks the same from every
 * orbit angle. The orbit direction is kept when the fit changes.
 */
function FrameHouse({ radius, centreY, background }: { radius: number; centreY: number; background: string }) {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const controls = useThree((state) => state.controls);

  const distance = useMemo(() => {
    if (!(camera instanceof THREE.PerspectiveCamera) || !size.width || !size.height) return 0;
    const vFov = THREE.MathUtils.degToRad(camera.fov);
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * (size.width / size.height));
    return (radius * 1.15) / Math.sin(Math.min(vFov, hFov) / 2);
  }, [radius, camera, size.width, size.height]);

  const target = useMemo(() => new THREE.Vector3(0, centreY, 0), [centreY]);

  const orbitControls = useMemo(() => controls as unknown as OrbitControlsLike | null, [controls]);

  useEffect(() => {
    if (!distance || !(camera instanceof THREE.PerspectiveCamera)) return;
    const direction = camera.position.clone().sub(target);
    if (direction.lengthSq() < 1e-6) direction.set(1, 0.62, 1);
    direction.normalize();
    camera.position.copy(target).addScaledVector(direction, distance);
    camera.lookAt(target);
    if (orbitControls) {
      orbitControls.target.copy(target);
      orbitControls.update();
    }
  }, [distance, camera, target, orbitControls]);

  return (
    <>
      {distance > 0 && <fog attach="fog" args={[background, distance * 1.5, distance * 4]} />}
      <OrbitControls
        makeDefault
        enablePan={false}
        zoomToCursor
        minDistance={distance ? distance * 0.25 : 1}
        maxDistance={distance ? distance * 2.5 : 60}
        minPolarAngle={0.15}
        maxPolarAngle={Math.PI / 2 - 0.05}
      />
    </>
  );
}

/** Door and two windows on the front gable, a few mm proud of the outer layer. */
function FrontDetails({ halfDepth, totalThickness }: { halfDepth: number; totalThickness: number }) {
  const z = halfDepth + totalThickness - 0.022;
  return (
    <group>
      <mesh position={[0, 1.05, z]} castShadow>
        <boxGeometry args={[1.1, 2.1, 0.05]} />
        <meshStandardMaterial color="#1f2933" roughness={0.6} metalness={0.1} />
      </mesh>
      {[-1.5, -2.55].map((x) => (
        <mesh key={x} position={[x, 1.55, z]} castShadow>
          <boxGeometry args={[0.8, 1, 0.05]} />
          <meshStandardMaterial color="#1f2933" roughness={0.6} metalness={0.1} />
        </mesh>
      ))}
    </group>
  );
}

/** Layers inside to outside with a colour swatch, used by the overlay and the mobile block. */
function LayerLegend({ layers }: { layers: WallLayer[] }) {
  return (
    <>
      <p className="mb-1 font-medium">Wall layers, inside to outside</p>
      <ul className="space-y-0.5">
        {layers.map((layer) => (
          <li key={layer.component.id} className="flex items-center gap-2">
            <span
              className="size-2.5 shrink-0 rounded-sm ring-1 ring-foreground/25"
              style={{ backgroundColor: getComponentColor(layer.component.material) }}
            />
            <span className="truncate">{layer.component.material}</span>
            <span className="ml-auto tabular-nums text-muted-foreground">{layer.component.thickness} mm</span>
          </li>
        ))}
      </ul>
    </>
  );
}

export function HouseVisualization({ wallAssembly }: HouseVisualizationProps) {
  const [roofAngle, setRoofAngle] = useState(30);
  const dark = useIsDarkMode();

  const { layers, total } = useMemo(() => wallLayers(wallAssembly.components), [wallAssembly.components]);

  const pitchRad = (roofAngle * Math.PI) / 180;
  const halfSpan = WIDTH / 2 + total;
  const ridgeUnder = EAVES + Math.tan(pitchRad) * halfSpan;
  const ridgeTop = ridgeUnder + ROOF_THICKNESS * Math.cos(pitchRad);
  const roofDepth = DEPTH + 2 * total + 2 * OVERHANG;
  const maxX = halfSpan + OVERHANG * Math.cos(pitchRad) + ROOF_THICKNESS * Math.sin(pitchRad);
  const { centreY, radius } = houseBoundingSphere(maxX, roofDepth / 2, -0.12, ridgeTop);

  const background = dark ? "#141b24" : "#dbe7f3";

  return (
    <div className="w-full">
      <div className="mb-4 max-w-md space-y-2">
        <div className="block text-sm font-medium">
          <span id="roofPitchLabel">Roof pitch</span>: {roofAngle}°
        </div>
        <Slider
          aria-labelledby="roofPitchLabel"
          getValueText={(v) => `${v}°`}
          min={15}
          max={50}
          step={1}
          value={[roofAngle]}
          className="py-3 [&_[data-slot=slider-thumb]]:size-6 sm:py-0 sm:[&_[data-slot=slider-thumb]]:size-4"
          onValueChange={(next) => setRoofAngle(next[0] ?? roofAngle)}
        />
      </div>

      <div
        role="img"
        aria-label={`House with a ${roofAngle}° roof and a stepped cutaway showing ${layers.length} wall layers`}
        className="relative h-80 overflow-hidden rounded-xl border bg-card sm:h-[60vh] sm:min-h-96"
      >
        <Canvas shadows={{ type: THREE.PCFShadowMap }} camera={{ position: [12, 8, 12], fov: 50 }}>
          <color attach="background" args={[background]} />
          <hemisphereLight args={["#ffffff", dark ? "#3a4756" : "#8d9aa5", 0.7]} />
          <ambientLight intensity={0.35} />
          <directionalLight
            position={[10, 14, 8]}
            intensity={1.6}
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-camera-left={-14}
            shadow-camera-right={14}
            shadow-camera-top={14}
            shadow-camera-bottom={-14}
            shadow-camera-near={0.5}
            shadow-camera-far={60}
            shadow-bias={-0.0004}
            shadow-normalBias={0.02}
            shadow-radius={4}
          />
          <directionalLight position={[-8, 6, -6]} intensity={0.5} />

          <WallSection
            components={wallAssembly.components}
            width={WIDTH}
            depth={DEPTH}
            eavesHeight={EAVES}
            roofAngle={roofAngle}
          />

          <RoofSection
            angle={roofAngle}
            eavesHeight={EAVES}
            halfSpan={halfSpan}
            depth={roofDepth}
            overhang={OVERHANG}
            thickness={ROOF_THICKNESS}
          />

          {/* Floor slab, 1 mm below the wall base so no faces are coplanar */}
          <mesh position={[0, -0.061, 0]} receiveShadow>
            <boxGeometry args={[WIDTH + 2 * total + 0.16, 0.12, DEPTH + 2 * total + 0.16]} />
            <meshStandardMaterial color="#8b8f96" roughness={0.9} />
          </mesh>

          {/* Ground */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, GROUND_Y, 0]} receiveShadow>
            <circleGeometry args={[90, 64]} />
            <meshStandardMaterial color="#72855f" roughness={1} />
          </mesh>

          <FrontDetails halfDepth={DEPTH / 2} totalThickness={total} />

          <FrameHouse radius={radius} centreY={centreY} background={background} />
        </Canvas>

        <div className="pointer-events-none absolute left-3 top-3 hidden max-w-56 rounded-md border bg-background/85 px-3 py-2 text-xs text-foreground shadow-sm sm:block">
          <LayerLegend layers={layers} />
        </div>
      </div>

      <p className="mt-2 text-xs text-muted-foreground">
        <span className="sm:hidden">Drag to orbit, pinch to zoom</span>
        <span className="hidden sm:inline">Drag to orbit, scroll or pinch to zoom</span>
      </p>

      <div className="mt-3 rounded-md border bg-background/85 px-3 py-2 text-xs text-foreground shadow-sm sm:hidden">
        <LayerLegend layers={layers} />
      </div>
    </div>
  );
}
