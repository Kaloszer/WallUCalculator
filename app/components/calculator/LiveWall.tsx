'use client'

import { useMemo, useState } from 'react';
import { Droplets } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { WallComponent } from '@/lib/types/domain';
import type { HygrothermalProfile } from '@/lib/calculations/hygrothermal';
import { getComponentColor } from './utils/visualizationHelpers';

interface LiveWallProps {
  components: WallComponent[];
  profile: HygrothermalProfile;
  uValue: number;
  layerResistances: number[];
  insideTemp: number;
  outsideTemp: number;
}

interface Band {
  index: number;
  component: WallComponent;
  /** Position on screen, 0..1 */
  left: number;
  width: number;
  /** Position in the real wall, mm */
  startMm: number;
  endMm: number;
}

/** Thin layers (membranes) get a minimum share of the width so they can be seen and clicked */
const MIN_SHARE = 0.025;

function layout(components: WallComponent[]): Band[] {
  const visible = components.map((c, index) => ({ c, index })).filter(({ c }) => c.material && c.thickness > 0);
  const total = visible.reduce((s, { c }) => s + c.thickness, 0);
  if (!total) return [];
  const weights = visible.map(({ c }) => Math.max(c.thickness / total, MIN_SHARE));
  const sum = weights.reduce((a, b) => a + b, 0);
  let left = 0;
  let mm = 0;
  return visible.map(({ c, index }, i) => {
    const width = weights[i] / sum;
    const band = { index, component: c, left, width, startMm: mm, endMm: mm + c.thickness };
    left += width;
    mm += c.thickness;
    return band;
  });
}

/** Map a depth in the wall (mm) to a screen position (0..1) */
function toScreen(bands: Band[], xMm: number): number {
  for (const b of bands) {
    if (xMm <= b.endMm + 1e-9) {
      const t = b.endMm > b.startMm ? (xMm - b.startMm) / (b.endMm - b.startMm) : 0;
      return b.left + Math.max(0, Math.min(1, t)) * b.width;
    }
  }
  return 1;
}

/**
 * The wall drawn to scale with heat leaking through it. More particles and faster
 * flow mean a higher U-value; drops mark where condensation forms. Hover a layer
 * for its numbers, click it to jump to its row.
 */
