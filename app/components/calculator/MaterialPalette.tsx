'use client'

import { useState } from 'react';
import { ChevronDown, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { MAX_LAYERS, useWallCalculator } from './context/WallCalculatorContext';
import { useMaterialLibrary, type LibraryMaterial } from './useMaterialLibrary';
import { defaultThickness } from './LayerEditor';
import { formatMoney, layerCost, type Region } from '@/lib/calculations/cost';

/** 0..1, higher is better insulation (log scale from λ 2.5 down to 0.02 W/mK) */
function insulationScore(lambda: number) {
  if (!(lambda > 0)) return 0;
  return Math.min(1, Math.max(0, (Math.log(2.5) - Math.log(lambda)) / (Math.log(2.5) - Math.log(0.02))));
}

/** 0..1, how much the layer holds back vapour at its usual thickness (sd from 0.01 m to 100 m) */
function tightnessScore(m: LibraryMaterial) {
  const sd = m.vaporResistance * ((m.thickness ?? defaultThickness(m)) / 1000);
  return Math.min(1, Math.max(0, (Math.log10(Math.max(sd, 1e-4)) + 2) / 4));
}

/** Click-to-add tiles for every material, with quick stats so you can compare at a glance */
export function MaterialPalette() {
  const { components, setLayers, region } = useWallCalculator();
  const library = useMaterialLibrary(region);
  const [open, setOpen] = useState(components.length < 3);
  const [filter, setFilter] = useState<'all' | 'insulation' | 'other'>('all');
  const [source, setSource] = useState<string>('Common');
  const groups = [...new Set(library.map((m) => m.group))];
  const activeSource = groups.includes(source) ? source : 'Common';
  const full = components.length >= MAX_LAYERS;

  const items = library.filter((m) => m.group === activeSource).filter((m) => (filter === 'all' ? true : filter === 'insulation' ? m.isInsulation : !m.isInsulation));

  const add = (m: LibraryMaterial) => {
    if (full) return;
    setLayers([
      ...components,
      {
        material: m.name,
        thickness: m.thickness ?? defaultThickness(m),
        conductivity: m.conductivity,
        vaporResistance: m.vaporResistance,
        isInsulation: m.isInsulation,
        hasStuds: false,
      },
    ]);
  };

  return (
    <div className="rounded-xl border bg-muted/30">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left text-sm font-medium"
      >
        <span>Add a material</span>
        <ChevronDown className={cn('size-4 text-muted-foreground transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="space-y-3 border-t px-4 pb-4 pt-3">
          {groups.length > 1 && (
            <div className="flex flex-wrap gap-1 rounded-lg bg-muted p-1 text-xs">
              {groups.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setSource(g)}
                  className={cn(
                    'rounded-md px-3 py-1 transition-colors',
                    activeSource === g ? 'bg-background font-medium shadow-sm' : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {g === 'Common' ? 'Generic' : g}
                </button>
              ))}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2">
            {(['all', 'insulation', 'other'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={cn(
                  'rounded-full border px-3 py-1 text-xs capitalize transition-colors',
                  filter === f ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:bg-accent'
                )}
              >
                {f === 'other' ? 'Boards, membranes, masonry' : f}
              </button>
            ))}
            <span className="ml-auto text-xs text-muted-foreground">Click to add on the outside, then drag into place</span>
          </div>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
            {items.map((m) => (
              <li key={m.name}>
                <button
                  type="button"
                  disabled={full}
                  onClick={() => add(m)}
                  className="group relative flex w-full flex-col gap-2 overflow-hidden rounded-lg border bg-card p-2.5 text-left transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md active:translate-y-0 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50"
                  title={`λ ${m.conductivity} W/mK, μ ${m.vaporResistance}`}
                >
                  <span className="flex items-center gap-2">
                    <span className="size-6 shrink-0 rounded-md border shadow-inner" style={{ backgroundColor: m.color }} />
                    <span className="line-clamp-2 text-xs font-medium leading-tight">{m.name}</span>
                    <Plus className="ml-auto size-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                  </span>
                  <Stat label="Insulates" value={insulationScore(m.conductivity)} className="bg-orange-500" />
                  <Stat label="Vapour tight" value={tightnessScore(m)} className="bg-sky-500" />
                  {region && <TilePrice material={m} region={region} />}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, className }: { label: string; value: number; className: string }) {
  return (
    <span className="grid grid-cols-[4.75rem_1fr] items-center gap-2 text-[10px] text-muted-foreground">
      {label}
      <span className="h-1.5 overflow-hidden rounded-full bg-muted">
        <span className={cn('block h-full rounded-full', className)} style={{ width: `${Math.max(4, value * 100)}%` }} />
      </span>
    </span>
  );
}

function TilePrice({ material, region }: { material: LibraryMaterial; region: Region }) {
  const thickness = material.thickness ?? defaultThickness(material);
  const cost = layerCost({ material: material.name, thickness }, region);
  if (!cost) return <span className="text-[10px] text-muted-foreground">No price</span>;
  return (
    <span className="text-[10px] text-muted-foreground" title={cost.standIn ? `Priced as ${cost.standIn}` : undefined}>
      <span className="font-medium text-foreground">{cost.estimate ? '~' : ''}{formatMoney(cost.price, region)}</span>/m² at {thickness} mm
    </span>
  );
}
