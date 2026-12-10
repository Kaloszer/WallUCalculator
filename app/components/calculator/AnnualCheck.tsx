'use client'

import { useMemo } from 'react';
import { Bar } from 'react-chartjs-2';
import type { ChartData, ChartOptions } from 'chart.js';
import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { calculateAnnualCondensation, DEFAULT_MONTHLY_CLIMATE, type MonthClimate } from '@/lib/calculations/hygrothermal';
import { useWallCalculator } from './context/WallCalculatorContext';
import { useChartTheme } from './useChartTheme';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** Common limit for condensate in a construction (e.g. DIN 4108-3), kg/m² */
const LIMIT = 0.5;

export function AnnualCheck() {
  const { components, results, conditions, climate, location } = useWallCalculator();
  const theme = useChartTheme();

  const monthly: MonthClimate[] = useMemo(
    () =>
      climate?.monthly?.length === 12
        ? climate.monthly.map((m) => ({ temperature: m.avgTemp, relativeHumidity: m.avgHumidity }))
        : DEFAULT_MONTHLY_CLIMATE,
    [climate]
  );
  const fromLocation = climate?.monthly?.length === 12;

  const annual = useMemo(
    () =>
      calculateAnnualCondensation(
        components,
        results.studWallConfig,
        { temperature: conditions.insideTemp, relativeHumidity: conditions.insideRH },
        monthly
      ),
    [components, results.studWallConfig, conditions.insideTemp, conditions.insideRH, monthly]
  );

  const verdict = useMemo(() => {
    if (annual.startMonth === null) {
      return { tone: 'good' as const, text: 'No condensation in any month.' };
    }
    const max = `${annual.maxAccumulated.toFixed(3)} kg/m² in ${MONTHS[annual.peakMonth]}`;
    if (annual.remainingAfterYear > 0) {
      return {
        tone: 'bad' as const,
        text: `Moisture builds up year on year: ${annual.remainingAfterYear.toFixed(3)} kg/m² is still in the wall after twelve months. Add or move a vapour control layer to the warm side.`,
      };
    }
    if (annual.maxAccumulated > LIMIT) {
      return {
        tone: 'warn' as const,
        text: `Condensate dries out over summer, but peaks at ${max}, above the usual ${LIMIT} kg/m² limit.`,
      };
    }
    let dryMonth = annual.peakMonth;
    for (let i = 1; i <= 12; i++) {
      const m = (annual.peakMonth + i) % 12;
      if (annual.months[m].accumulated === 0) {
        dryMonth = m;
        break;
      }
    }
    return {
      tone: 'ok' as const,
      text: `Some condensation in winter (peak ${max}), fully dried out by ${MONTHS[dryMonth]}. Acceptable under ISO 13788.`,
    };
  }, [annual]);

  const { data, options } = useMemo(() => {
    const data: ChartData<'bar'> = {
      labels: MONTHS,
      datasets: [
        {
          label: 'Moisture in the wall (kg/m²)',
          data: annual.months.map((m) => m.accumulated),
          backgroundColor: annual.months.map((m) => (m.accumulated > LIMIT ? theme.red : theme.primary)),
          borderRadius: 4,
        },
      ],
    };
    const options: ChartOptions<'bar'> = {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      scales: {
        x: { grid: { display: false }, ticks: { color: theme.muted } },
        y: {
          beginAtZero: true,
          suggestedMax: 0.05,
          title: { display: true, text: 'kg/m²', color: theme.muted },
          grid: { color: theme.grid },
          ticks: { color: theme.muted },
        },
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (item) => {
              const m = annual.months[item.dataIndex];
              const c = monthly[item.dataIndex];
              return [
                `${(m.accumulated * 1000).toFixed(0)} g/m² in the wall`,
                `Outside ${c.temperature.toFixed(1)}°C, ${Math.round(c.relativeHumidity)}% RH`,
              ];
            },
          },
        },
      },
    };
    return { data, options };
  }, [annual, monthly, theme]);

  const chartSummary =
    annual.startMonth === null
      ? 'Monthly moisture in the wall: none in any month.'
      : `Monthly moisture in the wall: ${annual.wetMonths} of 12 months hold condensate, peaking at ${Math.round(annual.maxAccumulated * 1000)} g/m² in ${MONTHS[annual.peakMonth]}, against a ${LIMIT * 1000} g/m² limit.`;

  if (!results.hasLayers) return null;

  const Icon = verdict.tone === 'good' || verdict.tone === 'ok' ? CheckCircle2 : AlertTriangle;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Yearly condensation check</CardTitle>
        <CardDescription>
          ISO 13788 monthly cycle with {conditions.insideTemp}°C / {conditions.insideRH}% inside and{' '}
          {fromLocation ? `climate normals for ${location?.displayName ?? 'the selected location'}` : 'a default central European climate'}.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <p
          className={cn(
            'flex items-start gap-2 rounded-md px-3 py-2 text-sm',
            verdict.tone === 'good' && 'bg-success/10 text-success',
            verdict.tone === 'ok' && 'bg-success/10 text-success',
            verdict.tone === 'warn' && 'bg-warning/10 text-warning',
            verdict.tone === 'bad' && 'bg-destructive/10 text-destructive'
          )}
        >
          <Icon className="mt-0.5 size-4 shrink-0" />
          {verdict.text}
        </p>
        <figure className="h-48 sm:h-56" role="img" aria-label={chartSummary}>
          <Bar data={data} options={options} aria-hidden="true" />
        </figure>
        {!fromLocation && (
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Info className="size-3.5" />
            Pick a location in the Climate tab to use local monthly averages.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
