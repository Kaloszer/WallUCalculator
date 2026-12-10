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
            {(regional || range) && (
              <div className="col-span-2 min-w-0 break-words">
                <span className="text-muted-foreground block">Cost:</span>
                {regional && region ? (
                  <>
                    <span className="font-medium">
                      ~{formatMoney(regional.price, region)}/m² at {regional.thickness} mm
                    </span>
                    <span className="block text-[10px] text-muted-foreground">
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
