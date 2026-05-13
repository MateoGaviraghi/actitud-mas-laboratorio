import { type MoneyString, multiplyMoney, sumMoney } from '../money/index.js';

export type PricingLine = {
  practiceId: string;
  units: string;
  ubValueInsurer: string;
  ubValueParticular: string;
};

export type PricingResult = {
  pricePerLine: Array<{
    practiceId: string;
    priceParticular: MoneyString;
    priceInsurer: MoneyString;
  }>;
  totalParticular: MoneyString;
  totalInsurer: MoneyString;
};

export function priceLines(lines: readonly PricingLine[]): PricingResult {
  const pricePerLine = lines.map((line) => ({
    practiceId: line.practiceId,
    priceParticular: multiplyMoney(line.units, line.ubValueParticular),
    priceInsurer: multiplyMoney(line.units, line.ubValueInsurer),
  }));

  return {
    pricePerLine,
    totalParticular: sumMoney(pricePerLine.map((l) => l.priceParticular)),
    totalInsurer: sumMoney(pricePerLine.map((l) => l.priceInsurer)),
  };
}
