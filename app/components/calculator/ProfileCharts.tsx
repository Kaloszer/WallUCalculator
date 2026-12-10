'use client'

import { useMemo, useState } from 'react';
import { Line } from 'react-chartjs-2';
import type { ChartData, ChartOptions } from 'chart.js';
import type { AnnotationOptions } from 'chartjs-plugin-annotation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { HygrothermalProfile, ProfileNode } from '@/lib/calculations/hygrothermal';
import type { WallComponent } from '@/lib/types/domain';
import { useWallCalculator } from './context/WallCalculatorContext';
import { useChartTheme, withAlpha, type ChartTheme } from './useChartTheme';
import { getComponentColor } from './utils/visualizationHelpers';

type Axis = 'position' | 'sd';

export function ProfileCharts() {
  const { results, components } = useWallCalculator();
  const theme = useChartTheme();
  const [axis, setAxis] = useState<Axis>('sd');
  const { profile, dewPoint, hasLayers } = results;

  if (!hasLayers) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          Add layers in the Assembly tab to see the temperature and vapour pressure through the wall.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <Card className="min-w-0">
        <CardHeader>
          <CardTitle>Temperature</CardTitle>
          <CardDescription>
            Through the wall from the inside surface. The dashed line is the indoor dew point ({dewPoint.toFixed(1)}°C).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <TemperatureChart profile={profile} components={components} dewPoint={dewPoint} theme={theme} />
        </CardContent>
      </Card>
      <Card className="min-w-0">
        <CardHeader className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-1.5">
            <CardTitle>Vapour pressure (Glaser)</CardTitle>
            <CardDescription>
              Where the actual pressure touches saturation, moisture condenses (red lines).
            </CardDescription>
          </div>
          <Tabs value={axis} onValueChange={(v) => setAxis(v as Axis)}>
            <TabsList className="h-8">
              <TabsTrigger value="sd" className="text-xs" title="Equivalent air layer thickness sd, the classic Glaser diagram">
                Vapour resistance
              </TabsTrigger>
              <TabsTrigger value="position" className="text-xs" title="Distance from the inside surface in mm">
                Thickness
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </CardHeader>
        <CardContent>
          <PressureChart profile={profile} components={components} axis={axis} theme={theme} />
        </CardContent>
      </Card>
    </div>
  );
}

function layerBands(
  nodes: ProfileNode[],
  components: WallComponent[],
  key: 'x' | 'sd',
  theme: ChartTheme
): Record<string, AnnotationOptions> {
  const bands: Record<string, AnnotationOptions> = {};
  const total = nodes[nodes.length - 1]?.[key] ?? 0;
  let start = 0;
  components.forEach((c, i) => {
    const end = nodes.filter((n) => n.layer === i).at(-1)?.[key] ?? start;
    if (end > start) {
      const wide = total > 0 && (end - start) / total > 0.12;
      bands[`layer${i}`] = {
        type: 'box',
        xMin: start,
        xMax: end,
        backgroundColor: withAlpha(hexToHsl(getComponentColor(c.material)), theme.dark ? 0.12 : 0.22),
        borderWidth: 0,
        drawTime: 'beforeDatasetsDraw',
        label: wide
          ? {
              display: true,
              content: c.material,
              position: { x: 'center', y: 'start' },
              color: theme.muted,
              font: { size: 10, weight: 'normal' },
            }
          : undefined,
      };
    }
    start = end;
  });
  return bands;
}

function planeLines(profile: HygrothermalProfile, key: 'x' | 'sd', theme: ChartTheme): Record<string, AnnotationOptions> {
  const lines: Record<string, AnnotationOptions> = {};
  profile.planes
    .filter((p) => p.rate > 0)
    .forEach((p, i) => {
      const v = profile.nodes[p.nodeIndex][key];
      lines[`plane${i}`] = { type: 'line', xMin: v, xMax: v, borderColor: theme.red, borderWidth: 2 };
    });
  return lines;
}

