'use client'

import { useCallback } from 'react';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { restrictToVerticalAxis } from '@dnd-kit/modifiers';
import { CSS } from '@dnd-kit/utilities';
import { Copy, GripVertical, Plus, Trash2, Columns3 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectSeparator, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import type { WallComponent } from '@/lib/types/domain';
import { resolveMu } from '@/lib/calculations/hygrothermal';
import { MAX_LAYERS, useWallCalculator } from './context/WallCalculatorContext';
import { useMaterialLibrary, type LibraryMaterial } from './useMaterialLibrary';
import { NumberField } from './NumberField';
import { getComponentColor } from './utils/visualizationHelpers';

const GRID = 'md:grid-cols-[1.75rem_minmax(0,1fr)_6.5rem_6rem_6rem_4.5rem_6.5rem]';

export function LayerEditor() {
  const { components, reorderComponents, addComponent, studWallType, results, region } = useWallCalculator();
  const library = useMaterialLibrary(region);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = useCallback(
    ({ active, over }: DragEndEvent) => {
      if (!over || active.id === over.id) return;
      reorderComponents(
        components.findIndex((c) => c.id === active.id),
        components.findIndex((c) => c.id === over.id)
      );
    },
    [components, reorderComponents]
  );

  return (
    <div className="space-y-2">
      <div className={cn('hidden gap-2 px-2 text-xs font-medium text-muted-foreground md:grid', GRID)}>
        <span />
        <span>Material</span>
        <span>Thickness</span>
        <span title="Thermal conductivity">λ (W/mK)</span>
        <span title="Vapour diffusion resistance factor">μ (–)</span>
        <span className="text-right">R (m²K/W)</span>
        <span className="sr-only">Actions</span>
      </div>

      <SideLabel>Inside (room side)</SideLabel>

      {components.length === 0 ? (
        <div className="rounded-lg border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">
          No layers yet. Pick an example above or add a layer to start.
        </div>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} modifiers={[restrictToVerticalAxis]} onDragEnd={handleDragEnd}>
          <SortableContext items={components.map((c) => c.id)} strategy={verticalListSortingStrategy}>
            <ol className="space-y-2">
              {components.map((component, index) => (
                <LayerRow
                  key={component.id}
                  component={component}
                  index={index}
                  library={library}
                  layerR={results.layerResistances[index] ?? 0}
                  showStuds={studWallType !== 'none'}
                />
              ))}
            </ol>
          </SortableContext>
        </DndContext>
      )}

      <SideLabel>Outside</SideLabel>

      <Button variant="outline" className="w-full border-dashed" onClick={addComponent} disabled={components.length >= MAX_LAYERS}>
        <Plus className="size-4" />
        {components.length >= MAX_LAYERS ? `Maximum of ${MAX_LAYERS} layers` : 'Add layer'}
      </Button>
    </div>
  );
}

function SideLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 px-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
      <span className="h-px flex-1 bg-border" />
      {children}
      <span className="h-px flex-1 bg-border" />
    </div>
  );
}

interface LayerRowProps {
  component: WallComponent;
  index: number;
  library: LibraryMaterial[];
  layerR: number;
  showStuds: boolean;
}

