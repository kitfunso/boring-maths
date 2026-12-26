/**
 * MortgageCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculateMortgage } from '../../src/components/calculators/MortgageCalculator/calculations';
import { getDefaultInputs } from '../../src/components/calculators/MortgageCalculator/types';

describe('MortgageCalculator', () => {
  describe('calculateMortgage', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateMortgage(inputs);

      expect(result.currency).toBe('USD');
      expect(result.loanAmount).toBe(280000);
      expect(result.monthlyPI).toBeCloseTo(1769.79, 2);
      expect(result.monthlyTax).toBe(262.5);
      expect(result.monthlyInsurance).toBe(125);
      expect(result.monthlyHOA).toBe(0);
      expect(result.monthlyTotal).toBeCloseTo(2157.29, 2);
      expect(result.totalPayments).toBeCloseTo(637124.57, 2);
    });

    // UK: 224,000 at 4.5% over 30 years; no US property tax and no US insurance bill
    it.each([
      ['GBP', 1134.98, 0, 33.33],
      ['EUR', 1145.8, 100, 50],
    ] as const)('starts %s with local costs, not US ones', (currency, pi, tax, insurance) => {
      const result = calculateMortgage(getDefaultInputs(currency));
      expect(result.monthlyPI).toBeCloseTo(pi, 2);
      expect(result.monthlyTax).toBe(tax);
      expect(result.monthlyInsurance).toBe(insurance);
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.homePrice = 0;

      const result = calculateMortgage(inputs);

      expect(result).toBeDefined();
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.homePrice = 35000000;

      const result = calculateMortgage(inputs);

      expect(result).toBeDefined();
    });

    it('gives 0% ratios while the price box is empty', () => {
      const result = calculateMortgage({ ...getDefaultInputs(), homePrice: 0 });
      expect(result.downPaymentPercent).toBe(0);
      expect(result.ltvRatio).toBe(0);
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateMortgage(inputs);
      const result2 = calculateMortgage(inputs);

      expect(result1).toEqual(result2);
    });

    // GBP 224,000 at 4.5% = 1,134.98 + 400/12; EUR 240,000 at 4% = 1,145.80 + 1,200/12 + 600/12
    it.each([
      ['GBP', 1168.31],
      ['EUR', 1295.8],
      ['USD', 2157.29], // property tax at 0.9%
    ] as const)('starts a %s visitor on the rates and taxes of that country', (currency, total) => {
      expect(calculateMortgage(getDefaultInputs(currency)).monthlyTotal).toBeCloseTo(total, 1);
    });
  });
});
