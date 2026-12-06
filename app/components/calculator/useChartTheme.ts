'use client'

import { useEffect, useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Filler,
  Tooltip,
  Legend,
} from 'chart.js';
import AnnotationPlugin from 'chartjs-plugin-annotation';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Filler, Tooltip, Legend, AnnotationPlugin);

export interface ChartTheme {
  dark: boolean;
  text: string;
  muted: string;
  grid: string;
  primary: string;
  orange: string;
  green: string;
  violet: string;
  red: string;
  card: string;
}

function read(): ChartTheme {
  const style = getComputedStyle(document.documentElement);
  const v = (name: string, alpha = 1) => `hsl(${style.getPropertyValue(name).trim()} / ${alpha})`;
  return {
    dark: document.documentElement.classList.contains('dark'),
    text: v('--foreground'),
    muted: v('--muted-foreground'),
    grid: v('--border', 0.8),
    primary: v('--chart-1'),
    orange: v('--chart-2'),
    green: v('--chart-3'),
    violet: v('--chart-4'),
    red: v('--chart-5'),
    card: v('--card'),
  };
}

/** Theme-aware colours for Chart.js; updates when dark mode is toggled. */
export function useChartTheme(): ChartTheme {
  const [theme, setTheme] = useState<ChartTheme>(read);

  useEffect(() => {
    const observer = new MutationObserver(() => setTheme(read()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    ChartJS.defaults.color = theme.muted;
    ChartJS.defaults.borderColor = theme.grid;
    ChartJS.defaults.font.family = getComputedStyle(document.body).fontFamily;
  }, [theme]);

  return theme;
}

/** Colour with alpha, for any CSS colour that Chart.js accepts in hsl(... / a) form */
export function withAlpha(hsl: string, alpha: number): string {
  return hsl.replace(/\/\s*[\d.]+\)$/, `/ ${alpha})`);
}