function LayerRow({ component, index, library, layerR, showStuds }: LayerRowProps) {
  const { updateComponent, removeComponent, duplicateComponent, toggleStuds, results } = useWallCalculator();
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: component.id });

  const name = component.material || `Layer ${index + 1}`;
  const known = library.some((m) => m.name === component.material);
  const groups = [...new Set(library.map((m) => m.group))];
  const blank = !component.material || !(component.thickness > 0);
  const condensing = results.profile.planes.some((p) => p.rate > 0 && p.layer === index);

  return (
    <li
      id={`layer-row-${component.id}`}
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(
        'relative grid grid-cols-[1.75rem_minmax(0,1fr)_auto] items-center gap-2 rounded-lg border bg-card p-2 shadow-xs',
        GRID,
        isDragging && 'z-10 shadow-lg ring-2 ring-primary/40',
        condensing && 'border-destructive/60'
      )}
    >
      <button
        ref={setActivatorNodeRef}
        type="button"
        className="flex h-9 cursor-grab items-center justify-center rounded-md text-muted-foreground hover:bg-accent active:cursor-grabbing"
        aria-label={`Reorder ${name}`}
        {...attributes}
        {...listeners}
      >
        <GripVertical className="size-4" />
      </button>

      <div className="order-first col-span-3 min-w-0 md:order-none md:col-span-1">
        <Select
          value={component.material || undefined}
          onValueChange={(value) => {
            const m = library.find((x) => x.name === value);
            if (!m) return;
            updateComponent(component.id, {
              material: m.name,
              conductivity: m.conductivity,
              vaporResistance: m.vaporResistance,
              isInsulation: m.isInsulation,
              thickness: component.thickness > 0 ? component.thickness : (m.thickness ?? defaultThickness(m)),
            });
          }}
        >
          <SelectTrigger className="h-9 w-full min-w-0" aria-label={`Material for layer ${index + 1}`}>
            <SelectValue placeholder="Choose material" />
          </SelectTrigger>
          <SelectContent className="max-h-80">
            {!known && component.material && (
              <SelectItem value={component.material}>
                <span className="size-3 shrink-0 rounded-sm border" style={{ backgroundColor: getComponentColor(component.material) }} />
                {component.material}
              </SelectItem>
            )}
            {groups.map((group, gi) => {
              const items = library.filter((m) => m.group === group);
              if (!items.length) return null;
              return (
                <SelectGroup key={group}>
                  {gi > 0 && <SelectSeparator />}
                  <SelectLabel>{group}</SelectLabel>
                  {items.map((m) => (
                    <SelectItem key={m.name} value={m.name}>
                      <span className="size-3 shrink-0 rounded-sm border" style={{ backgroundColor: m.color }} />
                      {m.name}
                    </SelectItem>
                  ))}
                </SelectGroup>
              );
            })}
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center justify-end gap-0.5 md:order-last">
        {showStuds && component.isInsulation && (
          <Button
            variant={component.hasStuds ? 'secondary' : 'ghost'}
            size="icon-sm"
            onClick={() => toggleStuds(component.id)}
            aria-pressed={!!component.hasStuds}
            aria-label={component.hasStuds ? `Remove studs from ${name}` : `Put studs in ${name}`}
            title={component.hasStuds ? 'Studs run through this layer' : 'Studs run through this layer?'}
            className={cn(component.hasStuds && 'text-primary', 'pointer-coarse:size-10')}
          >
            <Columns3 className="size-4" />
          </Button>
        )}
        <Button variant="ghost" size="icon-sm" className="pointer-coarse:size-10" onClick={() => duplicateComponent(component.id)} aria-label={`Duplicate ${name}`} title="Duplicate">
          <Copy className="size-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => removeComponent(component.id)}
          aria-label={`Remove ${name}`}
          title="Remove"
          className="text-muted-foreground hover:text-destructive pointer-coarse:size-10"
        >
          <Trash2 className="size-4" />
        </Button>
      </div>

      <div className="col-span-3 -mb-1 grid grid-cols-3 gap-2 px-0.5 text-[11px] text-muted-foreground md:hidden" aria-hidden="true">
        <span>Thickness</span>
        <span>λ (W/mK)</span>
        <span>μ (vapour)</span>
      </div>

      <div className="col-span-3 grid grid-cols-3 gap-2 md:col-span-4 md:grid-cols-[6.5rem_6rem_6rem_4.5rem]">
        <NumberField
          label={`Thickness of ${name}`}
          value={component.thickness}
          unit="mm"
          min={0}
          max={2000}
          step={5}
          warn={!!component.material && !(component.thickness > 0)}
          onCommit={(thickness) => updateComponent(component.id, { thickness })}
        />
        <NumberField
          label={`Thermal conductivity of ${name}`}
          value={component.conductivity}
          min={0}
          max={500}
          step={0.001}
          title="Thermal conductivity λ, W/mK"
          onCommit={(conductivity) => updateComponent(component.id, { conductivity })}
        />
        <NumberField
          label={`Vapour resistance factor of ${name}`}
          value={resolveMu(component)}
          min={0}
          max={10000000}
          step={1}
          title="Vapour diffusion resistance factor μ"
          onCommit={(vaporResistance) => updateComponent(component.id, { vaporResistance })}
        />
        <div className="hidden h-9 items-center justify-end text-sm tabular-nums md:flex" title="Effective thermal resistance in this wall">
          {blank ? '–' : layerR.toFixed(2)}
        </div>
      </div>

      {blank && (
        <p className="col-span-3 px-0.5 text-xs text-warning md:order-last md:col-span-6 md:col-start-2">
          {!component.material
            ? 'Not counted yet. Choose a material for this layer.'
            : 'Not counted yet. Set a thickness above 0 mm.'}
        </p>
      )}
    </li>
  );
}

export function defaultThickness(m: { name: string; isInsulation: boolean }): number {
  if (/barrier|windbreak|membrane|wrap/i.test(m.name)) return 1;
  if (m.isInsulation) return 100;
  return 15;
}
