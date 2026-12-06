'use client'

import type { WallComponent } from '@/lib/types/domain';
import { getComponentColor } from './utils/visualizationHelpers';

/**
 * Proportional strip of the wall, inside on the left. Very thin layers
 * (membranes) get a minimum width so they stay visible.
 */
export function WallCrossSection({ components }: { components: WallComponent[] }) {
  const layers = components.filter((c) => c.thickness > 0 && c.material);
  if (!layers.length) return null;
  const total = layers.reduce((s, c) => s + c.thickness, 0);

  return (
    <figure className="space-y-1.5">
      <div className="flex h-10 overflow-hidden rounded-md border" role="img" aria-label="Wall cross-section, inside on the left">
        {layers.map((c) => (
          <div
            key={c.id}
            className="h-full border-r border-black/10 last:border-r-0"
            style={{ flex: `${Math.max(c.thickness / total, 0.012)} 0 0`, backgroundColor: getComponentColor(c.material) }}
            title={`${c.material}: ${c.thickness} mm`}
          />
        ))}
      </div>
      <figcaption className="flex justify-between text-[11px] text-muted-foreground">
        <span>Inside</span>
        <span>Outside</span>
      </figcaption>
    </figure>
  );
}
