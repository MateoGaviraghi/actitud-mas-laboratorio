import Decimal from 'decimal.js';

Decimal.set({
  precision: 28,
  rounding: Decimal.ROUND_HALF_UP,
});

export { Decimal };

const ZERO = new Decimal(0);
const ARS_FORMATTER = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const Money = {
  zero(): Decimal {
    return ZERO;
  },
  of(value: string | Decimal): Decimal {
    if (value instanceof Decimal) return value;
    if (typeof value === 'number') {
      throw new Error('Money values must never originate from JS number. Pass a string.');
    }
    return new Decimal(value);
  },
  add(a: Decimal, b: Decimal): Decimal {
    return a.plus(b).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
  },
  sub(a: Decimal, b: Decimal): Decimal {
    return a.minus(b).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
  },
  mul(a: Decimal, b: Decimal | string): Decimal {
    return a.times(b).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
  },
  sum(values: Decimal[]): Decimal {
    return values.reduce((acc, v) => acc.plus(v), ZERO).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
  },
  toWire(value: Decimal): string {
    return value.toFixed(2);
  },
  toDisplay(value: Decimal | string): string {
    const d = typeof value === 'string' ? new Decimal(value) : value;
    return ARS_FORMATTER.format(d.toNumber());
  },
};
