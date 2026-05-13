'use client';

import { useEffect, useState } from 'react';

import { Input } from '@/components/ui/input';
import { cn } from '@/lib/cn';
import { type RangeRule, type ResultFlag, classifyResult } from '@/lib/reference-range';

type Props = {
  defaultValue?: string;
  unit?: string | null;
  rule: RangeRule | null;
  name: string;
};

const FLAG_STYLE: Record<ResultFlag, string> = {
  normal: 'text-[var(--color-success)]',
  low: 'text-[var(--color-warning)]',
  high: 'text-[var(--color-warning)]',
  critical_low: 'font-semibold text-[var(--color-danger)]',
  critical_high: 'font-semibold text-[var(--color-danger)]',
};

const FLAG_LABEL: Record<ResultFlag, string> = {
  normal: 'Normal',
  low: '↓ Bajo',
  high: '↑ Alto',
  critical_low: '‼ Crítico bajo',
  critical_high: '‼ Crítico alto',
};

export function ResultInput({ defaultValue = '', unit, rule, name }: Props) {
  const [value, setValue] = useState(defaultValue);
  const [flag, setFlag] = useState<ResultFlag | null>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: only re-flag on value
  useEffect(() => {
    if (!value.trim() || !rule) {
      setFlag(null);
      return;
    }
    const next = classifyResult(value.replace(',', '.'), rule);
    setFlag(next);
  }, [value]);

  const range = rule
    ? `${rule.band.low ?? '−∞'} – ${rule.band.high ?? '+∞'}${unit ? ` ${unit}` : ''}`
    : null;

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Input
        name={name}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        inputMode="decimal"
        placeholder="—"
        className="tabular max-w-[140px] text-right font-mono"
      />
      {unit && <span className="min-w-[40px] text-[var(--color-fg-muted)] text-xs">{unit}</span>}
      {range && (
        <span className="tabular font-mono text-[var(--color-fg-muted)] text-xs">ref. {range}</span>
      )}
      {flag && <span className={cn('ml-auto text-xs', FLAG_STYLE[flag])}>{FLAG_LABEL[flag]}</span>}
    </div>
  );
}
