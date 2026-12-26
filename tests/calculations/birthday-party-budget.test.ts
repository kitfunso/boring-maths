/**
 * BirthdayPartyBudgetCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculateBirthdayPartyBudget } from '../../src/components/calculators/BirthdayPartyBudget/calculations';
import {
  cakeServingsFor,
  DECORATION_COSTS,
  ENTERTAINMENT_COSTS,
  getDefaultInputs,
} from '../../src/components/calculators/BirthdayPartyBudget/types';

describe('BirthdayPartyBudgetCalculator', () => {
  describe('calculateBirthdayPartyBudget', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateBirthdayPartyBudget(inputs);

      expect(result.currency).toBe('USD');
      expect(result.totalBudget).toBe(649);
      expect(result.costPerChild).toBe(54);
      expect(result.venueTotal).toBe(0);
      expect(result.foodTotal).toBe(244);
      expect(result.decorationsTotal).toBe(110);
      expect(result.entertainmentTotal).toBe(150);
      expect(result.goodyBagsTotal).toBe(120);
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.numberOfKids = 0;

      const result = calculateBirthdayPartyBudget(inputs);

      expect(result).toBeDefined();
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.numberOfKids = 1200;

      const result = calculateBirthdayPartyBudget(inputs);

      expect(result).toBeDefined();
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateBirthdayPartyBudget(inputs);
      const result2 = calculateBirthdayPartyBudget(inputs);

      expect(result1).toEqual(result2);
    });

    it('starts a simple party without paid entertainment and an elaborate one with it', () => {
      const cost = (style: 'simple' | 'themed' | 'elaborate') =>
        DECORATION_COSTS.USD[style] + ENTERTAINMENT_COSTS.USD[style];
      expect(ENTERTAINMENT_COSTS.USD.simple).toBe(0);
      expect(cost('simple')).toBeLessThan(cost('themed'));
      expect(cost('themed')).toBeLessThan(cost('elaborate'));
    });

    it.each([
      [4, 8],
      [12, 16],
      [15, 20],
      [30, 36],
      [100, 40],
    ])('orders cake for %i kids: %i servings', (kids, servings) => {
      expect(cakeServingsFor(kids)).toBe(servings);
    });

    it.each([0, -3])('gives finite figures for %i kids', (numberOfKids) => {
      const r = calculateBirthdayPartyBudget({ ...getDefaultInputs(), numberOfKids });
      expect(r.costPerChild).toBe(0);
      expect(r.goodyBagsTotal).toBe(0);
      expect(JSON.stringify(r)).not.toContain('null'); // NaN and Infinity become null in JSON
    });
  });
});
