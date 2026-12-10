'use client';

import { Pencil, Trash2 } from 'lucide-react';
import { ExtendedMaterial, materialTypes } from '@/lib/constants/defaultMaterials';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { useWallCalculator } from '@/app/components/calculator/context/WallCalculatorContext';
import { formatMoney, layerCost } from '@/lib/calculations/cost';

interface MaterialCardProps {
  material: ExtendedMaterial;
  selected: boolean;
  onSelect: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

export default function MaterialCard({ material, selected, onSelect, onEdit, onDelete }: MaterialCardProps) {
  const { region } = useWallCalculator();
  const typeInfo = materialTypes.find(t => t.value === material.type);
  const TypeIcon = typeInfo?.icon;
  const regionalCost = region
    ? layerCost({ material: material.name, thickness: material.thickness ?? 0 }, region)
    : null;
  const range = material.costPerSqM;

  const getConductivityColor = (conductivity: number): string => {
    if (conductivity < 0.03) return 'bg-green-100 text-green-800 dark:bg-green-500/15 dark:text-green-300';
    if (conductivity < 0.05) return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-500/15 dark:text-yellow-300';
    if (conductivity < 0.1) return 'bg-orange-100 text-orange-800 dark:bg-orange-500/15 dark:text-orange-300';
    return 'bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300';
  };

  const getConductivityLabel = (conductivity: number): string => {
    if (conductivity < 0.03) return 'Excellent';
    if (conductivity < 0.05) return 'Good';
    if (conductivity < 0.1) return 'Fair';
    return 'Poor';
  };

  return (
    <div
      className={`border-2 rounded-lg p-4 transition-all ${
        selected ? 'border-primary bg-primary/5' : 'border-border hover:border-muted-foreground/40'
      }`}
    >
      <div className="flex items-start gap-3">
        <Checkbox
          checked={selected}
          onCheckedChange={onSelect}
          aria-label={`Select ${material.name}`}
          className="mt-1"
        />

        <div className="flex-1 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1">
              <div className="flex items-center gap-2">
                {TypeIcon && (
                  <span title={typeInfo?.label} aria-hidden="true">
                    <TypeIcon className="size-4 shrink-0 text-muted-foreground" />
                  </span>
                )}
                <h3 className="font-semibold">{material.name}</h3>
              </div>
              {material.description && (
                <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{material.description}</p>
              )}
            </div>
            <div
              className="w-8 h-8 rounded-full border-2 border-border"
              style={{ backgroundColor: material.color }}
              title={`Color: ${material.color}`}
            />
          </div>

          <div className="grid grid-cols-2 gap-2 text-sm">
            <div>
              <span className="text-muted-foreground block">Conductivity:</span>
              <span className="font-medium">{material.conductivity.toFixed(3)} W/mK</span>
              <span
                className={`inline-block ml-2 px-2 py-0.5 rounded text-xs ${getConductivityColor(
                  material.conductivity
                )}`}
              >
                {getConductivityLabel(material.conductivity)}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground block">Vapour resistance:</span>
              <span className="font-medium">
                {material.vaporResistance >= 1000
                  ? `${(material.vaporResistance / 1000).toFixed(1)}k`
                  : material.vaporResistance}
              </span>
            </div>
            {(regionalCost || range) && (
              <div className="min-w-0 break-words">
                <span className="text-muted-foreground block">Cost:</span>
                {regionalCost && region ? (
                  <span className="font-medium">
                    {regionalCost.estimate ? '~' : ''}
                    {formatMoney(regionalCost.price, region)}/m² at {material.thickness} mm
                    {regionalCost.standIn && (
                      <span className="ml-1 text-xs font-normal text-muted-foreground">(typical product)</span>
                    )}
                  </span>
                ) : range ? (
                  <span className="font-medium">
                    ${range.min}
                    {range.max && range.max !== range.min ? ` - $${range.max}` : ''}
                    /m² (USD)
                  </span>
                ) : null}
              </div>
            )}
            {material.thickness && (
              <div>
                <span className="text-muted-foreground block">Thickness:</span>
                <span className="font-medium">{material.thickness} mm</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            {material.isInsulation && (
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-500/15 dark:text-green-300">
                Insulation
              </span>
            )}
            {material.density && (
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-muted text-foreground">
                {material.density} kg/m³
              </span>
            )}
          </div>

          <div className="flex gap-2 pt-2 border-t border-border">
            <Button size="sm" className="flex-1" onClick={onEdit} aria-label={`Edit ${material.name}`}>
              <Pencil className="h-4 w-4" />
              Edit
            </Button>
            <Button
              size="sm"
              variant="destructive"
              onClick={onDelete}
              aria-label={`Delete ${material.name}`}
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
