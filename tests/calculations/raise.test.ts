/**
 * RaiseCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculateRaise } from '../../src/components/calculators/RaiseCalculator/calculations';
import { getDefaultInputs } from '../../src/components/calculators/RaiseCalculator/types';

describe('RaiseCalculator', () => {
  describe('calculateRaise', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateRaise(inputs);

      expect(result.currency).toBe('USD');
      expect(result.newSalary).toBe(63000);
      expect(result.raiseAmount).toBe(3000);
      expect(result.monthlyRaise).toBe(250);
      expect(result.lifetimeValue).toBe(109378);
      expect(result.investedValue).toBe(250024);
      expect(result.hourlyEquivalent).toBeCloseTo(1.44, 2);
    });

    it('the invested value after 5 years is what the money is worth in year 5', () => {
      const { yearlyBreakdown, investedValue } = calculateRaise(getDefaultInputs());

      // 3,000 x (1.07^5 - 1.03^5) / 0.04
      expect(yearlyBreakdown[4].investedValue).toBe(18246);
      expect(yearlyBreakdown[24].investedValue).toBe(investedValue);
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.currentSalary = 0;

      const result = calculateRaise(inputs);

      expect(result).toBeDefined();
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.currentSalary = 6000000;

      const result = calculateRaise(inputs);

      expect(result).toBeDefined();
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateRaise(inputs);
      const result2 = calculateRaise(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