export function LiveWall({ components, profile, uValue, layerResistances, insideTemp, outsideTemp }: LiveWallProps) {
  const bands = useMemo(() => layout(components), [components]);
  const [hovered, setHovered] = useState<number | null>(null);

  // Temperature line, in a 0..100 box (y: warm at the top)
  const tempPath = useMemo(() => {
    if (!bands.length || !profile.nodes.length) return '';
    const span = insideTemp - outsideTemp || 1;
    const y = (t: number) => 12 + (1 - (t - outsideTemp) / span) * 76;
    return profile.nodes
      .map((n, i) => `${i ? 'L' : 'M'}${(toScreen(bands, n.x) * 100).toFixed(2)},${y(n.temperature).toFixed(2)}`)
      .join(' ');
  }, [bands, profile, insideTemp, outsideTemp]);

  if (!bands.length) {
    return (
      <div className="flex h-44 items-center justify-center rounded-xl border border-dashed text-sm text-muted-foreground">
        Add a layer and the wall shows up here.
      </div>
    );
  }

  // Heat flow: 0.1 W/m²K is a trickle, 1+ is a flood
  const strength = Math.max(0, Math.min(1, (uValue - 0.08) / 0.9));
  const particleCount = Math.round(4 + strength * 26);
  const duration = 5.5 - strength * 3.5;
  const drops = profile.planes.filter((p) => p.rate > 0);
  const faces = profile.nodes.filter((n) => n.isInterface);
  const hoveredBand = bands.find((b) => b.index === hovered);

  const focusRow = (id: number) => {
    const row = document.getElementById(`layer-row-${id}`);
    if (!row) return;
    row.scrollIntoView({ behavior: 'smooth', block: 'center' });
    row.animate(
      [{ boxShadow: '0 0 0 3px hsl(var(--primary) / 0.6)' }, { boxShadow: '0 0 0 3px hsl(var(--primary) / 0)' }],
      { duration: 1200, easing: 'ease-out' }
    );
  };

  return (
    <figure className="space-y-2">
      <div className="relative h-44 select-none overflow-hidden rounded-xl border shadow-inner sm:h-52">
        {/* Layers */}
        <div className="absolute inset-0 flex">
          {bands.map((b) => (
            <button
              key={b.component.id}
              type="button"
              onClick={() => focusRow(b.component.id)}
              onMouseEnter={() => setHovered(b.index)}
              onMouseLeave={() => setHovered((h) => (h === b.index ? null : h))}
              onFocus={() => setHovered(b.index)}
              onBlur={() => setHovered(null)}
              aria-label={`${b.component.material}, ${b.component.thickness} mm. Show this layer in the list`}
              className={cn(
                'relative h-full border-r border-black/15 transition-[filter] duration-150 last:border-r-0 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-primary',
                hovered !== null && hovered !== b.index && 'brightness-75 saturate-50'
              )}
              style={{ flex: `${b.width} 0 0`, backgroundColor: getComponentColor(b.component.material) }}
            >
              {b.component.hasStuds &&
                [18, 66].map((top) => (
                  <span key={top} aria-hidden className="absolute inset-x-0 z-[1] h-[16%] border-y border-black/20 bg-[#c08a52]" style={{ top: `${top}%` }} />
                ))}
              {b.component.isInsulation && (
                <span
                  aria-hidden
                  className="absolute inset-0 opacity-25"
                  style={{
                    backgroundImage:
                      'repeating-linear-gradient(135deg, transparent 0 6px, rgb(255 255 255 / 0.5) 6px 7px)',
                  }}
                />
              )}
              {/* Invisible hit area so thin layers stay tappable on touch screens */}
              <span aria-hidden className="absolute inset-y-0 -left-2 -right-2 hidden pointer-coarse:block" />
            </button>
          ))}
        </div>

        {/* Warm and cold air at the faces */}
        <div aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-orange-500/35 to-transparent" />
        <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-sky-500/35 to-transparent" />

        {/* Heat leaking out */}
        <div aria-hidden className="pointer-events-none absolute inset-0 motion-reduce:hidden">
          {Array.from({ length: particleCount }, (_, i) => (
            <span
              key={`${particleCount}-${i}`}
              className="heat-particle absolute left-0 block w-full"
              style={{
                top: `${8 + ((i * 37) % 84)}%`,
                animationDuration: `${duration * (0.8 + ((i * 13) % 7) / 15)}s`,
                animationDelay: `${-((i * duration) / particleCount) * 1.7}s`,
              }}
            >
              <span className="block size-2 rounded-full" />
            </span>
          ))}
        </div>

        {/* Temperature through the wall */}
        <svg aria-hidden className="pointer-events-none absolute inset-0 size-full" viewBox="0 0 100 100" preserveAspectRatio="none">
          <path d={tempPath} fill="none" stroke="white" strokeOpacity={0.9} strokeWidth={3.5} vectorEffect="non-scaling-stroke" />
          <path d={tempPath} fill="none" stroke="#e11d48" strokeWidth={2} vectorEffect="non-scaling-stroke" />
        </svg>

        {/* Condensation */}
        {drops.map((p, i) => (
          <span
            key={`${p.nodeIndex}-${i}`}
            className="pointer-events-none absolute bottom-3 -translate-x-1/2"
            style={{ left: `${toScreen(bands, p.x) * 100}%` }}
          >
            <span className="drop-bob flex size-7 items-center justify-center rounded-full bg-sky-600 text-white shadow-lg ring-2 ring-white">
              <Droplets className="size-4" />
            </span>
          </span>
        ))}

        {/* Readout for the hovered layer */}
        {hoveredBand && (
          <LayerReadout
            band={hoveredBand}
            r={layerResistances[hoveredBand.index] ?? 0}
            tIn={faces[hoveredBand.index]?.temperature}
            tOut={faces[hoveredBand.index + 1]?.temperature}
            wet={drops.some((p) => p.layer === hoveredBand.index)}
          />
        )}
      </div>
      <figcaption className="flex items-center justify-between text-xs text-muted-foreground">
        <span className="font-medium text-orange-600 dark:text-orange-400">Inside {insideTemp}°C</span>
        <span className="hidden sm:inline">Hover a layer for details, click to edit it</span>
        <span className="font-medium text-sky-600 dark:text-sky-400">Outside {outsideTemp}°C</span>
      </figcaption>
    </figure>
  );
}

function LayerReadout({ band, r, tIn, tOut, wet }: { band: Band; r: number; tIn?: number; tOut?: number; wet: boolean }) {
  const center = band.left + band.width / 2;
  const alignRight = center > 0.6;
  return (
    <div
      className="pointer-events-none absolute top-2 z-20 w-52 rounded-lg border bg-popover/95 p-2.5 text-xs text-popover-foreground shadow-lg backdrop-blur"
      style={alignRight ? { right: `${(1 - center) * 100}%` } : { left: `${Math.max(0, center * 100 - 10)}%` }}
    >
      <p className="truncate font-medium">{band.component.material}</p>
      <dl className="mt-1 grid grid-cols-2 gap-x-3 gap-y-0.5 tabular-nums">
        <dt className="text-muted-foreground">Thickness</dt>
        <dd>{band.component.thickness} mm</dd>
        <dt className="text-muted-foreground">R</dt>
        <dd>{r.toFixed(2)} m²K/W</dd>
        {tIn !== undefined && tOut !== undefined && (
          <>
            <dt className="text-muted-foreground">Temperature</dt>
            <dd>
              {tIn.toFixed(1)} → {tOut.toFixed(1)}°C
            </dd>
          </>
        )}
      </dl>
      {wet && <p className="mt-1.5 font-medium text-sky-600 dark:text-sky-400">Moisture condenses here</p>}
    </div>
  );
}
