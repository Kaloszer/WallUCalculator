'use client';

import { useState } from 'react';
import { PackageOpen } from 'lucide-react';
import { ExtendedMaterial, materialTypes } from '@/lib/constants/defaultMaterials';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import MaterialCard from './MaterialCard';

interface MaterialListProps {
  materials: ExtendedMaterial[];
  onEdit: (material: ExtendedMaterial) => void;
  /** skipConfirm is set for bulk deletes that were already confirmed once */
  onDelete: (id: string, skipConfirm?: boolean) => void;
  onExport: (ids: string[]) => void;
}

export default function MaterialList({ materials, onEdit, onDelete, onExport }: MaterialListProps) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleSelectAll = () => {
    if (selectedIds.size === materials.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(materials.map(m => m.id)));
    }
  };

  const handleSelectMaterial = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const handleExportSelected = () => {
    if (selectedIds.size > 0) {
      onExport(Array.from(selectedIds));
    }
  };

  const handleDeleteSelected = () => {
    if (selectedIds.size === 0) return;
    setConfirmDelete(true);
  };

  const deleteSelected = () => {
    for (const id of selectedIds) {
      onDelete(id, true);
    }
    setSelectedIds(new Set());
    setConfirmDelete(false);
  };

  if (materials.length === 0) {
    return (
      <div className="bg-card p-12 rounded-lg shadow-xs border border-border text-center">
        <PackageOpen className="mx-auto h-16 w-16 text-muted-foreground mb-4" aria-hidden="true" />
        <h3 className="text-lg font-medium mb-2">No materials found</h3>
        <p className="text-muted-foreground">
          Try adjusting your search or filters, or add a new material.
        </p>
      </div>
    );
  }

  const groupedMaterials = materials.reduce((acc, material) => {
    if (!acc[material.type]) {
      acc[material.type] = [];
    }
    acc[material.type].push(material);
    return acc;
  }, {} as Record<string, ExtendedMaterial[]>);

  const selectedNames = materials.filter((m) => selectedIds.has(m.id)).map((m) => m.name);

  return (
    <div className="space-y-4">
      {selectedIds.size > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 bg-muted border p-4 rounded-lg">
          <span className="text-foreground">
            {selectedIds.size} material{selectedIds.size > 1 ? 's' : ''} selected
          </span>
          <div className="flex flex-wrap gap-2">
            <Button onClick={handleExportSelected}>Export selected</Button>
            <Button variant="destructive" onClick={handleDeleteSelected}>
              Delete selected
            </Button>
            <Button variant="ghost" onClick={() => setSelectedIds(new Set())}>
              Clear selection
            </Button>
          </div>
        </div>
      )}

      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Checkbox
          id="material-select-all"
          checked={selectedIds.size === materials.length && materials.length > 0}
          onCheckedChange={handleSelectAll}
        />
        <label htmlFor="material-select-all">Select all ({materials.length} materials)</label>
      </div>

      {Object.entries(groupedMaterials).map(([type, typeMaterials]) => {
        const typeInfo = materialTypes.find(t => t.value === type);
        const TypeIcon = typeInfo?.icon;
        return (
          <div key={type} className="bg-card rounded-lg shadow-xs border border-border overflow-hidden">
            <div className="px-4 py-2 md:px-6 md:py-3 bg-muted border-b border-border flex items-center gap-2">
              {TypeIcon && <TypeIcon className="size-5 text-muted-foreground" aria-hidden="true" />}
              <h3 className="text-lg font-semibold">{typeInfo?.label || type}</h3>
              <span className="text-sm text-muted-foreground">({typeMaterials.length})</span>
            </div>
            <div className="p-2 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 md:p-4 md:gap-4">
              {typeMaterials.map((material) => (
                <MaterialCard
                  key={material.id}
                  material={material}
                  selected={selectedIds.has(material.id)}
                  onSelect={() => handleSelectMaterial(material.id)}
                  onEdit={() => onEdit(material)}
                  onDelete={() => onDelete(material.id)}
                />
              ))}
            </div>
          </div>
        );
      })}

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {selectedIds.size === 1 ? 'Delete material?' : `Delete ${selectedIds.size} materials?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {selectedNames.length > 0 ? selectedNames.join(', ') : 'The selected materials'} will be
              removed from the material database. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={deleteSelected}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
