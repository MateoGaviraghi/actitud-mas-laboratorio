import Decimal from 'decimal.js';

export type ResultFlag = 'normal' | 'low' | 'high' | 'critical_low' | 'critical_high';

export type RangeBand = {
  low: string | null;
  high: string | null;
  criticalLow?: string | null;
  criticalHigh?: string | null;
};

export type RangeRule = {
  sex?: 'F' | 'M' | 'X';
  ageFromYears?: number;
  ageToYears?: number;
  band: RangeBand;
  unit?: string;
};

/** Classify a numeric input string against a rule. */
export function classifyResult(value: string, rule: RangeRule): ResultFlag {
  try {
    const v = new Decimal(value);
    const { band } = rule;
    const low = band.low != null ? new Decimal(band.low) : null;
    const high = band.high != null ? new Decimal(band.high) : null;
    const critLow = band.criticalLow != null ? new Decimal(band.criticalLow) : null;
    const critHigh = band.criticalHigh != null ? new Decimal(band.criticalHigh) : null;

    if (critLow && v.lt(critLow)) return 'critical_low';
    if (critHigh && v.gt(critHigh)) return 'critical_high';
    if (low && v.lt(low)) return 'low';
    if (high && v.gt(high)) return 'high';
    return 'normal';
  } catch {
    return 'normal';
  }
}

export function formatRangeHint(rule: RangeRule | null, fallbackUnit?: string): string | null {
  if (!rule) return null;
  const { low, high } = rule.band;
  const unit = rule.unit ?? fallbackUnit ?? '';
  const lowText = low ?? '−∞';
  const highText = high ?? '+∞';
  return `${lowText} – ${highText}${unit ? ` ${unit}` : ''}`;
}
