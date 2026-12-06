/**
 * Calculator types and example walls.
 *
 * Layers are listed from the inside (room side) to the outside.
 */

import type { ExampleWall, StudWallConfig, StudWallType, WallComponent } from '@/lib/types/domain';

export type { ExampleWall, StudWallConfig, StudWallType, WallComponent };
export { MATERIALS as commonMaterials } from '@/lib/constants/materials';
export { IJOIST_DEPTHS, STUD_WALL_CONFIGS as studWallConfigs } from '@/lib/constants/studWalls';
export { MAX_LAYERS } from './context/WallCalculatorContext';

export const exampleWalls: ExampleWall[] = [
  {
    name: 'Timber frame with service layer',
    studWallType: 'standard',
    components: [
      { material: 'Gypsum Board', thickness: 12.5, conductivity: 0.2, isInsulation: false, vaporResistance: 8 },
      { material: 'Service Space', thickness: 50, conductivity: 0.036, isInsulation: true, vaporResistance: 1 },
      { material: 'Vapour Barrier', thickness: 1, conductivity: 0.4, isInsulation: false, vaporResistance: 100000 },
      { material: 'Mineral Wool λ0.036', thickness: 150, conductivity: 0.036, isInsulation: true, hasStuds: true, vaporResistance: 1 },
      { material: 'Windbreak', thickness: 1, conductivity: 0.2, isInsulation: false, vaporResistance: 100 },
    ],
  },
  {
    name: 'I-joist wall with wood fibre board',
    studWallType: 'i-joist',
    iJoistDepth: 250,
    components: [
      { material: 'Gypsum Board', thickness: 12.5, conductivity: 0.2, isInsulation: false, vaporResistance: 8 },
      { material: 'OSB', thickness: 15, conductivity: 0.13, isInsulation: false, vaporResistance: 150 },
      { material: 'Mineral Wool λ0.036', thickness: 250, conductivity: 0.036, isInsulation: true, hasStuds: true, vaporResistance: 1 },
      { material: 'Wood Fibre Board', thickness: 60, conductivity: 0.048, isInsulation: true, vaporResistance: 5 },
    ],
  },
  {
    name: 'Concrete with EPS (ETICS)',
    studWallType: 'none',
    components: [
      { material: 'Plaster', thickness: 15, conductivity: 0.5, isInsulation: false, vaporResistance: 10 },
      { material: 'Concrete', thickness: 200, conductivity: 1.7, isInsulation: false, vaporResistance: 100 },
      { material: 'EPS Foam', thickness: 150, conductivity: 0.035, isInsulation: true, vaporResistance: 50 },
      { material: 'Plaster', thickness: 8, conductivity: 0.5, isInsulation: false, vaporResistance: 10 },
    ],
  },
  {
    name: 'Brick cavity wall, full fill',
    studWallType: 'none',
    components: [
      { material: 'Plaster', thickness: 15, conductivity: 0.5, isInsulation: false, vaporResistance: 10 },
      { material: 'Brick', thickness: 102, conductivity: 0.77, isInsulation: false, vaporResistance: 10 },
      { material: 'Mineral Wool λ0.034', thickness: 100, conductivity: 0.034, isInsulation: true, vaporResistance: 1 },
      { material: 'Brick', thickness: 102, conductivity: 0.77, isInsulation: false, vaporResistance: 10 },
    ],
  },
];
