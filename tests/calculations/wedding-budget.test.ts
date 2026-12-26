/**
 * WeddingBudgetCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculateWeddingBudget } from '../../src/components/calculators/WeddingBudget/calculations';
import { getDefaultInputs } from '../../src/components/calculators/WeddingBudget/types';

describe('WeddingBudgetCalculator', () => {
  describe('calculateWeddingBudget', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateWeddingBudget(inputs);

      expect(result.currency).toBe('USD');
      expect(result.totalBudget).toBe(30000);
      expect(result.guestCount).toBe(100);
      expect(result.costPerGuest).toBe(300);
      // The Knot 2026 Real Weddings Study: "an average of $292 per guest"
      expect(result.industryAveragePerGuest).toBe(292);
      expect(result.venueAndCatering).toBe(14849);
      expect(result.vendorServices).toBe(6721);
      expect(result.personalTouches).toBe(6930);
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.totalBudget = 0;

      const result = calculateWeddingBudget(inputs);

      expect(result).toBeDefined();
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.totalBudget = 3000000;

      const result = calculateWeddingBudget(inputs);

      expect(result).toBeDefined();
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateWeddingBudget(inputs);
      const result2 = calculateWeddingBudget(inputs);

      expect(result1).toEqual(result2);
    });

    it.each([
      ['USD', 30000, 'moderate'],
      ['EUR', 25000, 'moderate'],
      ['GBP', 20000, 'moderate'],
      ['USD', 35000, 'moderate'],
      ['USD', 40000, 'upscale'],
      ['GBP', 27000, 'moderate'],
      ['USD', 14900, 'budget'],
    ] as const)('puts %s %i for 100 guests in the %s tier', (currency, totalBudget, tier) => {
      const r = calculateWeddingBudget({ ...getDefaultInputs(currency), totalBudget });
      expect(r.budgetTier).toBe(tier);
    });

    it('counts only the per-guest lines as saved when the guest list is cut', () => {
      const r = calculateWeddingBudget({ ...getDefaultInputs(), guestCount: 150 });
      // Catering 42 + stationery 3 + favors 2 = 47 of 109.4 shares: 40.8% of 30,000, one tenth of it
      expect(r.savingsTips[0]).toContain('Cutting 15 guests saves ~$1,224');
    });

    it('gives finite, positive figures for zero guests and a negative budget', () => {
      const none = calculateWeddingBudget({ ...getDefaultInputs(), guestCount: 0 });
      expect(Number.isFinite(none.costPerGuest)).toBe(true);
      const negative = calculateWeddingBudget({ ...getDefaultInputs(), totalBudget: -500 });
      expect(negative.venueAndCatering).toBe(0);
    });
  });
});
