/**
 * MarginCalculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import {
  calculateMargin,
  formatPercent,
} from '../../src/components/calculators/MarginCalculator/calculations';
import { getDefaultInputs } from '../../src/components/calculators/MarginCalculator/types';

describe('MarginCalculator', () => {
  // [mode, cost, revenue, margin in] -> [cost, revenue, profit, margin, markup]
  it.each([
    ['cost-revenue', 60, 100, 0, [60, 100, 40, 40, 66.67]],
    ['cost-revenue', 120, 100, 0, [120, 100, -20, -20, -16.67]],
    ['cost-margin', 60, 0, 40, [60, 100, 40, 40, 66.67]],
    ['revenue-margin', 0, 100, 40, [60, 100, 40, 40, 66.67]],
    ['revenue-margin', 0, 9.99, 50, [4.99, 9.99, 5, 50, 100]], // cost and profit add up to 9.99
    ['cost-revenue', 0, 50, 0, [0, 50, 50, 100, null]], // no cost: markup has no base
    ['cost-revenue', 50, 0, 0, [50, 0, -50, null, -100]], // no revenue: margin has no base
    ['cost-revenue', 0, 0, 0, [0, 0, 0, null, null]],
  ] as const)(
    '%s with cost %f, revenue %f, margin %f',
    (mode, cost, revenue, marginPercent, out) => {
      const r = calculateMargin({ ...getDefaultInputs(), mode, cost, revenue, marginPercent });
      expect([r.cost, r.revenue, r.grossProfit, r.marginPercent, r.markupPercent]).toEqual(out);
    }
  );

  it('shows n/a and not 0% where there is no base', () => {
    expect(formatPercent(null)).toBe('n/a');
    expect(formatPercent(66.67)).toBe('66.67%');
  });
});
