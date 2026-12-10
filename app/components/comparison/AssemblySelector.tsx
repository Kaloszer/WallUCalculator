"use client";

import { useEffect, useMemo, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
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
import { Building2, Check, Search, Star, Trash2 } from 'lucide-react';
import {
  ASSEMBLIES_CHANGED_EVENT,
  deleteAssembly,
  getAllAssemblies,
  updateAssembly,
} from '@/lib/storage/assemblyStorage';
import type { SavedWallAssembly } from '@/lib/types/domain';

interface AssemblySelectorProps {
  selectedIds: string[];
  onAssemblySelect: (assemblyId: string) => void;
  /** Notified after a saved assembly is deleted, so the selection can be pruned */
  onAssemblyDeleted?: (assemblyId: string) => void;
}

export function AssemblySelector({ selectedIds, onAssemblySelect, onAssemblyDeleted }: AssemblySelectorProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterFavorite, setFilterFavorite] = useState(false);
  const [allAssemblies, setAllAssemblies] = useState(() => getAllAssemblies());
  const [pendingDelete, setPendingDelete] = useState<SavedWallAssembly | null>(null);

  // Storage writes fire this event, so saves, favourites and deletes refresh the list
  useEffect(() => {
    const refresh = () => setAllAssemblies(getAllAssemblies());
    window.addEventListener(ASSEMBLIES_CHANGED_EVENT, refresh);
    return () => window.removeEventListener(ASSEMBLIES_CHANGED_EVENT, refresh);
  }, []);

  const assemblies = useMemo(() => {
    let filtered = allAssemblies;

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(assembly =>
        assembly.name.toLowerCase().includes(term) ||
        (assembly.description && assembly.description.toLowerCase().includes(term))
      );
    }

    if (filterFavorite) {
      filtered = filtered.filter(assembly => assembly.isFavorite);
    }

    return filtered;
  }, [allAssemblies, searchTerm, filterFavorite]);

  const nothingSaved = allAssemblies.length === 0;

  const confirmDelete = () => {
    if (!pendingDelete) return;
    deleteAssembly(pendingDelete.id);
    onAssemblyDeleted?.(pendingDelete.id);
    setPendingDelete(null);
  };

  const canSelect = selectedIds.length < 4;
  const isSelected = (id: string) => selectedIds.includes(id);

  return (
    <div className="space-y-4">
      {/* Search and Filter, hidden when there is nothing to search */}
      {!nothingSaved && (
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search assemblies..."
              aria-label="Search assemblies"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Button
            variant={filterFavorite ? 'default' : 'outline'}
            aria-pressed={filterFavorite}
            onClick={() => setFilterFavorite(!filterFavorite)}
            className="w-full sm:w-auto"
          >
            Favorites only
          </Button>
        </div>
      )}

      {/* Available count */}
      <div className="text-sm text-muted-foreground">
        {assemblies.length} {assemblies.length === 1 ? 'assembly' : 'assemblies'} available
      </div>

      {/* Assembly List */}
      <div className="grid gap-3">
        {assemblies.length === 0 ? (
          <Card className="p-6">
            <div className="flex flex-col items-center justify-center text-center space-y-3">
              <Building2 className="h-12 w-12 text-muted-foreground" />
              <div>
                <h3 className="font-semibold">No assemblies found</h3>
                <p className="text-sm text-muted-foreground">
                  {nothingSaved
                    ? 'Save the wall you are working on and it will show up here.'
                    : 'Try a different search term.'}
                </p>
              </div>
            </div>
          </Card>
        ) : (
          assemblies.map((assembly) => {
            const thickness = Math.round(assembly.components.reduce((sum, c) => sum + c.thickness, 0));
            const savedAt = new Date(assembly.createdAt).toLocaleDateString(undefined, { dateStyle: 'medium' });
            return (
              <Card
                key={assembly.id}
                className={`p-4 transition-all cursor-pointer hover:shadow-md ${
                  isSelected(assembly.id)
                    ? 'border-primary bg-primary/5'
                    : 'border-border'
                } ${!canSelect && !isSelected(assembly.id) ? 'opacity-50' : ''}`}
                onClick={() => (canSelect || isSelected(assembly.id) ? onAssemblySelect(assembly.id) : undefined)}
              >
                <div className="flex items-start gap-3">
                  {/* Checkbox */}
                  <Checkbox
                    checked={isSelected(assembly.id)}
                    disabled={!canSelect && !isSelected(assembly.id)}
                    className="mt-1"
                    aria-label={`Select ${assembly.name}`}
                    onClick={(e) => e.stopPropagation()}
                    onCheckedChange={() =>
                      canSelect || isSelected(assembly.id) ? onAssemblySelect(assembly.id) : undefined
                    }
                  />

                  {/* Assembly Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 flex-1 items-center gap-2">
                        <h4 className="truncate font-semibold">{assembly.name}</h4>
                        {isSelected(assembly.id) && <Check className="h-4 w-4 shrink-0 text-primary" />}
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="pointer-coarse:size-10"
                          aria-label={assembly.isFavorite ? `Remove ${assembly.name} from favourites` : `Add ${assembly.name} to favourites`}
                          aria-pressed={assembly.isFavorite}
                          onClick={(e) => {
                            e.stopPropagation();
                            updateAssembly(assembly.id, { isFavorite: !assembly.isFavorite });
                          }}
                        >
                          <Star className={assembly.isFavorite ? 'fill-current text-amber-500' : ''} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="pointer-coarse:size-10 text-muted-foreground hover:text-destructive"
                          aria-label={`Delete ${assembly.name}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setPendingDelete(assembly);
                          }}
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    </div>

                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-muted-foreground">
                      <span className="tabular-nums">
                        U-value <span className="font-medium text-foreground">{assembly.performance.uValue.toFixed(3)} W/m²K</span>
                      </span>
                      <span className="tabular-nums">
                        Thickness <span className="font-medium text-foreground">{thickness} mm</span>
                      </span>
                      <span>Saved {savedAt}</span>
                    </div>

                    {/* Assembly Details */}
                    <div className="flex flex-wrap gap-2 mt-3">
                      <Badge variant="secondary" className="text-xs">
                        {assembly.components.length} layer{assembly.components.length !== 1 ? 's' : ''}
                      </Badge>
                      <Badge variant="secondary" className="text-xs">
                        {assembly.studWallConfig?.type ?? 'No studs'}
                      </Badge>
                      {assembly.tags && assembly.tags.length > 0 && (
                        <>
                          {assembly.tags.slice(0, 2).map(tag => (
                            <Badge key={tag} variant="outline" className="text-xs">
                              {tag}
                            </Badge>
                          ))}
                          {assembly.tags.length > 2 && (
                            <Badge variant="outline" className="text-xs">
                              +{assembly.tags.length - 2}
                            </Badge>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            );
          })
        )}
      </div>

      {allAssemblies.length === 1 && (
        <p className="text-sm text-muted-foreground">Save one more wall to compare</p>
      )}

      <AlertDialog open={pendingDelete !== null} onOpenChange={(open) => { if (!open) setPendingDelete(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete assembly?</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingDelete?.name} will be removed from your saved assemblies. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={confirmDelete}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
