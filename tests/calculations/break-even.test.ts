/**
 * BreakEvenCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculateBreakEven } from '../../src/components/calculators/BreakEven/calculations';
import { getDefaultInputs } from '../../src/components/calculators/BreakEven/types';

describe('BreakEvenCalculator', () => {
  describe('calculateBreakEven', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateBreakEven(inputs);

      expect(result.currency).toBe('USD');
      expect(result.breakEvenUnits).toBe(334);
      expect(result.breakEvenRevenue).toBe(10020);
      expect(result.contributionMargin).toBe(15);
      expect(result.contributionMarginRatio).toBe(50);
      expect(result.unitsForTargetProfit).toBe(467);
      expect(result.revenueForTargetProfit).toBe(14010);
    });

    it.each([
      [5000, 19.99, 9.99, 500], // exactly 10.00 a unit
      [5001, 19.99, 9.99, 501],
      [1000, 0.3, 0.1, 5000],
    ])('fixed costs %f at %f less %f break even at %i units', (fixed, price, cost, units) => {
      const result = calculateBreakEven({
        ...getDefaultInputs(),
        fixedCosts: fixed,
        pricePerUnit: price,
        variableCostPerUnit: cost,
        targetProfit: 0,
      });
      expect(result.breakEvenUnits).toBe(units);
      expect(result.unitsForTargetProfit).toBe(units);
    });

    it('lists each sales level once when break-even is 2 units', () => {
      const { profitAnalysis } = calculateBreakEven({ ...getDefaultInputs(), fixedCosts: 20 });

      expect(profitAnalysis.map((row) => row.units)).toEqual([0, 1, 2, 3, 4]);
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.fixedCosts = 0;

      const result = calculateBreakEven(inputs);

      expect(result).toBeDefined();
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.fixedCosts = 500000;

      const result = calculateBreakEven(inputs);

      expect(result).toBeDefined();
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateBreakEven(inputs);
      const result2 = calculateBreakEven(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
