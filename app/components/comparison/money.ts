import { formatMoney, type Region } from '@/lib/calculations/cost';
import { REGIONS } from '@/lib/data/regionalMaterials';

/** Saved costs without a region stay in USD, so label them plainly instead of with a bare $ */
export function formatCost(value: number, region: Region | null): string {
  return region ? formatMoney(value, region) : `${value.toFixed(2)} USD`;
}

export function currencyLabel(region: Region | null): string {
  return region ? REGIONS[region].currency : 'USD';
}
