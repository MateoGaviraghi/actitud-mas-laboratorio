import { describe, expect, it } from 'vitest';

import { addMoney, multiplyMoney, sumMoney, toDecimal } from './index.js';

describe('money helpers', () => {
  it('refuses JS number as input', () => {
    expect(() => toDecimal(1650.1 as unknown as string)).toThrow(/JS number/);
  });

  it('adds two money strings without precision loss', () => {
    expect(addMoney('1650.10', '0.20')).toBe('1650.30');
  });

  it('multiplies money by a factor with HALF_UP rounding', () => {
    expect(multiplyMoney('100.00', '1.255')).toBe('125.50');
  });

  it('sums an array of money strings', () => {
    expect(sumMoney(['10.00', '20.55', '0.45'])).toBe('31.00');
  });

  it('returns 0.00 for empty array', () => {
    expect(sumMoney([])).toBe('0.00');
  });
});
