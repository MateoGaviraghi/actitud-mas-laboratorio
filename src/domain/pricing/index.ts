import { SPECIAL_NBU_CODES } from '@lab/shared/constants';

import { type MoneyString, ZERO, addMoney, multiplyMoney, sumMoney } from '../money/index.js';

export type PracticeForPricing = {
  practiceId: string;
  nbuCode: string;
  units: string; // numeric as string
  isSpecialAct: boolean;
};

export type SpecialActDefinition = {
  practiceId: string;
  nbuCode: string;
  units: string;
};

export type PricingInput = {
  /** Practices requested on the order, in their original order. */
  lines: readonly PracticeForPricing[];
  /** UB value of the insurer at order_date. */
  ubValueInsurer: string;
  /** UB value of `Particular` at order_date — used for the always-on private price. */
  ubValueParticular: string;
  /** True if the order is flagged as urgent → adds 661200. */
  isUrgent: boolean;
  /** True if the insurer requires authorization → adds 662002 or 662003. */
  insurerRequiresAuthorization: boolean;
  /** Per-line copay computed by the insurer's copay rule. Default 0 in V1. */
  copayPerLine: ReadonlyMap<string, string>;
  /** Lookup function for the special-act metadata (returns the unit count). */
  specialActs: {
    actoBioquimico: SpecialActDefinition;
    urgencia: SpecialActDefinition;
    abc: SpecialActDefinition;
    adminA: SpecialActDefinition; // 662002
    adminB: SpecialActDefinition; // 662003
  };
};

export type PricedLine = {
  practiceId: string;
  nbuCode: string;
  units: string;
  ubValueSnapshot: string;
  priceParticular: MoneyString;
  priceInsurer: MoneyString;
  patientCopay: MoneyString;
  /**
   * True if this line was injected by the pricing engine (Acto Bioquímico,
   * Urgencia, ABC, Admin acts) rather than originally requested.
   */
  injected: boolean;
};

export type PricingResult = {
  lines: PricedLine[];
  totalParticular: MoneyString;
  totalInsurer: MoneyString;
  totalPatientCopay: MoneyString;
};

function priceOne(
  def: PracticeForPricing | SpecialActDefinition,
  ubInsurer: string,
  ubParticular: string,
  copayPerLine: ReadonlyMap<string, string>,
  injected: boolean,
): PricedLine {
  const practiceId = def.practiceId;
  const priceParticular = multiplyMoney(def.units, ubParticular);
  const priceInsurer = multiplyMoney(def.units, ubInsurer);
  const patientCopay = (copayPerLine.get(practiceId) ?? ZERO) as MoneyString;
  return {
    practiceId,
    nbuCode: def.nbuCode,
    units: def.units,
    ubValueSnapshot: ubInsurer,
    priceParticular,
    priceInsurer,
    patientCopay,
    injected,
  };
}

/**
 * Compute the full set of priced lines for an order, including injected
 * special acts (Acto Bioquímico, Urgencia, ABC, Admin acts).
 *
 * Caller is responsible for ensuring the insurer and `Particular` UB lookups
 * happened at `order_date` (time-ranged in `ub_value`).
 */
export function priceOrder(input: PricingInput): PricingResult {
  const { lines, ubValueInsurer, ubValueParticular, copayPerLine, specialActs } = input;

  const priced: PricedLine[] = lines.map((l) =>
    priceOne(l, ubValueInsurer, ubValueParticular, copayPerLine, false),
  );

  // Acto Bioquímico (660001) — always, exactly one per order.
  if (specialActs.actoBioquimico.nbuCode === SPECIAL_NBU_CODES.ACTO_BIOQUIMICO) {
    priced.push(
      priceOne(specialActs.actoBioquimico, ubValueInsurer, ubValueParticular, copayPerLine, true),
    );
  }

  if (input.isUrgent) {
    priced.push(
      priceOne(specialActs.urgencia, ubValueInsurer, ubValueParticular, copayPerLine, true),
    );
  }

  // ABC (662001) — present if any requested practice is a special act.
  const hasSpecialPractice = lines.some((l) => l.isSpecialAct);
  if (hasSpecialPractice) {
    priced.push(priceOne(specialActs.abc, ubValueInsurer, ubValueParticular, copayPerLine, true));
  }

  if (input.insurerRequiresAuthorization) {
    // V1: pick adminA (662002) by default. The lab adjusts if the insurer
    // wants 662003 instead. Per-insurer config will land when GAP-03 closes.
    priced.push(
      priceOne(specialActs.adminA, ubValueInsurer, ubValueParticular, copayPerLine, true),
    );
  }

  const totalParticular = sumMoney(priced.map((l) => l.priceParticular));
  const totalInsurer = sumMoney(priced.map((l) => l.priceInsurer));
  const totalPatientCopay = priced.reduce<MoneyString>(
    (acc, l) => addMoney(acc, l.patientCopay) as MoneyString,
    ZERO,
  );

  return { lines: priced, totalParticular, totalInsurer, totalPatientCopay };
}
