import { describe, expect, it } from 'vitest';
import { formatCurrency, less } from '../../src/lib/regions';

describe('an amount of nothing', () => {
  it.each([
    [formatCurrency(-0, 'GBP'), '£0'],
    [formatCurrency(-0.4, 'USD'), '$0'],
    [formatCurrency(-0.4, 'USD', 2), '-$0.40'],
    [less(formatCurrency(0, 'GBP')), '£0'],
    [less(formatCurrency(1500, 'GBP')), '-£1,500'],
  ])('%s shows as %s, with no minus sign in front of a zero', (shown, expected) => {
    expect(shown).toBe(expected);
  });
});
