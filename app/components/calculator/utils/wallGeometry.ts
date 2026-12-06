import type { WallComponent, StudWallConfig } from "@/lib/types/domain";

/** Membranes are 1 mm or less, draw them at 6 mm so they stay visible. */
export const MIN_DRAWN_THICKNESS = 0.006;

/** Thickness a component gets in the drawing: 0 when it is not shown, at least 6 mm otherwise. */
export function drawnThickness(component: WallComponent): number {
  if (!(component.thickness > 0) || !component.material) return 0;
  return Math.max(component.thickness / 1000, MIN_DRAWN_THICKNESS);
}

export interface DrawnLayer {
  component: WallComponent;
  /** Thickness actually drawn, in metres (after the minimum) */
  thickness: number;
  /** Distance from the inside face to the start of the layer, in metres */
  start: number;
  /** Centre of the layer, measured from the inside face, in metres */
  centre: number;
}

/** Layers in assembly order (inside to outside) with drawn thickness and offsets. */
export function layoutWall(components: WallComponent[]): { layers: DrawnLayer[]; total: number } {
  let cursor = 0;
  const layers = components
    .filter((component) => drawnThickness(component) > 0)
    .map((component) => {
      const thickness = drawnThickness(component);
      const start = cursor;
      cursor += thickness;
      return { component, thickness, start, centre: start + thickness / 2 };
    });
  return { layers, total: cursor };
}

/** Stud centres across a panel, from the spacing, keeping every stud fully inside. */
export function studPositions(config: StudWallConfig, panelWidth: number): number[] {
  const spacing = config.studSpacing / 1000;
  const studWidth = Math.min(config.studWidth / 1000, panelWidth);
  const maxOffset = panelWidth / 2 - studWidth / 2;
  if (!(spacing > 0) || maxOffset <= 0) return [0];
  const count = Math.floor(maxOffset / spacing + 1e-9);
  const positions: number[] = [];
  for (let i = -count; i <= count; i++) positions.push(i * spacing);
  return positions;
}

/** Gaps between the studs, as centre and width, so studs and insulation never overlap. */
export function insulationSegments(
  positions: number[],
  studWidth: number,
  panelWidth: number
): { centre: number; width: number }[] {
  const segments: { centre: number; width: number }[] = [];
  let cursor = -panelWidth / 2;
  for (const position of [...positions].sort((a, b) => a - b)) {
    const left = position - studWidth / 2;
    const right = position + studWidth / 2;
    if (left - cursor > 1e-6) segments.push({ centre: (cursor + left) / 2, width: left - cursor });
    cursor = Math.max(cursor, right);
  }
  if (panelWidth / 2 - cursor > 1e-6) {
    segments.push({ centre: (cursor + panelWidth / 2) / 2, width: panelWidth / 2 - cursor });
  }
  return segments;
}
