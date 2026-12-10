"use client";

import { useMemo } from 'react';
import { AssemblyMetrics, WallAssembly } from '@/lib/calculations/comparison';
import { calculateCostBreakdown } from '@/lib/calculations/comparison';
import { layerCost, type Region } from '@/lib/calculations/cost';
import { currencyLabel, formatCost } from './money';
import {
  Chart as ChartJS,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  type TooltipItem
} from 'chart.js';
import { Radar, Bar } from 'react-chartjs-2';
import { Badge } from '@/components/ui/badge';
import { useChartTheme } from '@/app/components/calculator/useChartTheme';

// Register Chart.js components
ChartJS.register(
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement
);

interface ComparisonChartsProps {
  assemblies: AssemblyMetrics[];
  wallAssemblies: WallAssembly[];
  bestPerformingIndex: number;
  mostEfficientIndex: number;
  region: Region | null;
}

export function ComparisonCharts({
  assemblies,
  wallAssemblies,
  bestPerformingIndex,
  region,
}: ComparisonChartsProps) {
  const theme = useChartTheme();
  const colors = useMemo(() => [
    { bg: 'rgba(59, 130, 246, 0.2)', border: 'rgb(59, 130, 246)' },
    { bg: 'rgba(34, 197, 94, 0.2)', border: 'rgb(34, 197, 94)' },
    { bg: 'rgba(250, 204, 21, 0.2)', border: 'rgb(250, 204, 21)' },
    { bg: 'rgba(239, 68, 68, 0.2)', border: 'rgb(239, 68, 68)' }
  ], []);

  // Prepare radar chart data for performance comparison
  const radarData = useMemo(() => {
    const maxRValue = Math.max(...assemblies.map(a => a.rValue));
    const maxCostEffectiveness = Math.max(...assemblies.map(a => a.costEffectiveness));
    const maxThickness = Math.max(...assemblies.map(a => a.thickness));

    return {
      labels: ['Thermal resistance', 'Cost efficiency', 'Compactness'],
      datasets: assemblies.map((assembly, index) => ({
        label: assembly.name,
        data: [
          (assembly.rValue / maxRValue) * 100, // Normalized R-value
          (assembly.costEffectiveness / maxCostEffectiveness) * 100, // Normalized cost effectiveness
          (1 - assembly.thickness / maxThickness) * 100 // Inverse thickness (lower is better)
        ],
        backgroundColor: colors[index % colors.length].bg,
        borderColor: colors[index % colors.length].border,
        borderWidth: 2,
        pointBackgroundColor: colors[index % colors.length].border,
        pointBorderColor: '#fff',
        pointHoverBackgroundColor: '#fff',
        pointHoverBorderColor: colors[index % colors.length].border
      }))
    };
  }, [assemblies, colors]);

  // Prepare bar chart data for cost breakdown
  const costBreakdown = useMemo(() => {
    if (!region) return calculateCostBreakdown(wallAssemblies);
    return wallAssemblies.map((assembly) => {
      const byMaterial = new Map<string, number>();
      for (const component of assembly.components) {
        const price = layerCost(component, region)?.price ?? 0;
        byMaterial.set(component.material, (byMaterial.get(component.material) ?? 0) + price);
      }
      return {
        assemblyId: assembly.id,
        materialCosts: Array.from(byMaterial, ([material, cost]) => ({ material, cost })),
      };
    });
  }, [wallAssemblies, region]);

  const barData = useMemo(() => {
    const allMaterials = new Set<string>();
    costBreakdown.forEach(breakdown => {
      breakdown.materialCosts.forEach(mc => allMaterials.add(mc.material));
    });
    const materials = Array.from(allMaterials);

    const datasets = assemblies.map((assembly, index) => ({
      label: assembly.name,
      data: materials.map(material => {
        const breakdown = costBreakdown.find(b => b.assemblyId === assembly.assemblyId);
        const materialCost = breakdown?.materialCosts.find(mc => mc.material === material);
        return materialCost?.cost || 0;
      }),
      backgroundColor: colors[index % colors.length].border
    }));

    return {
      labels: materials,
      datasets
    };
  }, [costBreakdown, assemblies, colors]);

  const radarOptions = {
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      r: {
        beginAtZero: true,
        max: 100,
        angleLines: { color: theme.grid },
        grid: { color: theme.grid },
        ticks: {
          stepSize: 20,
          font: { size: 10 },
          color: theme.muted,
          backdropColor: 'transparent',
        },
        pointLabels: {
          color: theme.text,
          font: { size: 12, weight: 'bold' as const }
        }
      }
    },
    plugins: {
      legend: {
        position: 'top' as const,
        labels: {
          color: theme.text,
          usePointStyle: true,
          padding: 15
        }
      },
      tooltip: {
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        padding: 12,
        titleFont: { size: 14 },
        bodyFont: { size: 12 }
      }
    }
  };

  const barOptions = {
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      x: {
        stacked: true,
        grid: { color: theme.grid },
        ticks: {
          color: theme.muted,
          font: { size: 10 }
        }
      },
      y: {
        stacked: true,
        beginAtZero: true,
        grid: { color: theme.grid },
        title: {
          display: true,
          text: `Cost (${currencyLabel(region)}/m²)`,
          color: theme.muted,
          font: { size: 12, weight: 'bold' as const }
        },
        ticks: {
          color: theme.muted,
          font: { size: 10 }
        }
      }
    },
    plugins: {
      legend: {
        position: 'top' as const,
        labels: {
          color: theme.text,
          usePointStyle: true,
          padding: 15
        }
      },
      tooltip: {
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        padding: 12,
        callbacks: {
          label: (context: TooltipItem<'bar'>) => {
            const label = context.dataset.label || '';
            const value = Number(context.raw) || 0;
            const total = (context.chart as unknown as { _metasets: { total: number }[] })
              ._metasets[context.datasetIndex].total;
            const percentage = total > 0 ? ((value / total) * 100).toFixed(1) : 0;
            return `${label}: ${formatCost(value, region)} (${percentage}%)`;
          }
        }
      }
    }
  };

  return (
    <div className="min-w-0 space-y-6">
      {/* Performance Radar Chart */}
      <div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-semibold">Performance comparison</h3>
          <div className="flex flex-wrap gap-2">
            {assemblies.map((assembly, index) => (
              <Badge
                key={assembly.assemblyId}
                variant={index === bestPerformingIndex ? 'default' : 'secondary'}
                className="text-xs"
              >
                {assembly.name}
              </Badge>
            ))}
          </div>
        </div>
        <div className="@container relative h-[400px] w-full min-w-0">
          <Radar data={radarData} options={radarOptions} />
        </div>
      </div>

      {/* Cost Breakdown Bar Chart */}
      <div>
        <h3 className="text-lg font-semibold mb-4">Cost breakdown by material</h3>
        <div className="@container relative h-[300px] w-full min-w-0">
          <Bar data={barData} options={barOptions} />
        </div>
      </div>
    </div>
  );
}
