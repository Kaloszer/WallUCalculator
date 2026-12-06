'use client';

import { useId } from 'react';
import { Search, RotateCcw } from 'lucide-react';
import { materialTypes } from '@/lib/constants/defaultMaterials';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';

export type MaterialSortBy = 'name' | 'conductivity' | 'cost';
export type MaterialSortOrder = 'asc' | 'desc';

export interface MaterialCriteria {
  query: string;
  type: string;
  sortBy: MaterialSortBy;
  order: MaterialSortOrder;
}

export const DEFAULT_MATERIAL_CRITERIA: MaterialCriteria = {
  query: '',
  type: '',
  sortBy: 'name',
  order: 'asc',
};

interface MaterialSearchProps {
  criteria: MaterialCriteria;
  onChange: (criteria: MaterialCriteria) => void;
}

const selectClass =
  'border-input bg-background h-9 w-full rounded-md border px-3 py-1 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

export default function MaterialSearch({ criteria, onChange }: MaterialSearchProps) {
  const id = useId();
  const { query, type, sortBy, order } = criteria;

  const handleQuickSort = (newSortBy: MaterialSortBy) => {
    if (newSortBy === sortBy) {
      onChange({ ...criteria, order: order === 'asc' ? 'desc' : 'asc' });
    } else {
      onChange({ ...criteria, sortBy: newSortBy, order: 'asc' });
    }
  };

  return (
    <div className="bg-card p-6 rounded-lg shadow-xs border">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="md:col-span-2 space-y-1">
          <Label htmlFor={`${id}-query`}>Search materials</Label>
          <div className="relative">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id={`${id}-query`}
              type="text"
              value={query}
              onChange={(e) => onChange({ ...criteria, query: e.target.value })}
              placeholder="Search by name, description, or type..."
              className="pl-10"
            />
          </div>
        </div>

        <div className="space-y-1">
          <Label htmlFor={`${id}-type`}>Material type</Label>
          <select
            id={`${id}-type`}
            value={type}
            onChange={(e) => onChange({ ...criteria, type: e.target.value })}
            className={selectClass}
          >
            <option value="">All types</option>
            {materialTypes.map((t) => (
              <option key={t.value} value={t.value}>
                {t.icon} {t.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <Label htmlFor={`${id}-sort`}>Sort by</Label>
          <div className="flex gap-2">
            <select
              id={`${id}-sort`}
              value={`${sortBy}-${order}`}
              onChange={(e) => {
                const [newSortBy, newOrder] = e.target.value.split('-') as [
                  MaterialSortBy,
                  MaterialSortOrder,
                ];
                onChange({ ...criteria, sortBy: newSortBy, order: newOrder });
              }}
              className={`${selectClass} flex-1`}
            >
              <option value="name-asc">Name (A-Z)</option>
              <option value="name-desc">Name (Z-A)</option>
              <option value="conductivity-asc">Conductivity (low to high)</option>
              <option value="conductivity-desc">Conductivity (high to low)</option>
              <option value="cost-asc">Cost (low to high)</option>
              <option value="cost-desc">Cost (high to low)</option>
            </select>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => onChange(DEFAULT_MATERIAL_CRITERIA)}
              aria-label="Reset filters"
              title="Reset filters"
            >
              <RotateCcw className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <span className="font-medium">Quick sort:</span>
        {(['name', 'conductivity', 'cost'] as const).map((key) => (
          <Button
            key={key}
            type="button"
            variant="link"
            size="sm"
            onClick={() => handleQuickSort(key)}
            className={`h-auto p-0 capitalize ${sortBy === key ? 'font-semibold' : 'text-muted-foreground'}`}
          >
            {key}
          </Button>
        ))}
        <span className="text-muted-foreground">
          ({order === 'asc' ? 'ascending' : 'descending'})
        </span>
      </div>
    </div>
  );
}
