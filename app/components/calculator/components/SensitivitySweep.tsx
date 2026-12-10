"use client";

import { useMemo } from "react";
import { Line } from "react-chartjs-2";
import type { ChartData, ChartOptions } from "chart.js";
import { calculateTotalRValue } from "@/lib/calculations/rValue";
import type { WallComponent, StudWallConfig } from "@/lib/types/domain";
import { useChartTheme, withAlpha } from "../useChartTheme";

interface SensitivitySweepProps {
  components: WallComponent[];
  studWallConfig?: StudWallConfig;
}

const MIN_MM = 25;
const MAX_MM = 400;
const STEP_MM = 25;

/**
 * Sweeps the thickest insulation layer and plots the whole-wall U-value, so the
 * point of diminishing returns is easy to see.
 */
export function SensitivitySweep({ components, studWallConfig }: SensitivitySweepProps) {
  const theme = useChartTheme();

  const sweep = useMemo(() => {
    let targetIndex = -1;
    let targetThickness = 0;
    components.forEach((component, index) => {
      if (component.isInsulation && component.conductivity > 0 && component.thickness > targetThickness) {
        targetThickness = component.thickness;
        targetIndex = index;
      }
    });
    if (targetIndex === -1) return null;

    const thicknesses: number[] = [];
    for (let t = MIN_MM; t <= MAX_MM; t += STEP_MM) thicknesses.push(t);

    const uValues = thicknesses.map((thickness) => {
      const variant = components.map((component, index) => (index === targetIndex ? { ...component, thickness } : component));
      const rValue = calculateTotalRValue(variant, studWallConfig, true);
      return rValue > 0 ? 1 / rValue : 0;
    });

    // First step where another 25 mm improves U by less than 0.01 W/m²K
    let kneeThickness: number | null = null;
    for (let i = 1; i < uValues.length; i++) {
      if (uValues[i - 1] - uValues[i] < 0.01) {
        kneeThickness = thicknesses[i - 1];
        break;
      }
    }

    const current = components[targetIndex];
    const currentR = calculateTotalRValue(components, studWallConfig, true);
    return {
      layerName: current.material,
      currentThickness: current.thickness,
      currentU: currentR > 0 ? 1 / currentR : 0,
      thicknesses,
      uValues,
      kneeThickness,
    };
  }, [components, studWallConfig]);

  const chart = useMemo(() => {
    if (!sweep) return null;
    const data: ChartData<"line", { x: number; y: number }[]> = {
      datasets: [
        {
          label: "U-value",
          data: sweep.thicknesses.map((t, i) => ({ x: t, y: sweep.uValues[i] })),
          borderColor: theme.primary,
          backgroundColor: withAlpha(theme.primary, 0.12),
          fill: true,
          tension: 0.3,
          pointRadius: 0,
          borderWidth: 2,
        },
        {
          label: "This wall",
          data: [{ x: sweep.currentThickness, y: sweep.currentU }],
          borderColor: theme.orange,
          backgroundColor: theme.orange,
          pointRadius: 5,
          showLine: false,
        },
      ],
    };
    const options: ChartOptions<"line"> = {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      interaction: { mode: "nearest", axis: "x", intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            title: (items) => `${items[0].parsed.x} mm`,
            label: (item) => `${item.dataset.label}: ${(item.parsed.y ?? 0).toFixed(3)} W/m²K`,
          },
        },
      },
      scales: {
        x: {
          type: "linear",
          min: MIN_MM,
          max: Math.max(MAX_MM, sweep.currentThickness),
          title: { display: true, text: `${sweep.layerName} thickness (mm)`, color: theme.muted },
          grid: { color: theme.grid },
          ticks: { color: theme.muted },
        },
        y: {
          beginAtZero: true,
          title: { display: true, text: "U-value (W/m²K)", color: theme.muted },
          grid: { color: theme.grid },
          ticks: { color: theme.muted },
        },
      },
    };
    return { data, options };
  }, [sweep, theme]);

  if (!sweep || !chart) {
    return (
      <p className="text-sm text-muted-foreground">
        Add an insulation layer to see how its thickness affects the U-value.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <figure
        className="h-56 w-full sm:h-64"
        role="img"
        aria-label={`U-value against ${sweep.layerName} thickness from ${MIN_MM} to ${MAX_MM} mm: ${sweep.uValues[0].toFixed(3)} W/m²K at ${MIN_MM} mm, ${sweep.uValues[sweep.uValues.length - 1].toFixed(3)} W/m²K at ${MAX_MM} mm. This wall has ${sweep.currentThickness} mm, giving ${sweep.currentU.toFixed(3)} W/m²K.`}
      >
        <Line data={chart.data} options={chart.options} aria-hidden="true" />
      </figure>
      <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted-foreground">
        <span>
          Current: <span className="font-medium text-foreground">{sweep.currentThickness} mm</span>
        </span>
        {sweep.kneeThickness !== null && (
          <span>
            Beyond <span className="font-medium text-foreground">{sweep.kneeThickness} mm</span>, each extra 25 mm improves U
            by less than 0.01 W/m²K.
          </span>
        )}
      </div>
    </div>
  );
}
