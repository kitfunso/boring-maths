/**
 * DiscountCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import {
  calculateDiscount,
  calculateDiscountScenarios,
  findImpossibleInput,
} from '../../src/components/calculators/DiscountCalculator/calculations';
import { getDefaultInputs } from '../../src/components/calculators/DiscountCalculator/types';

describe('DiscountCalculator', () => {
  describe('calculateDiscount', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateDiscount(inputs);

      expect(result.originalPrice).toBe(100);
      expect(result.discountPercent).toBe(25);
      expect(result.discountAmount).toBe(25);
      expect(result.finalPrice).toBe(75);
    });

    it.each([
      [9.99, 50],
      [0.05, 10],
      [19.99, 25],
      [100, 100],
    ])('price paid and saving add up to %f at %f% off', (originalPrice, discountPercent) => {
      const one = calculateDiscount({ ...getDefaultInputs(), originalPrice, discountPercent });
      expect(one.finalPrice + one.discountAmount).toBeCloseTo(originalPrice, 6);
      const [row] = calculateDiscountScenarios(originalPrice, [discountPercent]);
      expect([row.final, row.savings]).toEqual([one.finalPrice, one.discountAmount]);
    });

    it.each([
      ['percentOff', { discountPercent: 101 }, { discountPercent: 100 }],
      ['finalPrice', { finalPrice: 100.01 }, { finalPrice: 100 }],
      ['savedAmount', { savedAmount: 100.01 }, { savedAmount: 100 }],
    ] as const)('names an impossible sale in mode %s', (mode, impossible, possible) => {
      const base = { ...getDefaultInputs(), originalPrice: 100, mode };
      expect(findImpossibleInput({ ...base, ...impossible })).toBeTruthy();
      expect(findImpossibleInput({ ...base, ...possible })).toBeNull();
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.originalPrice = 0;

      const result = calculateDiscount(inputs);

      expect(result).toBeDefined();
      expect(typeof result.originalPrice).toBe('number');
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.originalPrice = 10000;

      const result = calculateDiscount(inputs);

      expect(result).toBeDefined();
      expect(typeof result.originalPrice).toBe('number');
      expect(isFinite(result.originalPrice)).toBe(true);
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateDiscount(inputs);
      const result2 = calculateDiscount(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
