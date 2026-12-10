'use client'

import { MapPin, RotateCcw } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { DEFAULT_CONDITIONS, useWallCalculator, type Conditions } from './context/WallCalculatorContext';
import { NumberField } from './NumberField';

const FIELDS: { key: keyof Conditions; label: string; unit: string; min: number; max: number; step: number }[] = [
  { key: 'insideTemp', label: 'Inside temperature', unit: '°C', min: 5, max: 35, step: 0.5 },
  { key: 'insideRH', label: 'Inside humidity', unit: '%', min: 10, max: 95, step: 1 },
  { key: 'outsideTemp', label: 'Outside temperature', unit: '°C', min: -30, max: 40, step: 0.5 },
  { key: 'outsideRH', label: 'Outside humidity', unit: '%', min: 10, max: 100, step: 1 },
];

export function ConditionsCard() {
  const { conditions, setConditions, results, climate, location } = useWallCalculator();

  const coldest = climate?.monthly?.length
    ? climate.monthly.reduce((a, b) => (b.avgTemp < a.avgTemp ? b : a))
    : null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Design conditions</CardTitle>
        <CardDescription>
          Steady-state conditions for the profile charts. A heated room in winter is the usual worst case.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-5 sm:grid-cols-2">
          {FIELDS.map((f) => (
            <div key={f.key} className="space-y-2">
              <NumberField
                label={f.label}
                showLabel
                unit={f.unit}
                min={f.min}
                max={f.max}
                step={f.step}
                value={conditions[f.key]}
                onCommit={(v) => setConditions({ [f.key]: v })}
              />
              <Slider
                aria-label={f.label}
                getValueText={(v) => `${v} ${f.unit}`}
                min={f.min}
                max={f.max}
                step={f.step}
                value={[conditions[f.key]]}
                onValueChange={([v]) => setConditions({ [f.key]: v })}
              />
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t pt-4 text-sm">
          <span>
            Indoor dew point <span className="font-semibold tabular-nums">{results.dewPoint.toFixed(1)}°C</span>
          </span>
          <div className="ml-auto flex flex-wrap gap-2">
            {coldest && (
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setConditions({
                    outsideTemp: Math.round(coldest.avgTemp * 10) / 10,
                    outsideRH: Math.round(coldest.avgHumidity),
                  })
                }
                title={location?.displayName}
              >
                <MapPin className="size-4" />
                Use coldest month at location
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={() => setConditions(DEFAULT_CONDITIONS)}>
              <RotateCcw className="size-4" />
              Reset
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
