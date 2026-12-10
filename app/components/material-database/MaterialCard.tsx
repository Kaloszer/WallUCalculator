'use client';

import { Pencil, Trash2 } from 'lucide-react';
import { ExtendedMaterial, materialTypes } from '@/lib/constants/defaultMaterials';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { useWallCalculator } from '@/app/components/calculator/context/WallCalculatorContext';
import { formatMoney } from '@/lib/calculations/cost';
import { MATERIALS, priceFor, type Material as RegionalMaterial, type Region } from '@/lib/data/regionalMaterials';

interface MaterialCardProps {
  material: ExtendedMaterial;
  selected: boolean;
  onSelect: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

/**
 * Default material name to regional products that stand in for it, best first.
 * Ids come from MATERIALS in lib/data/regionalMaterials.ts (and the STAND_INS
 * pairs in lib/calculations/cost.ts). Air spaces and unmatched materials keep
 * the USD range.
 */
const REGIONAL_PRODUCTS: Record<string, string[]> = {
  'Wood Stud (2x4)': ['softwood-stud'],
  'Wood Stud (2x6)': ['softwood-stud'],
  'Mineral Wool Batt': ['mineral-wool-batt-us-r15', 'mineral-wool-roll-037', 'mineral-wool-board-036'],
  'Fiberglass Batt': ['glass-wool-batt-r13-us', 'glass-wool-roll-038'],
  'Cellulose (Blow-in)': ['cellulose-blown'],
  'Spray Foam (Closed Cell)': ['spray-foam-closed'],
  'Spray Foam (Open Cell)': ['spray-foam-open'],
  'Gypsum Board (12mm)': ['gypsum-board'],
  'Gypsum Board (16mm)': ['gypsum-board'],
  'OSB Sheathing': ['osb-3'],
  'Plywood Sheathing': ['plywood'],
  'Rigid Foam (XPS)': ['xps-034', 'xps-us-r5'],
  'Rigid Foam (EPS)': ['eps-040', 'eps-board-us'],
  'Rigid Foam (Polyiso)': ['pir-board-pl', 'pir-board-us'],
  'House Wrap': ['breather-membrane'],
  'Vapor Barrier (6mil)': ['pe-vapour-barrier'],
  'Vinyl Siding': ['vinyl-siding'],
  'Fiber Cement Siding': ['fibre-cement-siding'],
  'Brick Veneer': ['brick-veneer'],
  'Stucco': ['cement-render'],
  'Wood Siding': ['wood-cladding'],
  'Concrete Block': ['concrete-block-cmu'],
};

interface RegionalPrice {
  product: RegionalMaterial;
  thickness: number;
  price: number;
}

/** First candidate product with a price for the region, at the card thickness or its first typical size. */
function findRegionalPrice(name: string, region: Region, thicknessMm?: number): RegionalPrice | null {
  for (const id of REGIONAL_PRODUCTS[name] ?? []) {
    const product = MATERIALS.find((m) => m.id === id);
    if (!product) continue;
    const thickness = thicknessMm && thicknessMm > 0 ? thicknessMm : product.typicalThicknessesMm[0];
    if (!(thickness > 0)) continue;
    const priced = priceFor(product, region, thickness);
    if (priced) return { product, thickness, price: priced.price };
  }
  return null;
}

export default function MaterialCard({ material, selected, onSelect, onEdit, onDelete }: MaterialCardProps) {
  const { region } = useWallCalculator();
  const typeInfo = materialTypes.find(t => t.value === material.type);
  const TypeIcon = typeInfo?.icon;
  const regional = region ? findRegionalPrice(material.name, region, material.thickness) : null;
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
      className={`border-2 rounded-lg p-3 md:p-4 transition-all ${
        selected ? 'border-primary bg-primary/5' : 'border-border hover:border-muted-foreground/40'
      }`}
    >
      <div className="flex items-start gap-2 md:gap-3">
        <Checkbox
          checked={selected}
          onCheckedChange={onSelect}
          aria-label={`Select ${material.name}`}
          className="mt-0.5 md:mt-1"
        />

        <div className="grid min-w-0 flex-1 grid-cols-[1fr_auto] items-center gap-x-2 gap-y-2 md:block md:space-y-3">
          <div className="col-span-2 flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                {TypeIcon && (
                  <span title={typeInfo?.label} aria-hidden="true">
                    <TypeIcon className="size-4 shrink-0 text-muted-foreground" />
                  </span>
                )}
                <h3 className="text-sm font-semibold md:text-base">{material.name}</h3>
              </div>
              {material.description && (
                <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground md:mt-1 md:text-sm">{material.description}</p>
              )}
            </div>
            <div
              className="size-6 shrink-0 rounded-full border-2 border-border md:size-8"
              style={{ backgroundColor: material.color }}
              title={`Color: ${material.color}`}
            />
          </div>

          <div className="col-span-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-xs md:grid-cols-2 md:gap-2 md:text-sm">
            <div className="max-md:whitespace-nowrap">
              <span className="text-muted-foreground block text-[11px] md:text-sm">Conductivity:</span>
              <span className="font-medium">{material.conductivity.toFixed(3)} W/mK</span>
              <span
                className={`inline-block ml-1.5 px-1.5 rounded text-[11px] md:ml-2 md:px-2 md:py-0.5 md:text-xs ${getConductivityColor(
                  material.conductivity
                )}`}
              >
                {getConductivityLabel(material.conductivity)}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground block text-[11px] md:text-sm">Vapour resistance:</span>
              <span className="font-medium">
                {material.vaporResistance >= 1000
                  ? `${(material.vaporResistance / 1000).toFixed(1)}k`
                  : material.vaporResistance}
              </span>
            </div>
            {(regional || range) && (
              <div className="col-span-2 min-w-0 break-words">
                <span className="text-muted-foreground mr-1 md:mr-0 md:block">Cost:</span>
                {regional && region ? (
                  <>
                    <span className="font-medium">
                      ~{formatMoney(regional.price, region)}/m² at {regional.thickness} mm
                    </span>
                    <span className="block text-[10px] text-muted-foreground max-md:leading-tight">
                      Typical product: {regional.product.name}
                    </span>
                  </>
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
              <div className="col-span-2 md:col-span-1">
                <span className="text-muted-foreground mr-1 md:mr-0 md:block">Thickness:</span>
                <span className="font-medium">{material.thickness} mm</span>
              </div>
            )}
          </div>

          <div className="flex min-w-0 flex-wrap items-center gap-1 md:gap-2">
            {material.isInsulation && (
              <span className="inline-flex items-center px-1.5 py-0.5 md:px-2 md:py-1 rounded-full text-[11px] md:text-xs font-medium bg-green-100 text-green-800 dark:bg-green-500/15 dark:text-green-300">
                Insulation
              </span>
            )}
            {material.density && (
              <span className="inline-flex items-center px-1.5 py-0.5 md:px-2 md:py-1 rounded-full text-[11px] md:text-xs font-medium bg-muted text-foreground">
                {material.density} kg/m³
              </span>
            )}
          </div>

          <div className="flex gap-1.5 md:gap-2 md:pt-2 md:border-t md:border-border">
            <Button
              size="sm"
              className="h-7 text-xs md:h-8 md:flex-1 md:text-sm max-md:pointer-coarse:h-10"
              onClick={onEdit}
              aria-label={`Edit ${material.name}`}
            >
              <Pencil className="h-4 w-4 max-md:hidden" />
              Edit
            </Button>
            <Button
              size="sm"
              variant="destructive"
              className="h-7 text-xs md:h-8 md:text-sm max-md:pointer-coarse:h-10"
              onClick={onDelete}
              aria-label={`Delete ${material.name}`}
            >
              <Trash2 className="h-4 w-4 max-md:hidden" />
              Delete
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
