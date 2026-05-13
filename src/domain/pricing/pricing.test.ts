import { describe, expect, it } from 'vitest';

import { SPECIAL_NBU_CODES } from '@lab/shared/constants';

import { type PricingInput, priceOrder } from './index.js';

function specialActsFixture(): PricingInput['specialActs'] {
  return {
    actoBioquimico: {
      practiceId: 'sa-acto',
      nbuCode: SPECIAL_NBU_CODES.ACTO_BIOQUIMICO,
      units: '1.00',
    },
    urgencia: { practiceId: 'sa-urg', nbuCode: SPECIAL_NBU_CODES.URGENCIA, units: '0.50' },
    abc: { practiceId: 'sa-abc', nbuCode: SPECIAL_NBU_CODES.ABC, units: '1.00' },
    adminA: { practiceId: 'sa-adm-a', nbuCode: SPECIAL_NBU_CODES.ACTO_ADMIN_A, units: '0.50' },
    adminB: { practiceId: 'sa-adm-b', nbuCode: SPECIAL_NBU_CODES.ACTO_ADMIN_B, units: '0.50' },
  };
}

describe('priceOrder', () => {
  it('always injects Acto Bioquímico (660001) exactly once', () => {
    const result = priceOrder({
      lines: [{ practiceId: 'p1', nbuCode: '500001', units: '2.00', isSpecialAct: false }],
      ubValueInsurer: '100.00',
      ubValueParticular: '100.00',
      isUrgent: false,
      insurerRequiresAuthorization: false,
      copayPerLine: new Map(),
      specialActs: specialActsFixture(),
    });

    const codes = result.lines.map((l) => l.nbuCode);
    expect(codes.filter((c) => c === SPECIAL_NBU_CODES.ACTO_BIOQUIMICO)).toHaveLength(1);
    expect(result.lines).toHaveLength(2);
  });

  it('injects Urgencia (661200) when isUrgent', () => {
    const result = priceOrder({
      lines: [{ practiceId: 'p1', nbuCode: '500001', units: '2.00', isSpecialAct: false }],
      ubValueInsurer: '100.00',
      ubValueParticular: '100.00',
      isUrgent: true,
      insurerRequiresAuthorization: false,
      copayPerLine: new Map(),
      specialActs: specialActsFixture(),
    });

    expect(result.lines.some((l) => l.nbuCode === SPECIAL_NBU_CODES.URGENCIA)).toBe(true);
    expect(result.lines).toHaveLength(3); // p1 + acto + urgencia
  });

  it('does NOT inject Urgencia when isUrgent is false', () => {
    const result = priceOrder({
      lines: [{ practiceId: 'p1', nbuCode: '500001', units: '2.00', isSpecialAct: false }],
      ubValueInsurer: '100.00',
      ubValueParticular: '100.00',
      isUrgent: false,
      insurerRequiresAuthorization: false,
      copayPerLine: new Map(),
      specialActs: specialActsFixture(),
    });

    expect(result.lines.some((l) => l.nbuCode === SPECIAL_NBU_CODES.URGENCIA)).toBe(false);
  });

  it('injects ABC (662001) when any line is a special practice', () => {
    const result = priceOrder({
      lines: [{ practiceId: 'p1', nbuCode: '880001', units: '3.00', isSpecialAct: true }],
      ubValueInsurer: '100.00',
      ubValueParticular: '100.00',
      isUrgent: false,
      insurerRequiresAuthorization: false,
      copayPerLine: new Map(),
      specialActs: specialActsFixture(),
    });

    expect(result.lines.some((l) => l.nbuCode === SPECIAL_NBU_CODES.ABC)).toBe(true);
  });

  it('injects an admin act when insurer requires authorization', () => {
    const result = priceOrder({
      lines: [{ practiceId: 'p1', nbuCode: '500001', units: '2.00', isSpecialAct: false }],
      ubValueInsurer: '100.00',
      ubValueParticular: '100.00',
      isUrgent: false,
      insurerRequiresAuthorization: true,
      copayPerLine: new Map(),
      specialActs: specialActsFixture(),
    });

    expect(result.lines.some((l) => l.nbuCode === SPECIAL_NBU_CODES.ACTO_ADMIN_A)).toBe(true);
  });

  it('computes totals correctly with HALF_UP rounding', () => {
    const result = priceOrder({
      lines: [{ practiceId: 'p1', nbuCode: '500001', units: '2.50', isSpecialAct: false }],
      ubValueInsurer: '100.10',
      ubValueParticular: '120.00',
      isUrgent: false,
      insurerRequiresAuthorization: false,
      copayPerLine: new Map(),
      specialActs: specialActsFixture(),
    });

    // p1: 2.50 × 100.10 = 250.25 (insurer) | 2.50 × 120.00 = 300.00 (particular)
    // acto: 1.00 × 100.10 = 100.10 | 1.00 × 120.00 = 120.00
    expect(result.totalInsurer).toBe('350.35');
    expect(result.totalParticular).toBe('420.00');
  });

  it('applies copay per line from the provided map', () => {
    const copay = new Map<string, string>([['p1', '50.00']]);
    const result = priceOrder({
      lines: [{ practiceId: 'p1', nbuCode: '500001', units: '1.00', isSpecialAct: false }],
      ubValueInsurer: '100.00',
      ubValueParticular: '100.00',
      isUrgent: false,
      insurerRequiresAuthorization: false,
      copayPerLine: copay,
      specialActs: specialActsFixture(),
    });

    expect(result.totalPatientCopay).toBe('50.00');
  });

  it('marks injected lines distinctly from requested ones', () => {
    const result = priceOrder({
      lines: [{ practiceId: 'p1', nbuCode: '500001', units: '1.00', isSpecialAct: false }],
      ubValueInsurer: '100.00',
      ubValueParticular: '100.00',
      isUrgent: true,
      insurerRequiresAuthorization: false,
      copayPerLine: new Map(),
      specialActs: specialActsFixture(),
    });

    const requested = result.lines.filter((l) => !l.injected);
    const injected = result.lines.filter((l) => l.injected);
    expect(requested).toHaveLength(1);
    expect(injected).toHaveLength(2); // acto + urgencia
  });
});
