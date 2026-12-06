'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import Fuse from 'fuse.js';
import { Download, Plus, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ExtendedMaterial } from '@/lib/constants/defaultMaterials';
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
import {
  loadMaterials as loadMaterialsFromStore,
  saveMaterial,
  deleteMaterialById,
  importMaterials as importMaterialsToStore,
  exportMaterials,
} from '@/lib/storage/materialsClient';
import MaterialSearch, { DEFAULT_MATERIAL_CRITERIA, type MaterialCriteria } from './MaterialSearch';
import MaterialList from './MaterialList';
import MaterialForm from './MaterialForm';

type MaterialFormData = Partial<ExtendedMaterial>;

export default function MaterialDatabase() {
  const [materials, setMaterials] = useState<ExtendedMaterial[]>(() => loadMaterialsFromStore());
  const [criteria, setCriteria] = useState<MaterialCriteria>(DEFAULT_MATERIAL_CRITERIA);
  const [selectedMaterial, setSelectedMaterial] = useState<ExtendedMaterial | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{ id: string; name: string } | null>(null);
  const importInputRef = useRef<HTMLInputElement>(null);
  const notificationTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (notificationTimer.current) clearTimeout(notificationTimer.current);
    };
  }, []);

  // Search, type filter and sort are derived so they survive refreshes
  const filteredMaterials = useMemo(() => {
    let results = materials;

    if (criteria.query.trim()) {
      const fuse = new Fuse(materials, {
        keys: ['name', 'description', 'type'],
        threshold: 0.3,
      });
      results = fuse.search(criteria.query).map((r) => r.item);
    }

    if (criteria.type) {
      results = results.filter((m) => m.type === criteria.type);
    }

    const sorted = [...results].sort((a, b) => {
      let comparison = 0;
      switch (criteria.sortBy) {
        case 'name':
          comparison = a.name.localeCompare(b.name);
          break;
        case 'conductivity':
          comparison = a.conductivity - b.conductivity;
          break;
        case 'cost':
          comparison = (a.costPerSqM?.min || 0) - (b.costPerSqM?.min || 0);
          break;
      }
      return criteria.order === 'asc' ? comparison : -comparison;
    });
    return sorted;
  }, [materials, criteria]);

  const refreshMaterials = () => {
    setMaterials(loadMaterialsFromStore());
  };

  const handleAdd = () => {
    setSelectedMaterial(null);
    setIsFormOpen(true);
  };

  const handleEdit = (material: ExtendedMaterial) => {
    setSelectedMaterial(material);
    setIsFormOpen(true);
  };

  const removeMaterial = (id: string) => {
    try {
      if (!deleteMaterialById(id)) throw new Error('Material not found');

      showNotification('success', 'Material deleted successfully');
      refreshMaterials();
    } catch (err) {
      showNotification('error', err instanceof Error ? err.message : 'Failed to delete material');
    }
  };

  const handleDelete = (id: string, skipConfirm = false) => {
    if (skipConfirm) {
      removeMaterial(id);
      return;
    }
    const name = materials.find((m) => m.id === id)?.name ?? 'This material';
    setPendingDelete({ id, name });
  };

  const handleSave = async (material: MaterialFormData) => {
    try {
      saveMaterial(material, !!selectedMaterial);

      showNotification('success', selectedMaterial ? 'Material updated successfully' : 'Material added successfully');
      setIsFormOpen(false);
      refreshMaterials();
    } catch (err) {
      showNotification('error', err instanceof Error ? err.message : 'Failed to save material');
      throw err;
    }
  };

  const handleImport = async (file: File, mergeStrategy: 'merge' | 'replace') => {
    try {
      const text = await file.text();
      const data = JSON.parse(text);

      importMaterialsToStore(data.materials || data, mergeStrategy);

      showNotification('success', `Materials imported successfully`);
      refreshMaterials();
    } catch (err) {
      showNotification('error', err instanceof Error ? err.message : 'Failed to import materials');
      throw err;
    }
  };

  const handleExport = async (selectedIds?: string[]) => {
    try {
      const data = exportMaterials(selectedIds);
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const urlObj = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = urlObj;
      a.download = `materials-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(urlObj);

      showNotification('success', 'Materials exported successfully');
    } catch (err) {
      showNotification('error', err instanceof Error ? err.message : 'Failed to export materials');
    }
  };

  const showNotification = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    if (notificationTimer.current) clearTimeout(notificationTimer.current);
    notificationTimer.current = setTimeout(() => setNotification(null), 3000);
  };

  return (
    <div className="space-y-6">
      {notification && (
        <div
          role="status"
          className={`p-4 rounded-lg border ${
            notification.type === 'success'
              ? 'bg-muted border-border text-foreground'
              : 'bg-destructive/10 border-destructive/30 text-destructive'
          }`}
        >
          {notification.message}
        </div>
      )}

      <div className="flex flex-wrap justify-between items-center gap-2">
        <p className="text-muted-foreground">Manage building materials for wall calculations</p>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => importInputRef.current?.click()}>
            <Upload className="h-4 w-4" />
            Import
          </Button>
          <input
            ref={importInputRef}
            type="file"
            accept=".json"
            className="hidden"
            aria-label="Import materials from JSON file"
            onChange={(e) => {
              const input = e.target;
              const file = input.files?.[0];
              if (file) {
                handleImport(file, 'merge').catch(() => {});
              }
              // Reset so the same file can be imported again
              input.value = '';
            }}
          />
          <Button variant="secondary" onClick={() => handleExport()}>
            <Download className="h-4 w-4" />
            Export
          </Button>
          <Button onClick={handleAdd}>
            <Plus className="h-4 w-4" />
            Add Material
          </Button>
        </div>
      </div>

      <MaterialSearch criteria={criteria} onChange={setCriteria} />

      <MaterialList
        materials={filteredMaterials}
        onEdit={handleEdit}
        onDelete={handleDelete}
        onExport={(ids) => handleExport(ids)}
      />

      {isFormOpen && (
        <MaterialForm
          key={selectedMaterial?.id ?? 'new'}
          material={selectedMaterial}
          onSave={handleSave}
          onCancel={() => setIsFormOpen(false)}
        />
      )}

      <AlertDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete material?</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingDelete?.name} will be removed from the material database. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (pendingDelete) removeMaterial(pendingDelete.id);
                setPendingDelete(null);
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
