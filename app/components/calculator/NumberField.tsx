'use client'

import { useId, useState } from 'react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

interface NumberFieldProps {
  value: number;
  onCommit: (value: number) => void;
  label: string;
  /** Show the label visually (otherwise it is only for screen readers) */
  showLabel?: boolean;
  unit?: string;
  min?: number;
  max?: number;
  step?: number | 'any';
  className?: string;
  inputClassName?: string;
  /** Mark the field as invalid even when the text parses, e.g. a 0 mm layer */
  warn?: boolean;
  title?: string;
}

/**
 * Number input that lets the user clear and retype freely. Valid numbers are
 * committed as they are typed; the text goes back to the stored value on blur.
 */
export function NumberField({
  value,
  onCommit,
  label,
  showLabel = false,
  unit,
  min,
  max,
  step = 'any',
  className,
  inputClassName,
  warn,
  title,
}: NumberFieldProps) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? (Number.isFinite(value) ? String(value) : '');

  const parse = (text: string) => {
    const n = Number(text.replace(',', '.'));
    if (text.trim() === '' || !Number.isFinite(n)) return null;
    if (min !== undefined && n < min) return null;
    if (max !== undefined && n > max) return null;
    return n;
  };
  const invalid = (draft !== null && parse(draft) === null) || !!warn;

  return (
    <div className={cn('grid gap-1', className)}>
      <label htmlFor={id} className={showLabel ? 'text-xs font-medium text-muted-foreground' : 'sr-only'}>
        {label}
      </label>
      <div className="relative">
        <Input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={shown}
          title={title}
          aria-invalid={invalid || undefined}
          className={cn('h-9 pr-9 tabular-nums', !unit && 'pr-3', inputClassName)}
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => {
            setDraft(e.target.value);
            const n = parse(e.target.value);
            if (n !== null) onCommit(n);
          }}
          onBlur={() => setDraft(null)}
          onKeyDown={(e) => {
            if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
            e.preventDefault();
            const delta = (typeof step === 'number' ? step : 1) * (e.shiftKey ? 10 : 1) * (e.key === 'ArrowUp' ? 1 : -1);
            let next = Math.round((value + delta) * 1000) / 1000;
            if (min !== undefined) next = Math.max(min, next);
            if (max !== undefined) next = Math.min(max, next);
            setDraft(null);
            onCommit(next);
          }}
        />
        {unit && (
          <span className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-xs text-muted-foreground">
            {unit}
          </span>
        )}
      </div>
    </div>
  );
}