function baseOptions(theme: ChartTheme, xTitle: string, yTitle: string, fmtX: (v: number) => string): ChartOptions<'line'> {
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    interaction: { mode: 'nearest', axis: 'x', intersect: false },
    scales: {
      x: {
        type: 'linear',
        title: { display: true, text: xTitle, color: theme.muted },
        grid: { color: theme.grid },
        ticks: { color: theme.muted, callback: (v) => fmtX(Number(v)) },
      },
      y: {
        title: { display: true, text: yTitle, color: theme.muted },
        grid: { color: theme.grid },
        ticks: { color: theme.muted },
      },
    },
    plugins: {
      legend: { labels: { color: theme.text, usePointStyle: true, boxHeight: 6 } },
      tooltip: { backgroundColor: theme.dark ? 'rgba(15,23,42,0.95)' : 'rgba(15,23,42,0.9)' },
    },
  };
}

function TemperatureChart({
  profile,
  components,
  dewPoint,
  theme,
}: {
  profile: HygrothermalProfile;
  components: WallComponent[];
  dewPoint: number;
  theme: ChartTheme;
}) {
  const { data, options } = useMemo(() => {
    const data: ChartData<'line', { x: number; y: number }[]> = {
      datasets: [
        {
          label: 'Temperature (°C)',
          data: profile.nodes.map((n) => ({ x: n.x, y: n.temperature })),
          borderColor: theme.primary,
          backgroundColor: theme.primary,
          pointRadius: profile.nodes.map((n) => (n.isInterface ? 2.5 : 0)),
          borderWidth: 2,
        },
      ],
    };
    const options = baseOptions(theme, 'Distance from inside surface (mm)', '°C', (v) => `${Math.round(v)}`);
    options.plugins = {
      ...options.plugins,
      legend: { display: false },
      tooltip: {
        ...options.plugins?.tooltip,
        callbacks: {
          title: (items) => `${Math.round(items[0].parsed.x ?? 0)} mm · ${layerAt(profile, components, items[0].dataIndex)}`,
          label: (item) => `${(item.parsed.y ?? 0).toFixed(1)}°C`,
        },
      },
      annotation: {
        annotations: {
          ...layerBands(profile.nodes, components, 'x', theme),
          ...planeLines(profile, 'x', theme),
          dew: {
            type: 'line',
            yMin: dewPoint,
            yMax: dewPoint,
            borderColor: theme.red,
            borderDash: [6, 4],
            borderWidth: 1.5,
          },
        },
      },
    };
    return { data, options };
  }, [profile, components, dewPoint, theme]);

  return (
    <figure className="relative h-60 min-w-0 sm:h-72" role="img" aria-label={temperatureSummary(profile, components, dewPoint)}>
      <Line data={data} options={options} aria-hidden="true" />
    </figure>
  );
}

function PressureChart({
  profile,
  components,
  axis,
  theme,
}: {
  profile: HygrothermalProfile;
  components: WallComponent[];
  axis: Axis;
  theme: ChartTheme;
}) {
  const key = axis === 'sd' ? 'sd' : 'x';
  const { data, options } = useMemo(() => {
    const point = (n: ProfileNode, y: number) => ({ x: n[key], y });
    const data: ChartData<'line', { x: number; y: number }[]> = {
      datasets: [
        {
          label: 'Saturation',
          data: profile.nodes.map((n) => point(n, n.saturationPressure)),
          borderColor: theme.orange,
          backgroundColor: theme.orange,
          pointRadius: 0,
          borderWidth: 2,
        },
        {
          label: 'Actual',
          data: profile.nodes.map((n) => point(n, n.vaporPressure)),
          borderColor: theme.primary,
          backgroundColor: theme.primary,
          pointRadius: 0,
          borderWidth: 2,
        },
      ],
    };
    const options = baseOptions(
      theme,
      axis === 'sd' ? 'Equivalent air layer thickness sd from inside (m)' : 'Distance from inside surface (mm)',
      'Pa',
      (v) => (axis === 'sd' ? (v >= 10 ? `${Math.round(v)}` : v.toFixed(1)) : `${Math.round(v)}`)
    );
    options.plugins = {
      ...options.plugins,
      tooltip: {
        ...options.plugins?.tooltip,
        callbacks: {
          title: (items) => layerAt(profile, components, items[0].dataIndex),
          label: (item) => `${item.dataset.label}: ${Math.round(item.parsed.y ?? 0)} Pa`,
        },
      },
      annotation: {
        annotations: { ...layerBands(profile.nodes, components, key, theme), ...planeLines(profile, key, theme) },
      },
    };
    return { data, options };
  }, [profile, components, axis, key, theme]);

  return (
    <figure className="relative h-60 min-w-0 sm:h-72" role="img" aria-label={pressureSummary(profile, components)}>
      <Line data={data} options={options} aria-hidden="true" />
    </figure>
  );
}

