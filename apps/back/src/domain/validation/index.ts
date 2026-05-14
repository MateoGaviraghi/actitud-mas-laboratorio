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

/**
 * `reference_value_template` shape stored on `practice.reference_value_template`.
 */
export type ReferenceValueTemplate = {
  rules: RangeRule[];
  unit?: string;
};

export type PatientForRange = {
  sex: 'F' | 'M' | 'X' | null;
  birthDate: Date;
};

function ageInYears(birthDate: Date, at: Date = new Date()): number {
  const diff = at.getTime() - birthDate.getTime();
  const ms = 365.2425 * 24 * 60 * 60 * 1000;
  return Math.floor(diff / ms);
}

/**
 * Pick the most specific rule that matches the patient's sex + age.
 * Score: sex match (+2) + age window (+1). Highest wins.
 */
export function pickRangeRule(
  template: ReferenceValueTemplate | null,
  patient: PatientForRange,
  at: Date = new Date(),
): RangeRule | null {
  if (!template || template.rules.length === 0) return null;
  const age = ageInYears(patient.birthDate, at);

  const scored = template.rules
    .map((r) => {
      const sexMatch = r.sex == null ? true : patient.sex == null ? false : r.sex === patient.sex;
      const ageOk =
        (r.ageFromYears == null || age >= r.ageFromYears) &&
        (r.ageToYears == null || age <= r.ageToYears);
      if (!sexMatch || !ageOk) return null;
      const score = (r.sex ? 2 : 0) + (r.ageFromYears != null || r.ageToYears != null ? 1 : 0);
      return { rule: r, score };
    })
    .filter((x): x is { rule: RangeRule; score: number } => x !== null);

  scored.sort((a, b) => b.score - a.score);
  return scored[0]?.rule ?? null;
}

/** Classify a numeric result against a rule. */
export function classifyResult(value: string, rule: RangeRule): ResultFlag {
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
}

/** Backwards-compatible numeric flag helper used by older callers. */
export function flagResult(
  value: number,
  range: {
    low?: number;
    high?: number;
    criticalLow?: number;
    criticalHigh?: number;
  },
): ResultFlag {
  if (range.criticalLow !== undefined && value <= range.criticalLow) return 'critical_low';
  if (range.criticalHigh !== undefined && value >= range.criticalHigh) return 'critical_high';
  if (range.low !== undefined && value < range.low) return 'low';
  if (range.high !== undefined && value > range.high) return 'high';
  return 'normal';
}
