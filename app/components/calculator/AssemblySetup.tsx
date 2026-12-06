'use client'

import { Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { StudWallType } from '@/lib/types/domain';
import { IJOIST_DEPTHS } from '@/lib/constants/studWalls';
import { exampleWalls } from './types';
import type { Region } from '@/lib/calculations/cost';
import { useWallCalculator } from './context/WallCalculatorContext';

export function AssemblySetup() {
  const { loadExampleWall, studWallType, setStudWallType, iJoistDepth, setIJoistDepth, results, region, setRegion } = useWallCalculator();
  const config = results.studWallConfig;

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <Sparkles className="size-3.5" />
          Start from an example
        </p>
        <div className="flex flex-wrap gap-2">
          {exampleWalls.map((example) => (
            <Button key={example.name} variant="secondary" size="sm" onClick={() => loadExampleWall(example)}>
              {example.name}
            </Button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="grid gap-1">
          <label htmlFor="price-region" className="text-xs font-medium text-muted-foreground">
            Prices
          </label>
          <Select value={region ?? 'off'} onValueChange={(v) => setRegion(v === 'off' ? null : (v as Region))}>
            <SelectTrigger id="price-region" className="h-9 w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="PL">Poland (zł)</SelectItem>
              <SelectItem value="US">United States ($)</SelectItem>
              <SelectItem value="off">No prices</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-1">
          <label htmlFor="stud-type" className="text-xs font-medium text-muted-foreground">
            Framing
          </label>
          <Select value={studWallType} onValueChange={(v) => setStudWallType(v as StudWallType)}>
            <SelectTrigger id="stud-type" className="h-9 w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">No studs (homogeneous)</SelectItem>
              <SelectItem value="standard">Timber studs</SelectItem>
              <SelectItem value="i-joist">I-joists</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {studWallType === 'i-joist' && (
          <div className="grid gap-1">
            <label htmlFor="ijoist-depth" className="text-xs font-medium text-muted-foreground">
              I-joist depth
            </label>
            <Select value={String(iJoistDepth)} onValueChange={(v) => setIJoistDepth(Number(v))}>
              <SelectTrigger id="ijoist-depth" className="h-9 w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {IJOIST_DEPTHS.map((d) => (
                  <SelectItem key={d} value={String(d)}>
                    {d} mm
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
        {studWallType !== 'none' && (
          <p className="pb-2 text-xs text-muted-foreground">
            {config.studWidth} mm at {config.studSpacing} mm centres, λ {config.studConductivity} W/mK, timber fraction{' '}
            {Math.round(config.studArea * 100)}%
          </p>
        )}
      </div>
    </div>
  );
}