const fmtTemp = (t: number) => `${t.toFixed(1)}°C`;

/** Plain text alternative for the temperature chart */
function temperatureSummary(profile: HygrothermalProfile, components: WallComponent[], dewPoint: number): string {
  const nodes = profile.nodes;
  if (nodes.length < 2) return 'Temperature profile through the wall.';
  const first = nodes[0];
  const last = nodes[nodes.length - 1];
  const parts = [
    `Temperature through the wall falls from ${fmtTemp(first.temperature)} at the inside surface to ${fmtTemp(last.temperature)} at the outside surface, over ${Math.round(last.x)} mm.`,
  ];
  const i = nodes.findIndex((n) => n.temperature < dewPoint);
  if (i > 0) {
    const a = nodes[i - 1];
    const b = nodes[i];
    const f = a.temperature === b.temperature ? 0 : (a.temperature - dewPoint) / (a.temperature - b.temperature);
    const x = a.x + f * (b.x - a.x);
    parts.push(`It drops below the indoor dew point of ${fmtTemp(dewPoint)} about ${Math.round(x)} mm in, within ${layerAt(profile, components, i)}.`);
  } else if (i === 0) {
    parts.push(`The whole wall is below the indoor dew point of ${fmtTemp(dewPoint)}.`);
  } else {
    parts.push(`It stays above the indoor dew point of ${fmtTemp(dewPoint)} throughout.`);
  }
  return parts.join(' ');
}

/** Plain text alternative for the vapour pressure chart */
function pressureSummary(profile: HygrothermalProfile, components: WallComponent[]): string {
  const planes = profile.planes.filter((p) => p.rate > 0);
  if (planes.length === 0) {
    return 'Vapour pressure through the wall stays below saturation everywhere, so no condensation is expected.';
  }
  const where = planes
    .map((p) => {
      const place = profile.nodes[p.nodeIndex]?.isInterface ? 'at the outer face of' : 'within';
      return `${Math.round(p.x)} mm in, ${place} ${layerAt(profile, components, p.nodeIndex)}`;
    })
    .join('; ');
  const count = planes.length === 1 ? 'one plane' : `${planes.length} planes`;
  return `Vapour pressure reaches saturation at ${count}, so moisture condenses there: ${where}.`;
}

function layerAt(profile: HygrothermalProfile, components: WallComponent[], nodeIndex: number): string {
  const layer = profile.nodes[nodeIndex]?.layer ?? -1;
  return layer < 0 ? 'Inside surface' : components[layer]?.material || `Layer ${layer + 1}`;
}

/** #rrggbb → hsl(h s% l% / 1), so withAlpha can be applied */
function hexToHsl(hex: string): string {
  const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(hex.trim());
  if (!m) return 'hsl(215 16% 60% / 1)';
  const [r, g, b] = m.slice(1).map((h) => parseInt(h, 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h *= 60;
  }
  return `hsl(${Math.round(h)} ${Math.round(s * 100)}% ${Math.round(l * 100)}% / 1)`;
}
