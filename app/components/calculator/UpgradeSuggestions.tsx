'use client'

import { useMemo, useState } from 'react';
import { ArrowRight, Droplets, Flame, Sparkles, Undo2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { gradeFor, suggestUpgrades, type Upgrade } from '@/lib/calculations/upgrades';
import { useWallCalculator } from './context/WallCalculatorContext';
import { gradeStyle } from './GradeBadge';
import { formatMoney, wallCost, type Region } from '@/lib/calculations/cost';

/**
 * Concrete changes that would make this wall better, each one already calculated.
 * Apply swaps the layers in; undo puts them back.
 */
export function UpgradeSuggestions() {
  const { components, results, conditions, setLayers, undo, canUndo, region } = useWallCalculator();
  // "pending" until the applied layers arrive, then "shown" until the next edit
  const [applied, setApplied] = useState<"pending" | "shown" | null>(null);
  const [seen, setSeen] = useState(components);
  if (seen !== components) {
    setSeen(components);
    setApplied(applied === "pending" ? "shown" : null);
  }

  const upgrades = useMemo(
    () => (results.hasLayers ? suggestUpgrades(components, results.studWallConfig, conditions) : []),
    [components, results.hasLayers, results.studWallConfig, conditions]
  );

  if (!results.hasLayers) return null;

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5">
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="size-4 text-primary" />
            Ways to improve this wall
          </CardTitle>
          <CardDescription>Each one is worked out for your wall at the current conditions. Try one, undo if you don&apos;t like it.</CardDescription>
        </div>
        {applied === "shown" && canUndo && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              undo();
              setApplied(null);
            }}
          >
            <Undo2 className="size-4" />
            Undo that
          </Button>
        )}
      </CardHeader>
      <CardContent>
        {upgrades.length === 0 ? (
          <p className="rounded-lg bg-success/10 px-4 py-3 text-sm text-success">
            Nothing obvious left to fix. The wall is dry and simple changes would not lower the U-value much.
          </p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {upgrades.map((u) => (
              <UpgradeCard
                key={u.id}
                upgrade={u}
                region={region}
                onApply={() => {
                  setLayers(u.layers);
                  setApplied("pending");
                }}
              />
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function UpgradeCard({ upgrade, region, onApply }: { upgrade: Upgrade; region: Region | null; onApply: () => void }) {
  const { components: current } = useWallCalculator();
  const { before, after, kind } = upgrade;
  const gBefore = gradeFor(before.uValue).current;
  const gAfter = gradeFor(after.uValue).current;
  const dU = after.uValue - before.uValue;
  const moisture = kind === 'moisture';
  const Icon = moisture ? Droplets : Flame;
  let extraCost: number | null = null;
  if (region) {
    const before = wallCost(current, region);
    const after = wallCost(upgrade.layers, region);
    // Only show a number when every changed layer could be priced
    if (after.unpriced <= before.unpriced) extraCost = after.total - before.total;
  }

  return (
    <li
      className={cn(
        'group flex flex-col gap-3 rounded-xl border bg-card p-4 transition-all hover:-translate-y-0.5 hover:shadow-md',
        moisture ? 'border-sky-500/40' : 'hover:border-primary/40'
      )}
    >
      <div className="flex items-start gap-3">
        <span
          className={cn(
            'flex size-9 shrink-0 items-center justify-center rounded-lg',
            moisture ? 'bg-sky-500/15 text-sky-600 dark:text-sky-400' : 'bg-orange-500/15 text-orange-600 dark:text-orange-400'
          )}
        >
          <Icon className="size-4" />
        </span>
        <div className="min-w-0 space-y-1">
          <p className="text-sm font-medium leading-snug">{upgrade.title}</p>
          <p className="text-xs text-muted-foreground">{upgrade.detail}</p>
        </div>
      </div>

      <div className="mt-auto flex flex-wrap items-center gap-2 text-xs">
        {moisture && (
          <span className="rounded-full bg-success/15 px-2 py-0.5 font-medium text-success">
            {after.condensation === 0
              ? 'Stops condensation'
              : `Condensation ${before.condensation.toFixed(1)} → ${after.condensation.toFixed(1)} g/m²/day`}
          </span>
        )}
        {Math.abs(dU) >= 0.001 && (
          <span
            className={cn(
              'rounded-full px-2 py-0.5 font-medium tabular-nums',
              dU < 0 ? 'bg-success/15 text-success' : 'bg-muted text-muted-foreground'
            )}
          >
            U {dU < 0 ? '−' : '+'}
            {Math.abs(dU).toFixed(3)}
          </span>
        )}
        {gBefore.grade !== gAfter.grade && (
          <span className="flex items-center gap-1">
            <GradeChip grade={gBefore.grade} />
            <ArrowRight className="size-3 text-muted-foreground" />
            <GradeChip grade={gAfter.grade} />
          </span>
        )}
        {region && extraCost !== null && Math.abs(extraCost) >= 0.5 && (
          <span className="rounded-full bg-muted px-2 py-0.5 font-medium tabular-nums text-muted-foreground" title="Material cost per m² of wall, retail">
            {extraCost > 0 ? '+' : '−'}
            {formatMoney(Math.abs(extraCost), region)}/m²
          </span>
        )}
        <Button size="sm" className="ml-auto h-7 pointer-coarse:h-10" onClick={onApply}>
          Apply
        </Button>
      </div>
    </li>
  );
}

function GradeChip({ grade }: { grade: Parameters<typeof gradeStyle>[0] }) {
  return <span className={cn('inline-flex h-5 min-w-5 items-center justify-center rounded px-1 text-[11px] font-bold', gradeStyle(grade))}>{grade}</span>;
}
