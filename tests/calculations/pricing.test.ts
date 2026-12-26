/**
 * PricingCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculatePricing } from '../../src/components/calculators/PricingCalculator/calculations';
import { getDefaultInputs } from '../../src/components/calculators/PricingCalculator/types';

describe('PricingCalculator', () => {
  describe('calculatePricing', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculatePricing(inputs);

      expect(result.currency).toBe('USD');
      expect(result.recommendedPrice).toBeCloseTo(58.33, 2);
      expect(result.recommendedMargin).toBeCloseTo(23.33, 2);
      expect(result.recommendedMarginPercent).toBe(40);
      expect(result.breakEvenUnits).toBe(31);
      expect(result.breakEvenRevenue).toBe(1808);
      expect(result.monthlyRevenue).toBe(5833);
      expect(result.monthlyProfit).toBe(2333);
    });

    it('takes fixed costs off once when overhead per unit is a share of them', () => {
      const result = calculatePricing({
        ...getDefaultInputs(),
        monthlyFixedCosts: 5000,
        overheadPerUnit: 50, // 5,000 fixed costs / 100 units
      });

      expect(result.recommendedPrice).toBe(125);
      expect(result.monthlyProfit).toBe(5000); // 12,500 - 2,500 product - 5,000 fixed
      expect(result.strategies.costPlus.monthlyProfit).toBe(5000);
      expect(result.breakEvenUnits).toBe(50);
    });

    it.each([
      ['no fixed costs at all', { monthlyFixedCosts: 0, overheadPerUnit: 0 }],
      ['no competitor price', { competitorPrice: 0 }],
    ])('gives no false insight with %s', (_name, change) => {
      const text = calculatePricing({ ...getDefaultInputs(), ...change }).insights.join(' ');
      expect(text).not.toMatch(/Infinity|NaN|above competitors/);
    });

    it.each([
      ['the floor price', { strategy: 'value_based', perceivedValue: 50 }, 'under your floor'],
      [
        'a price above what customers would pay',
        { desiredMargin: 0.8 },
        'above the $100.00 that you say customers would pay',
      ],
    ] as const)('says so when it shows %s', (_name, change, words) => {
      const text = calculatePricing({ ...getDefaultInputs(), ...change }).insights.join(' ');
      expect(text).toContain(words);
      expect(calculatePricing(getDefaultInputs()).insights.join(' ')).not.toContain(words);
    });

    it('gives one monthly profit for one price in the card and in the table', () => {
      const result = calculatePricing({ ...getDefaultInputs(), expectedUnitSales: 1000 });
      expect(result.strategies.costPlus.monthlyProfit).toBe(result.monthlyProfit);
    });

    // 95% of a competitor at 35 is 33.25; the floor is 1.1 x (25 + 10) = 38.50
    it.each([
      [35, 38.5, true],
      [75, 71.25, false],
    ])(
      'competitor at %d gives %d, and says so when the floor sets it: %s',
      (competitorPrice, price, says) => {
        const result = calculatePricing({
          ...getDefaultInputs(),
          strategy: 'competitive',
          competitorPrice,
        });
        expect(result.recommendedPrice).toBe(price);
        expect(result.insights.join(' ').includes('the price shown is the floor of $38.50')).toBe(
          says
        );
      }
    );

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.productCost = 0;

      const result = calculatePricing(inputs);

      expect(result).toBeDefined();
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.productCost = 2500;

      const result = calculatePricing(inputs);

      expect(result).toBeDefined();
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculatePricing(inputs);
      const result2 = calculatePricing(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
