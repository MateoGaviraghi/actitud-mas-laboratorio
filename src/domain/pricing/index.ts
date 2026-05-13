import Decimal from 'decimal.js';

import { addMoney, type MoneyString, multiplyMoney, sumMoney, toMoneyString, ZERO } from '../money';

export const SPECIAL_ACT_CODES = {
  ACTO_BIOQUIMICO: '660001',
  URGENCIA: '661200',
  ABC: '662001',
} as const;

export type PriceablePractice = {
  /** Catalog id; null for synthetic special-act rows. */
  practiceId: number | null;
  nbuCode: string;
  name: string;
  /** UB count as a decimal string ("2.00"). */
  units: string;
  /** TRUE for sobrecarga / inhibición / estímulo. Drives 662001 injection. */
  isSpecialAct: boolean;
};

export type PricingInput = {
  insurerCode: string;
  /** Resolved UB for the insurer at order_date (decimal string). */
  ubInsurer: string;
  /** Resolved UB for Particular (decimal string). */
  ubParticular: string;
  /** Patient copay rate, 0..1. Defaults to 0 (GAP-03). */
  copayRate?: string;
  isUrgent: boolean;
  practices: PriceablePractice[];
};

export type PricedLine = {
  practiceId: number | null;
  nbuCode: string;
  name: string;
  units: string;
  /** UB value used for the insurer at order_date (snapshot). */
  ubValue: MoneyString;
  priceParticular: MoneyString;
  priceInsurer: MoneyString;
  patientCopay: MoneyString;
  /** TRUE for engine-injected rows (660001/661200/662001). */
  synthetic: boolean;
};

export type PricingOutput = {
  lines: PricedLine[];
  totals: {
    particular: MoneyString;
    insurer: MoneyString;
    patientCopay: MoneyString;
  };
  ubValueUsed: MoneyString;
};

function buildSpecialActLines({
  isUrgent,
  practices,
}: {
  isUrgent: boolean;
  practices: PriceablePractice[];
}): PriceablePractice[] {
  const lines: PriceablePractice[] = [];

  lines.push({
    practiceId: null,
    nbuCode: SPECIAL_ACT_CODES.ACTO_BIOQUIMICO,
    name: 'Acto bioquímico',
    units: '1.00',
    isSpecialAct: false,
  });

  if (isUrgent) {
    lines.push({
      practiceId: null,
      nbuCode: SPECIAL_ACT_CODES.URGENCIA,
      name: 'Urgencia',
      units: '0.50',
      isSpecialAct: false,
    });
  }

  const hasSpecialAct = practices.some((p) => p.isSpecialAct);
  if (hasSpecialAct) {
    lines.push({
      practiceId: null,
      nbuCode: SPECIAL_ACT_CODES.ABC,
      name: 'Acto bioquímico complementario (ABC)',
      units: '1.00',
      isSpecialAct: false,
    });
  }

  return lines;
}

function computeCopay(priceInsurer: string, copayRate?: string): MoneyString {
  if (!copayRate) return ZERO;
  const rate = new Decimal(copayRate);
  if (rate.lte(0)) return ZERO;
  return multiplyMoney(priceInsurer, copayRate);
}

/**
 * Pure NBU pricing engine. No DB, no IO.
 *
 * Algorithm (per docs/04-DATA-MODEL.md):
 *   1. For each user-selected practice:
 *        priceParticular = units × ubParticular
 *        priceInsurer    = units × ubInsurer
 *        patientCopay    = computeCopay(insurer, line)
 *   2. Append synthetic special-act lines:
 *        660001 Acto Bioquímico    (always, 1.00 UB)
 *        661200 Urgencia           (if isUrgent, 0.50 UB)
 *        662001 ABC               (if any practice.isSpecialAct, 1.00 UB)
 *   3. Sum totals. All math via decimal.js with ROUND_HALF_UP @ 2 decimals.
 *
 * Snapshot fields (`nbuCode`, `name`, `units`, `ubValue`) are persisted on
 * `order_practice` so historical orders reproduce after catalog/UB updates.
 */
export function calculateOrderPricing(input: PricingInput): PricingOutput {
  const { ubInsurer, ubParticular, copayRate, isUrgent, practices } = input;

  const specialLines = buildSpecialActLines({ isUrgent, practices });

  const allInputs: Array<{ practice: PriceablePractice; synthetic: boolean }> = [
    ...practices.map((p) => ({ practice: p, synthetic: false })),
    ...specialLines.map((p) => ({ practice: p, synthetic: true })),
  ];

  const lines: PricedLine[] = allInputs.map(({ practice, synthetic }) => {
    const priceParticular = multiplyMoney(practice.units, ubParticular);
    const priceInsurer = multiplyMoney(practice.units, ubInsurer);
    const patientCopay = computeCopay(priceInsurer, copayRate);

    return {
      practiceId: practice.practiceId,
      nbuCode: practice.nbuCode,
      name: practice.name,
      units: practice.units,
      ubValue: toMoneyString(new Decimal(ubInsurer)),
      priceParticular,
      priceInsurer,
      patientCopay,
      synthetic,
    };
  });

  const totals = {
    particular: sumMoney(lines.map((l) => l.priceParticular)),
    insurer: sumMoney(lines.map((l) => l.priceInsurer)),
    patientCopay: lines.reduce<MoneyString>(
      (acc, l) => addMoney(acc, l.patientCopay) as MoneyString,
      ZERO,
    ),
  };

  return {
    lines,
    totals,
    ubValueUsed: toMoneyString(new Decimal(ubInsurer)),
  };
}
