export type ResultFlag = 'normal' | 'low' | 'high' | 'critical_low' | 'critical_high';

export type ReferenceRange = {
  low?: number;
  high?: number;
  criticalLow?: number;
  criticalHigh?: number;
};

export function flagResult(value: number, range: ReferenceRange): ResultFlag {
  if (range.criticalLow !== undefined && value <= range.criticalLow) return 'critical_low';
  if (range.criticalHigh !== undefined && value >= range.criticalHigh) return 'critical_high';
  if (range.low !== undefined && value < range.low) return 'low';
  if (range.high !== undefined && value > range.high) return 'high';
  return 'normal';
}
