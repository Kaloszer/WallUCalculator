'use client';

import { useId } from 'react';
import { Search, RotateCcw } from 'lucide-react';
import { materialTypes } from '@/lib/constants/defaultMaterials';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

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

export default function MaterialSearch({ criteria, onChange }: MaterialSearchProps) {
  const id = useId();
  const { query, type, sortBy, order } = criteria;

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
          <Select
            value={type || 'all'}
            onValueChange={(value) => onChange({ ...criteria, type: value === 'all' ? '' : value })}
          >
            <SelectTrigger id={`${id}-type`} className="h-9 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All types</SelectItem>
              {materialTypes.map((t) => {
                const Icon = t.icon;
                return (
                  <SelectItem key={t.value} value={t.value}>
                    <Icon className="size-4 text-muted-foreground" />
                    {t.label}
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <Label htmlFor={`${id}-sort`}>Sort by</Label>
          <div className="flex gap-2">
            <Select
              value={`${sortBy}-${order}`}
              onValueChange={(value) => {
                const [newSortBy, newOrder] = value.split('-') as [
                  MaterialSortBy,
                  MaterialSortOrder,
                ];
                onChange({ ...criteria, sortBy: newSortBy, order: newOrder });
              }}
            >
              <SelectTrigger id={`${id}-sort`} className="h-9 flex-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="name-asc">Name (A-Z)</SelectItem>
                <SelectItem value="name-desc">Name (Z-A)</SelectItem>
                <SelectItem value="conductivity-asc">Conductivity (low to high)</SelectItem>
                <SelectItem value="conductivity-desc">Conductivity (high to low)</SelectItem>
                <SelectItem value="cost-asc">Cost (low to high)</SelectItem>
                <SelectItem value="cost-desc">Cost (high to low)</SelectItem>
              </SelectContent>
            </Select>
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
    </div>
  );
}
