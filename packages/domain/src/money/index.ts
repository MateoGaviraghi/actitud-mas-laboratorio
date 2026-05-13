import Decimal from 'decimal.js';

Decimal.set({ rounding: Decimal.ROUND_HALF_UP, precision: 30 });

export type MoneyString = string & { __brand: 'MoneyString' };

export function toDecimal(value: string | number | Decimal): Decimal {
  if (value instanceof Decimal) return value;
  if (typeof value === 'number') {
    throw new Error('Money values must never originate from JS number. Pass a string.');
  }
  return new Decimal(value);
}

export function toMoneyString(value: Decimal): MoneyString {
  return value.toFixed(2) as MoneyString;
}

export function addMoney(a: string, b: string): MoneyString {
  return toMoneyString(toDecimal(a).plus(toDecimal(b)));
}

export function multiplyMoney(amount: string, factor: string): MoneyString {
  return toMoneyString(toDecimal(amount).times(toDecimal(factor)));
}

export function sumMoney(values: readonly string[]): MoneyString {
  return toMoneyString(values.reduce((acc, v) => acc.plus(toDecimal(v)), new Decimal(0)));
}

export const ZERO = '0.00' as MoneyString;
