'use client';

import { useId, useState } from 'react';
import { ExtendedMaterial, materialTypes } from '@/lib/constants/defaultMaterials';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface MaterialFormProps {
  material?: Partial<ExtendedMaterial> | null;
  onSave: (material: Partial<ExtendedMaterial>) => Promise<void>;
  onCancel: () => void;
}

export default function MaterialForm({ material, onSave, onCancel }: MaterialFormProps) {
  const uid = useId();
  // The parent keys this component by material, so initial state comes straight from props
  const [formData, setFormData] = useState<Partial<ExtendedMaterial>>(() => material ?? {
    name: '',
    type: 'insulation',
    description: '',
    conductivity: 0.04,
    color: '#40E0D0',
    cost: 0.3,
    isInsulation: true,
    vaporResistance: 1,
    thickness: undefined,
    costPerSqM: { min: 25, max: 45 },
    density: undefined,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [previewColor, setPreviewColor] = useState(material?.color ?? '#40E0D0');

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.name?.trim()) {
      newErrors.name = 'Material name is required';
    }

    if (formData.conductivity === undefined || formData.conductivity < 0.01 || formData.conductivity > 250) {
      newErrors.conductivity = 'Conductivity must be between 0.01 and 250 W/mK';
    }

    if (formData.vaporResistance === undefined || formData.vaporResistance < 1 || formData.vaporResistance > 100000) {
      newErrors.vaporResistance = 'Vapor resistance must be between 1 and 100000';
    }

    if (formData.costPerSqM) {
      if (formData.costPerSqM.min !== undefined && formData.costPerSqM.min < 0) {
        newErrors.costMin = 'Minimum cost cannot be negative';
      }
      if (formData.costPerSqM.max !== undefined && formData.costPerSqM.max < 0) {
        newErrors.costMax = 'Maximum cost cannot be negative';
      }
      if (formData.costPerSqM.min !== undefined && formData.costPerSqM.max !== undefined) {
        if (formData.costPerSqM.min > formData.costPerSqM.max) {
          newErrors.costMin = 'Minimum cost cannot be greater than maximum cost';
        }
      }
    }

    if (formData.thickness !== undefined && formData.thickness <= 0) {
      newErrors.thickness = 'Thickness must be greater than 0';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      await onSave(formData);
    } catch {
      // Parent surfaces the error notification; keep the form open
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInputChange = (field: keyof ExtendedMaterial, value: string | number | boolean | undefined) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const handleCostChange = (field: 'min' | 'max', value: number) => {
    setFormData(prev => ({
      ...prev,
      costPerSqM: { ...(prev.costPerSqM ?? {}), [field]: value } as { min: number; max: number },
    }));
    const errorKey = field === 'min' ? 'costMin' : 'costMax';
    if (errors[errorKey]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[errorKey];
        return newErrors;
      });
    }
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onCancel();
      }}
    >
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 p-0 sm:max-w-3xl">
        <DialogHeader className="border-b border-border p-6">
          <DialogTitle className="text-2xl">
            {material ? 'Edit material' : 'Add new material'}
          </DialogTitle>
          <DialogDescription>
            {material ? 'Update material properties' : 'Create a new material for the database'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="min-h-0 flex-1 space-y-6 overflow-y-auto p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <Label htmlFor={`${uid}-name`} className="mb-1">
                Material name *
              </Label>
              <input
                type="text"
                id={`${uid}-name`}
                value={formData.name || ''}
                onChange={(e) => handleInputChange('name', e.target.value)}
                className={`w-full px-4 py-2 border bg-background rounded-md focus:ring-2 focus:ring-ring ${
                  errors.name ? 'border-destructive' : 'border-input'
                }`}
                placeholder="e.g., Mineral Wool Batt"
              />
              {errors.name && <p className="text-destructive text-sm mt-1">{errors.name}</p>}
            </div>

            <div>
              <Label htmlFor={`${uid}-type`} className="mb-1">
                Material type *
              </Label>
              <select
                id={`${uid}-type`}
                value={formData.type || 'insulation'}
                onChange={(e) => handleInputChange('type', e.target.value)}
                className="w-full px-4 py-2 border border-input bg-background rounded-md focus:ring-2 focus:ring-ring"
              >
                {materialTypes.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.icon} {type.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Label htmlFor={`${uid}-color`} className="mb-1">
                Color
              </Label>
              <div className="flex gap-2">
                <input
                  type="color"
                  id={`${uid}-color`}
                value={previewColor}
                  onChange={(e) => {
                    setPreviewColor(e.target.value);
                    handleInputChange('color', e.target.value);
                  }}
                  className="w-12 h-10 border border-input rounded cursor-pointer"
                />
                <input
                  type="text"
                  value={formData.color || ''}
                  onChange={(e) => {
                    setPreviewColor(e.target.value);
                    handleInputChange('color', e.target.value);
                  }}
                  className="flex-1 px-4 py-2 border border-input bg-background rounded-md focus:ring-2 focus:ring-ring"
                  placeholder="#40E0D0"
                  aria-label="Color hex value"
                />
              </div>
            </div>

            <div className="md:col-span-2">
              <Label htmlFor={`${uid}-description`} className="mb-1">
                Description
              </Label>
              <textarea
                id={`${uid}-description`}
                value={formData.description || ''}
                onChange={(e) => handleInputChange('description', e.target.value)}
                rows={2}
                className="w-full px-4 py-2 border border-input bg-background rounded-md focus:ring-2 focus:ring-ring"
                placeholder="Brief description of the material..."
              />
            </div>

            <div>
              <Label htmlFor={`${uid}-conductivity`} className="mb-1">
                Thermal conductivity (λ) *
              </Label>
              <div className="flex gap-2">
                <input
                  type="number"
                  step="0.001"
                  min="0.01"
                  max="250"
                  id={`${uid}-conductivity`}
                value={formData.conductivity || ''}
                  onChange={(e) => handleInputChange('conductivity', parseFloat(e.target.value))}
                  className={`flex-1 px-4 py-2 border bg-background rounded-md focus:ring-2 focus:ring-ring ${
                    errors.conductivity ? 'border-destructive' : 'border-input'
                  }`}
                  placeholder="0.04"
                />
                <span className="px-4 py-2 bg-muted border border-input rounded-md text-muted-foreground">
                  W/mK
                </span>
              </div>
              {errors.conductivity && <p className="text-destructive text-sm mt-1">{errors.conductivity}</p>}
            </div>

            <div>
              <Label htmlFor={`${uid}-vapor`} className="mb-1">
                Vapor resistance (μ) *
              </Label>
              <div className="flex gap-2">
                <input
                  type="number"
                  step="0.1"
                  min="1"
                  max="100000"
                  id={`${uid}-vapor`}
                value={formData.vaporResistance || ''}
                  onChange={(e) => handleInputChange('vaporResistance', parseFloat(e.target.value))}
                  className={`flex-1 px-4 py-2 border bg-background rounded-md focus:ring-2 focus:ring-ring ${
                    errors.vaporResistance ? 'border-destructive' : 'border-input'
                  }`}
                  placeholder="1"
                />
                <span className="px-4 py-2 bg-muted border border-input rounded-md text-muted-foreground">
                  μ-value
                </span>
              </div>
              {errors.vaporResistance && <p className="text-destructive text-sm mt-1">{errors.vaporResistance}</p>}
            </div>

            <div>
              <Label htmlFor={`${uid}-cost`} className="mb-1">
                Cost per mm thickness
              </Label>
              <div className="flex gap-2">
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  id={`${uid}-cost`}
                value={formData.cost || ''}
                  onChange={(e) => handleInputChange('cost', parseFloat(e.target.value))}
                  className="flex-1 px-4 py-2 border border-input bg-background rounded-md focus:ring-2 focus:ring-ring"
                  placeholder="0.3"
                />
                <span className="px-4 py-2 bg-muted border border-input rounded-md text-muted-foreground">
                  $/mm
                </span>
              </div>
            </div>

            <div>
              <Label htmlFor={`${uid}-costmin`} className="mb-1">
                Cost per square meter
              </Label>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    id={`${uid}-costmin`}
                value={formData.costPerSqM?.min || ''}
                    onChange={(e) => handleCostChange('min', parseFloat(e.target.value) || 0)}
                    className={`w-full px-4 py-2 border bg-background rounded-md focus:ring-2 focus:ring-ring ${
                      errors.costMin ? 'border-destructive' : 'border-input'
                    }`}
                    placeholder="Min"
                    aria-label="Minimum cost per square meter"
                  />
                  {errors.costMin && <p className="text-destructive text-sm mt-1">{errors.costMin}</p>}
                </div>
                <div>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.costPerSqM?.max || ''}
                    onChange={(e) => handleCostChange('max', parseFloat(e.target.value) || 0)}
                    className={`w-full px-4 py-2 border bg-background rounded-md focus:ring-2 focus:ring-ring ${
                      errors.costMax ? 'border-destructive' : 'border-input'
                    }`}
                    placeholder="Max"
                    aria-label="Maximum cost per square meter"
                  />
                  {errors.costMax && <p className="text-destructive text-sm mt-1">{errors.costMax}</p>}
                </div>
              </div>
            </div>

            <div>
              <Label htmlFor={`${uid}-thickness`} className="mb-1">
                Thickness (optional)
              </Label>
              <div className="flex gap-2">
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  id={`${uid}-thickness`}
                value={formData.thickness || ''}
                  onChange={(e) => handleInputChange('thickness', parseFloat(e.target.value) || undefined)}
                  className={`flex-1 px-4 py-2 border bg-background rounded-md focus:ring-2 focus:ring-ring ${
                    errors.thickness ? 'border-destructive' : 'border-input'
                  }`}
                  placeholder="100"
                />
                <span className="px-4 py-2 bg-muted border border-input rounded-md text-muted-foreground">
                  mm
                </span>
              </div>
              {errors.thickness && <p className="text-destructive text-sm mt-1">{errors.thickness}</p>}
            </div>

            <div>
              <Label htmlFor={`${uid}-density`} className="mb-1">
                Density (optional)
              </Label>
              <div className="flex gap-2">
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  id={`${uid}-density`}
                value={formData.density || ''}
                  onChange={(e) => handleInputChange('density', parseFloat(e.target.value) || undefined)}
                  className="flex-1 px-4 py-2 border border-input bg-background rounded-md focus:ring-2 focus:ring-ring"
                  placeholder="100"
                />
                <span className="px-4 py-2 bg-muted border border-input rounded-md text-muted-foreground">
                  kg/m³
                </span>
              </div>
            </div>

            <div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.isInsulation || false}
                  onChange={(e) => handleInputChange('isInsulation', e.target.checked)}
                  className="w-4 h-4 text-primary border-input rounded focus:ring-ring focus:ring-2"
                />
                <span className="text-sm font-medium text-foreground">
                  This material provides insulation
                </span>
              </label>
            </div>
          </div>

          <div className="flex gap-3 justify-end pt-4 border-t border-border">
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Saving...' : material ? 'Update material' : 'Add material'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
