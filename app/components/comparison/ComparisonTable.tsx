import type { ReactNode } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { AssemblyMetrics } from '@/lib/calculations/comparison';
import { TrendingUp } from 'lucide-react';
import type { Region } from '@/lib/calculations/cost';
import { formatCost } from './money';

interface ComparisonTableProps {
  assemblies: AssemblyMetrics[];
  bestPerformingIndex: number;
  mostEfficientIndex: number;
  thinnestIndex: number;
  cheapestIndex: number;
  recommendedIndex: number;
  region: Region | null;
}

interface MetricView {
  label: string;
  value: ReactNode;
  indicator: ReactNode;
  diff: ReactNode;
}

export function ComparisonTable({
  assemblies,
  bestPerformingIndex,
  mostEfficientIndex,
  thinnestIndex,
  cheapestIndex,
  recommendedIndex,
  region
}: ComparisonTableProps) {
  const getIndicator = (currentIndex: number, bestIndex: number) =>
    currentIndex === bestIndex ? (
      <Badge variant="default" className="gap-1 ml-2">
        <TrendingUp className="h-3 w-3" />
        Best
      </Badge>
    ) : null;

  const calculatePercentageDiff = (value: number, baseline: number) => {
    if (baseline === 0) return 0;
    return ((value - baseline) / baseline) * 100;
  };

  const baselineRValue = assemblies[0]?.rValue || 0;
  const baselineUValue = assemblies[0]?.uValue || 0;
  const baselineCost = assemblies[0]?.cost || 0;
  const baselineThickness = assemblies[0]?.thickness || 0;
  const baselineEfficiency = assemblies[0]?.costEffectiveness || 0;

  const renderHigherIsBetterDiff = (value: number, baseline: number) => {
    const diff = calculatePercentageDiff(value, baseline);
    const formatted = diff.toFixed(1);
    const isPositive = diff > 0;
    const className = isPositive ? 'text-green-600 dark:text-green-400' : 'text-destructive';
    const prefix = isPositive ? '+' : '';
    return (
      <span className={className}>
        {`${prefix}${formatted}%`}
      </span>
    );
  };

  const renderLowerIsBetterDiff = (value: number, baseline: number) => (
    <>
      {calculatePercentageDiff(value, baseline) < 0 ? (
        <span className="text-green-600 dark:text-green-400">-</span>
      ) : (
        <span className="text-destructive">+</span>
      )}
      {Math.abs(calculatePercentageDiff(value, baseline)).toFixed(1)}%
    </>
  );

  const renderEfficiencyDiff = (value: number, baseline: number) => (
    <>
      {calculatePercentageDiff(value, baseline) > 0 ? (
        <span className="text-green-600 dark:text-green-400">+</span>
      ) : (
        <span className="text-destructive">-</span>
      )}
      {Math.abs(calculatePercentageDiff(value, baseline)).toFixed(1)}%
    </>
  );

  const getMetrics = (assembly: AssemblyMetrics, index: number): MetricView[] => [
    {
      label: 'R-value',
      value: <>{assembly.rValue.toFixed(3)} m²K/W</>,
      indicator: getIndicator(index, bestPerformingIndex),
      diff: index > 0 && renderHigherIsBetterDiff(assembly.rValue, baselineRValue)
    },
    {
      label: 'U-value',
      value: <>{assembly.uValue.toFixed(3)} W/m²K</>,
      indicator: getIndicator(index, bestPerformingIndex),
      diff: index > 0 && renderLowerIsBetterDiff(assembly.uValue, baselineUValue)
    },
    {
      label: 'Cost',
      value: <>{formatCost(assembly.cost, region)}/m²</>,
      indicator: getIndicator(index, cheapestIndex),
      diff: index > 0 && renderLowerIsBetterDiff(assembly.cost, baselineCost)
    },
    {
      label: 'Thickness',
      value: <>{assembly.thickness} mm</>,
      indicator: getIndicator(index, thinnestIndex),
      diff: index > 0 && renderLowerIsBetterDiff(assembly.thickness, baselineThickness)
    },
    {
      label: 'Cost effectiveness',
      value: (assembly.costEffectiveness * 1000).toFixed(2),
      indicator: getIndicator(index, mostEfficientIndex),
      diff: index > 0 && renderEfficiencyDiff(assembly.costEffectiveness, baselineEfficiency)
    }
  ];

  return (
    <>
      <ul className="space-y-3 md:hidden">
        {assemblies.map((assembly, index) => (
          <li
            key={assembly.assemblyId}
            className={`rounded-lg border p-3 ${
              index === recommendedIndex ? 'bg-primary/5 border-primary/20' : ''
            }`}
          >
            <div className="flex flex-wrap items-center gap-2 font-medium">
              <span className="min-w-0 break-words">{assembly.name}</span>
              {index === recommendedIndex && (
                <Badge variant="secondary" className="text-xs">
                  Recommended
                </Badge>
              )}
            </div>
            <dl className="mt-2 divide-y text-sm">
              {getMetrics(assembly, index).map((metric) => (
                <div key={metric.label} className="flex items-start justify-between gap-3 py-1.5">
                  <dt className="text-muted-foreground">{metric.label}</dt>
                  <dd className="text-right">
                    <div className="flex flex-wrap items-center justify-end font-mono">
                      {metric.value}
                      {metric.indicator}
                    </div>
                    {metric.diff && (
                      <div className="text-xs text-muted-foreground">{metric.diff}</div>
                    )}
                  </dd>
                </div>
              ))}
              <div className="flex items-start justify-between gap-3 py-1.5">
                <dt className="text-muted-foreground">Components</dt>
                <dd className="font-mono">{assembly.componentCount}</dd>
              </div>
            </dl>
          </li>
        ))}
      </ul>
      <div className="hidden overflow-x-auto md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[200px]">Assembly</TableHead>
              <TableHead className="w-[120px]">R-value</TableHead>
              <TableHead className="w-[120px]">U-value</TableHead>
              <TableHead className="w-[120px]">Cost</TableHead>
              <TableHead className="w-[120px]">Thickness</TableHead>
              <TableHead className="w-[120px]">Cost effectiveness</TableHead>
              <TableHead className="w-[100px]">Components</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {assemblies.map((assembly, index) => (
              <TableRow
                key={assembly.assemblyId}
                className={
                  index === recommendedIndex
                    ? 'bg-primary/5 border-primary/20'
                    : ''
                }
              >
                <TableCell className="font-medium">
                  <div className="space-y-1">
                    <div>{assembly.name}</div>
                    {index === recommendedIndex && (
                      <Badge variant="secondary" className="text-xs">
                        Recommended
                      </Badge>
                    )}
                  </div>
                </TableCell>
                {getMetrics(assembly, index).map((metric) => (
                  <TableCell key={metric.label}>
                    <div className="space-y-1">
                      <div className="font-mono text-sm">
                        {metric.value}
                        {metric.indicator}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {metric.diff}
                      </div>
                    </div>
                  </TableCell>
                ))}
                <TableCell>
                  <div className="font-mono text-sm">
                    {assembly.componentCount}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
