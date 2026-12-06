'use client'

import { AlertTriangle, CheckCircle2, Droplets, ThermometerSnowflake } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { condensingLayers } from '@/lib/calculations/hygrothermal';
import { useWallCalculator } from './context/WallCalculatorContext';
import { WallCrossSection } from './WallCrossSection';

const RATINGS = [
  { max: 0.12, label: 'Passive house level', tone: 'text-success' },
  { max: 0.18, label: 'Very good', tone: 'text-success' },
  { max: 0.25, label: 'Good', tone: 'text-success' },
  { max: 0.35, label: 'Fair', tone: 'text-warning' },
  { max: 0.6, label: 'Poor', tone: 'text-warning' },
  { max: Infinity, label: 'Very poor', tone: 'text-destructive' },
];

export function uValueRating(u: number) {
  return RATINGS.find((r) => u <= r.max) ?? RATINGS[RATINGS.length - 1];
}

export function ResultsPanel({ onOpenAnalysis }: { onOpenAnalysis: () => void }) {
  const { results, components, conditions, studWallType } = useWallCalculator();
  const { uValue, totalR, thickness, profile, hasLayers } = results;
  const rating = uValueRating(uValue);
  const wetLayers = condensingLayers(profile);
  const ratePerDay = profile.planes.filter((p) => p.rate > 0).reduce((s, p) => s + p.rate, 0) * 86400 * 1000;
  const mouldRisk = profile.surfaceRH >= 80;

  return (
    <Card className="gap-4 overflow-hidden py-0">
      <CardHeader className="border-b bg-muted/40 py-4">
        <CardTitle className="text-sm font-medium text-muted-foreground">U-value</CardTitle>
        <div className="flex items-baseline gap-2">
          <span className="text-4xl font-semibold tracking-tight tabular-nums">{hasLayers ? uValue.toFixed(3) : '–'}</span>
          <span className="text-sm text-muted-foreground">W/m²K</span>
        </div>
        {hasLayers && <p className={cn('text-sm font-medium', rating.tone)}>{rating.label}</p>}
      </CardHeader>

      <CardContent className="space-y-5 pb-5">
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-muted-foreground">Total R</dt>
            <dd className="font-medium tabular-nums">{hasLayers ? `${totalR.toFixed(2)} m²K/W` : '–'}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Thickness</dt>
            <dd className="font-medium tabular-nums">{thickness > 0 ? `${Math.round(thickness)} mm` : '–'}</dd>
          </div>
        </dl>

        <WallCrossSection components={components} />

        {studWallType !== 'none' && !components.some((c) => c.hasStuds) && hasLayers && (
          <p className="rounded-md bg-warning/10 px-3 py-2 text-xs text-warning">
            Studs are on, but no layer holds them. Use the stud button on the insulation layer they run through.
          </p>
        )}

        {hasLayers && (
          <div className="space-y-2 border-t pt-4">
            <p className="text-xs text-muted-foreground">
              Moisture at {conditions.insideTemp}°C / {conditions.insideRH}% inside, {conditions.outsideTemp}°C /{' '}
              {conditions.outsideRH}% outside
            </p>
            {wetLayers.length > 0 ? (
              <Status tone="bad" icon={Droplets}>
                Condensation in {wetLayers.map((i) => components[i]?.material || `layer ${i + 1}`).join(', ')} (
                {ratePerDay.toFixed(1)} g/m² per day)
              </Status>
            ) : (
              <Status tone="good" icon={CheckCircle2}>
                No interstitial condensation
              </Status>
            )}
            {mouldRisk ? (
              <Status tone="bad" icon={AlertTriangle}>
                Inside surface reaches {Math.round(profile.surfaceRH)}% RH: mould risk
              </Status>
            ) : (
              <Status tone="good" icon={ThermometerSnowflake}>
                Inside surface {profile.surfaceTemperature.toFixed(1)}°C, {Math.round(profile.surfaceRH)}% RH
              </Status>
            )}
            <Button variant="link" className="h-auto p-0 text-xs" onClick={onOpenAnalysis}>
              Change conditions or see the yearly check
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function Status({
  tone,
  icon: Icon,
  children,
}: {
  tone: 'good' | 'bad';
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}) {
  return (
    <p className={cn('flex items-start gap-2 text-sm', tone === 'good' ? 'text-success' : 'text-destructive')}>
      <Icon className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </p>
  );
}
