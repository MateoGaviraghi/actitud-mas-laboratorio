import { describe, expect, it } from 'vitest';

import { SPECIAL_ACT_CODES, calculateOrderPricing } from './index';

import type { PricingInput } from './index';

function baseInput(): PricingInput {
  return {
    insurerCode: 'PARTICULAR',
    ubInsurer: '1650.00',
    ubParticular: '1650.00',
    isUrgent: false,
    practices: [],
  };
}

describe('calculateOrderPricing', () => {
  it('always injects Acto Bioquímico (660001)', () => {
    const result = calculateOrderPricing({
      ...baseInput(),
      practices: [
        { practiceId: 1, nbuCode: '500001', name: 'X', units: '2.00', isSpecialAct: false },
      ],
    });
    const codes = result.lines.map((l) => l.nbuCode);
    expect(codes).toContain(SPECIAL_ACT_CODES.ACTO_BIOQUIMICO);
    // 1 user line + 1 special = 2 lines
    expect(result.lines).toHaveLength(2);
  });

  it('injects Urgencia (661200) when isUrgent', () => {
    const result = calculateOrderPricing({
      ...baseInput(),
      isUrgent: true,
      practices: [
        { practiceId: 1, nbuCode: '500001', name: 'X', units: '2.00', isSpecialAct: false },
      ],
    });
    expect(result.lines.some((l) => l.nbuCode === SPECIAL_ACT_CODES.URGENCIA)).toBe(true);
  });

  it('injects ABC (662001) when any practice is special', () => {
    const result = calculateOrderPricing({
      ...baseInput(),
      practices: [
        { practiceId: 1, nbuCode: '880001', name: 'Sobrecarga', units: '3.00', isSpecialAct: true },
      ],
    });
    expect(result.lines.some((l) => l.nbuCode === SPECIAL_ACT_CODES.ABC)).toBe(true);
  });

  it('sums totals correctly with HALF_UP rounding', () => {
    const result = calculateOrderPricing({
      ...baseInput(),
      ubInsurer: '100.10',
      ubParticular: '120.00',
      practices: [
        { practiceId: 1, nbuCode: '500001', name: 'X', units: '2.50', isSpecialAct: false },
      ],
    });
    // user: 2.50 × 100.10 = 250.25 (insurer) | 2.50 × 120.00 = 300.00 (particular)
    // acto: 1.00 × 100.10 = 100.10 (insurer) | 1.00 × 120.00 = 120.00 (particular)
    expect(result.totals.insurer).toBe('350.35');
    expect(result.totals.particular).toBe('420.00');
  });

  it('flags synthetic lines distinctly', () => {
    const result = calculateOrderPricing({
      ...baseInput(),
      isUrgent: true,
      practices: [
        { practiceId: 1, nbuCode: '500001', name: 'X', units: '1.00', isSpecialAct: false },
      ],
    });
    expect(result.lines.filter((l) => !l.synthetic)).toHaveLength(1);
    expect(result.lines.filter((l) => l.synthetic)).toHaveLength(2); // acto + urgencia
  });

  it('applies copay rate when provided', () => {
    const result = calculateOrderPricing({
      ...baseInput(),
      copayRate: '0.20', // 20%
      practices: [
        { practiceId: 1, nbuCode: '500001', name: 'X', units: '1.00', isSpecialAct: false },
      ],
    });
    // user line: insurer = 1650.00 × 0.20 = 330.00 copay
    // acto: insurer = 1650.00 × 0.20 = 330.00 copay
    // total copay = 660.00
    expect(result.totals.patientCopay).toBe('660.00');
  });

  it('returns ub_value_used snapshot', () => {
    const result = calculateOrderPricing({ ...baseInput(), ubInsurer: '1742.50' });
    expect(result.ubValueUsed).toBe('1742.50');
  });
});
