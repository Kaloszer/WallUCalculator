"use client";

import { useState, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ComparisonTable } from './ComparisonTable';
import { AssemblySelector } from './AssemblySelector';

const ComparisonCharts = dynamic(() => import('./ComparisonCharts').then((m) => m.ComparisonCharts), {
  ssr: false,
  loading: () => <div className="h-[400px] animate-pulse rounded-lg bg-muted" />,
});
import {
  compareAssemblies,
  validateAssemblies,
  AssemblyMetrics,
  WallAssembly,
  ComparisonResult
} from '@/lib/calculations/comparison';
import { assemblyNameExists, getAllAssemblies, saveAssembly } from '@/lib/storage/assemblyStorage';
import { calculateThermalPerformance, calculateTotalCost } from '@/lib/calculations/cost';
import { formatCost } from './money';
import { useWallCalculator } from '@/app/components/calculator/context/WallCalculatorContext';
import type { ThermalPerformance } from '@/lib/types/domain';
import { Save, CheckCircle, XCircle } from 'lucide-react';

export default function ComparisonView() {
  const [selectedAssemblyIds, setSelectedAssemblyIds] = useState<string[]>([]);
  const { components, results, region } = useWallCalculator();

  // Derive the comparison synchronously from the selection
  const { assemblies, comparison, error } = useMemo<{
    assemblies: WallAssembly[];
    comparison: ComparisonResult | null;
    error: string | null;
  }>(() => {
    const none = { assemblies: [], comparison: null, error: null };
    if (selectedAssemblyIds.length < 2 || selectedAssemblyIds.length > 4) return none;

    try {
      const allAssemblies = getAllAssemblies();
      const loaded = selectedAssemblyIds
        .map(id => {
          const saved = allAssemblies.find(a => a.id === id);
          if (!saved) return null;

          // Map SavedWallAssembly to WallAssembly format
          const assembly: WallAssembly = {
            id: saved.id,
            name: saved.name,
            components: saved.components.map(comp => ({
              id: comp.id,
              material: comp.material,
              thickness: comp.thickness,
              conductivity: comp.conductivity,
              isInsulation: comp.isInsulation,
              hasStuds: comp.hasStuds
            })),
            studWallType: saved.studWallConfig?.type ?? 'none',
            description: saved.description
          };
          return { assembly, performance: saved.performance };
        })
        .filter((entry): entry is { assembly: WallAssembly; performance: ThermalPerformance } => entry !== null);

      const loadedAssemblies = loaded.map((entry) => entry.assembly);

      if (loadedAssemblies.length < 2) {
        throw new Error('Could not load enough valid assemblies for comparison');
      }

      validateAssemblies(loadedAssemblies);

      // The saved performance already includes stud and I-joist bridging, so it
      // wins over the metrics recomputed from the layers when it is available.
      const base = compareAssemblies(loadedAssemblies);
      const metrics = base.assemblies.map((metric, index) => {
        const saved = loaded[index].performance;
        if (!saved || !(saved.totalRValue > 0) || !(saved.uValue > 0)) return metric;
        // Stored cost effectiveness is R per 100 currency units, so derive the
        // comparison metric (R / cost) from the corrected values instead.
        // Saved assemblies don't record a region, so reprice them in the current one.
        const cost = region ? calculateTotalCost(loaded[index].assembly.components, region) : saved.totalCost;
        return {
          ...metric,
          rValue: saved.totalRValue,
          uValue: saved.uValue,
          cost,
          costEffectiveness: cost > 0 ? saved.totalRValue / cost : 0,
        };
      });

      return {
        assemblies: loadedAssemblies,
        comparison: rankMetrics(metrics),
        error: null,
      };
    } catch (err) {
      return {
        ...none,
        error: err instanceof Error ? err.message : 'Failed to load assemblies',
      };
    }
  }, [selectedAssemblyIds, region]);

  const handleAssemblySelect = (assemblyId: string) => {
    setSelectedAssemblyIds(prev => {
      if (prev.includes(assemblyId)) return prev.filter(id => id !== assemblyId);
      if (prev.length >= 4) return prev;
      return [...prev, assemblyId];
    });
  };

  const handleClearSelection = () => {
    setSelectedAssemblyIds([]);
  };

  const saveCurrent = () => {
    if (!results.hasLayers) return;
    const performance = calculateThermalPerformance(components, results.totalR, region ?? 'US');
    const base = `U = ${results.uValue.toFixed(3)} wall`;
    // Saving the same wall twice should be distinguishable in the list
    let name = base;
    for (let n = 2; assemblyNameExists(name); n++) name = `${base} (${n})`;
    saveAssembly(name, components, results.studWallConfig, performance);
  };

  const handleAssemblyDeleted = (assemblyId: string) => {
    setSelectedAssemblyIds((prev) => prev.filter((id) => id !== assemblyId));
  };

  const getRecommendedAssembly = (): AssemblyMetrics | null => {
    if (!comparison || comparison.recommendedIndex === -1) return null;
    return comparison.assemblies[comparison.recommendedIndex];
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>Wall assembly comparison</CardTitle>
              <CardDescription>
                Select 2-4 assemblies to compare side-by-side
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" onClick={saveCurrent} disabled={!results.hasLayers}>
                <Save className="h-4 w-4" />
                Save current assembly
              </Button>
              <Badge variant={selectedAssemblyIds.length >= 2 ? 'default' : 'secondary'}>
                {selectedAssemblyIds.length}/4 selected
              </Badge>
              {selectedAssemblyIds.length > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleClearSelection}
                >
                  Clear
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <AssemblySelector
            selectedIds={selectedAssemblyIds}
            onAssemblySelect={handleAssemblySelect}
            onAssemblyDeleted={handleAssemblyDeleted}
          />
        </CardContent>
      </Card>

      {error && (
        <Card className="border-destructive">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-destructive">
              <XCircle className="h-5 w-5" />
              <p>{error}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {comparison && (
        <>
          {(() => {
            const recommended = getRecommendedAssembly();
            return recommended && (
              <Card className="bg-primary/5 border-primary/20">
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-5 w-5 text-primary" />
                    <CardTitle className="text-lg">
                      Recommended: {recommended.name}
                    </CardTitle>
                  </div>
                  <CardDescription>
                    Best overall performance based on weighted criteria (R-value: 50%, Cost: 30%, Thickness: 20%)
                  </CardDescription>
                </CardHeader>
              </Card>
            );
          })()}

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Performance metrics</CardTitle>
                <CardDescription>
                  Detailed comparison of thermal performance and cost
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ComparisonTable
                  assemblies={comparison.assemblies}
                  bestPerformingIndex={comparison.bestPerformingIndex}
                  mostEfficientIndex={comparison.mostEfficientIndex}
                  thinnestIndex={comparison.thinnestIndex}
                  cheapestIndex={comparison.cheapestIndex}
                  recommendedIndex={comparison.recommendedIndex}
                  region={region}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Visual comparison</CardTitle>
                <CardDescription>
                  Performance radar chart and cost breakdown
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ComparisonCharts
                  assemblies={comparison.assemblies}
                  wallAssemblies={assemblies}
                  bestPerformingIndex={comparison.bestPerformingIndex}
                  mostEfficientIndex={comparison.mostEfficientIndex}
                  region={region}
                />
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Comparison summary</CardTitle>
              <CardDescription>
                Quick insights from the analysis
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                {comparison.assemblies.map((assembly: AssemblyMetrics, index: number) => (
                  <div
                    key={assembly.assemblyId}
                    className={`p-4 rounded-lg border-2 transition-all ${
                      index === comparison.recommendedIndex
                        ? 'border-primary bg-primary/5'
                        : 'border-border'
                    }`}
                  >
                    <h4 className="font-semibold mb-3">{assembly.name}</h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">R-value:</span>
                        <span className={index === comparison.bestPerformingIndex ? 'font-bold text-primary' : ''}>
                          {assembly.rValue.toFixed(3)} m²K/W
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">U-value:</span>
                        <span className={index === comparison.bestPerformingIndex ? 'font-bold text-primary' : ''}>
                          {assembly.uValue.toFixed(3)} W/m²K
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Cost:</span>
                        <span className={index === comparison.cheapestIndex ? 'font-bold text-primary' : ''}>
                          {formatCost(assembly.cost, region)}/m²
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Thickness:</span>
                        <span className={index === comparison.thinnestIndex ? 'font-bold text-primary' : ''}>
                          {assembly.thickness} mm
                        </span>
                      </div>
                    </div>
                    {index === comparison.recommendedIndex && (
                      <Badge className="mt-3 w-full justify-center">
                        Recommended
                      </Badge>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

/**
 * Same ranking rules and recommendation weights as compareAssemblies in
 * lib/calculations/comparison.ts, applied to metrics that may have been
 * corrected from the saved performance.
 */
function rankMetrics(metrics: AssemblyMetrics[]): ComparisonResult {
  const values = (pick: (metric: AssemblyMetrics) => number) => metrics.map(pick);
  const indexOfMin = (pick: (metric: AssemblyMetrics) => number) => values(pick).indexOf(Math.min(...values(pick)));
  const indexOfMax = (pick: (metric: AssemblyMetrics) => number) => values(pick).indexOf(Math.max(...values(pick)));

  const bestPerformingIndex = indexOfMin((m) => m.uValue);
  const mostEfficientIndex = indexOfMax((m) => m.costEffectiveness);
  const thinnestIndex = indexOfMin((m) => m.thickness);
  const cheapestIndex = indexOfMin((m) => m.cost);

  const maxRValue = Math.max(...values((m) => m.rValue));
  const maxEfficiency = Math.max(...values((m) => m.costEffectiveness));
  const maxThickness = Math.max(...values((m) => m.thickness));
  const scores = metrics.map((m) => {
    const rValue = maxRValue > 0 ? m.rValue / maxRValue : 0;
    const efficiency = maxEfficiency > 0 ? m.costEffectiveness / maxEfficiency : 0;
    const thickness = maxThickness > 0 ? 1 - m.thickness / maxThickness : 0;
    return rValue * 0.5 + efficiency * 0.3 + thickness * 0.2;
  });
  const recommendedIndex = scores.indexOf(Math.max(...scores));

  return {
    assemblies: metrics,
    bestPerformingIndex,
    mostEfficientIndex,
    thinnestIndex,
    cheapestIndex,
    recommendedIndex,
  };
}
