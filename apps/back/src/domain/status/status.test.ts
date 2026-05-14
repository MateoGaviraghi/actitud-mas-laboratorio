import { describe, expect, it } from 'vitest';

import { canTransition, nextStatuses } from './index.js';

describe('order status FSM', () => {
  it('allows borrador → confirmada', () => {
    expect(canTransition('borrador', 'confirmada')).toBe(true);
  });

  it('forbids skipping states', () => {
    expect(canTransition('borrador', 'emitida')).toBe(false);
  });

  it('any state can transition to anulada except terminal ones', () => {
    expect(canTransition('borrador', 'anulada')).toBe(true);
    expect(canTransition('emitida', 'anulada')).toBe(true);
    expect(canTransition('entregada', 'anulada')).toBe(false);
  });

  it('returns valid next statuses', () => {
    expect(nextStatuses('confirmada')).toEqual(['en_proceso', 'anulada']);
    expect(nextStatuses('entregada')).toEqual([]);
  });
});
