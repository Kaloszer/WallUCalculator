'use client'

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { gradeFor, type Grade } from '@/lib/calculations/upgrades';

const GRADE_STYLE: Record<Grade['grade'], string> = {
  'A+': 'bg-emerald-600 text-white',
  A: 'bg-emerald-500 text-white',
  B: 'bg-lime-500 text-white',
  C: 'bg-yellow-400 text-yellow-950',
  D: 'bg-amber-500 text-white',
  E: 'bg-orange-600 text-white',
  F: 'bg-red-600 text-white',
};

export function gradeStyle(grade: Grade['grade']) {
  return GRADE_STYLE[grade];
}

/** Eases a number towards its target so changes are visible rather than instant */
function useAnimatedNumber(target: number, duration = 450) {
  const [shown, setShown] = useState(target);
  const fromRef = useRef(target);

  useEffect(() => {
    const from = fromRef.current;
    if (from === target) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      fromRef.current = target;
      const id = requestAnimationFrame(() => setShown(target));
      return () => cancelAnimationFrame(id);
    }
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const value = from + (target - from) * eased;
      fromRef.current = value;
      setShown(value);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);

  return shown;
}

/**
 * Letter grade, U-value and how far it is to the next grade. When the U-value
 * changes, a small chip shows by how much and whether that was an improvement.
 */
export function GradeBadge({ uValue, hasLayers }: { uValue: number; hasLayers: boolean }) {
  const shown = useAnimatedNumber(hasLayers ? uValue : 0);
  const { current, next, progress } = gradeFor(uValue);

  // Track changes during render (no effect needed): remember the last value and the step
  const [last, setLast] = useState({ u: uValue, delta: 0, key: 0 });
  if (last.u !== uValue) {
    const delta = hasLayers && last.u > 0 ? uValue - last.u : 0;
    setLast({ u: uValue, delta, key: last.key + 1 });
  }

  if (!hasLayers) {
    return (
      <div className="flex items-center gap-4">
        <div className="flex size-16 shrink-0 items-center justify-center rounded-2xl border-2 border-dashed text-2xl font-bold text-muted-foreground">
          ?
        </div>
        <p className="text-sm text-muted-foreground">Add layers to see how this wall scores.</p>
      </div>
    );
  }

  const better = last.delta < -0.0005;
  const worse = last.delta > 0.0005;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-4">
        <div
          key={current.grade}
          className={cn(
            'pop-in flex size-16 shrink-0 items-center justify-center rounded-2xl text-3xl font-bold shadow-md',
            GRADE_STYLE[current.grade]
          )}
          aria-label={`Grade ${current.grade}`}
        >
          {current.grade}
        </div>
        <div className="min-w-0">
          <p className="text-sm font-medium">{current.label}</p>
          <div className="flex items-baseline gap-1.5">
            <span className="text-3xl font-semibold tracking-tight tabular-nums">{shown.toFixed(3)}</span>
            <span className="text-xs text-muted-foreground">W/m²K</span>
          </div>
          <div className="relative h-5">
            {(better || worse) && (
              <span
                key={last.key}
                className={cn(
                  'float-up absolute left-0 top-0 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums',
                  better ? 'bg-success/15 text-success' : 'bg-destructive/15 text-destructive'
                )}
              >
                {better ? '▼' : '▲'} {Math.abs(last.delta).toFixed(3)} {better ? 'better' : 'worse'}
              </span>
            )}
          </div>
        </div>
      </div>

      {next ? (
        <div className="space-y-1">
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div
              className={cn('h-full rounded-full transition-[width] duration-500 ease-out', GRADE_STYLE[next.grade])}
              style={{ width: `${Math.max(4, progress * 100)}%` }}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            {(uValue - next.max).toFixed(3)} W/m²K to go for <span className="font-semibold text-foreground">{next.grade}</span> (
            {next.label.toLowerCase()})
          </p>
        </div>
      ) : (
        <p className="text-xs font-medium text-success">Top grade.</p>
      )}
    </div>
  );
}

/** Compact score bar pinned to the bottom of small screens, where the results panel is out of view */
export function MobileScoreBar({ uValue, hasLayers, condensing }: { uValue: number; hasLayers: boolean; condensing: boolean }) {
  const shown = useAnimatedNumber(hasLayers ? uValue : 0);
  if (!hasLayers) return null;
  const { current } = gradeFor(uValue);
  return (
    <div className="fixed inset-x-3 bottom-3 z-40 flex items-center gap-3 rounded-xl border bg-popover/95 px-3 py-2 shadow-lg backdrop-blur lg:hidden">
      <span
        key={current.grade}
        className={cn('pop-in flex size-9 items-center justify-center rounded-lg text-lg font-bold', GRADE_STYLE[current.grade])}
        aria-label={`Grade ${current.grade}`}
      >
        {current.grade}
      </span>
      <span className="text-sm">
        <span className="text-xs text-muted-foreground">U </span>
        <span className="font-semibold tabular-nums">{shown.toFixed(3)}</span> <span className="text-xs text-muted-foreground">W/m²K</span>
      </span>
      <span className={cn('ml-auto text-xs font-medium', condensing ? 'text-destructive' : 'text-success')}>
        {condensing ? 'Condensation risk' : 'No condensation'}
      </span>
    </div>
  );
}
