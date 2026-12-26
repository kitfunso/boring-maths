/**
 * FreelanceDayRateCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculateFreelanceDayRate } from '../../src/components/calculators/FreelanceDayRate/calculations';
import { getDefaultInputs } from '../../src/components/calculators/FreelanceDayRate/types';

describe('FreelanceDayRateCalculator', () => {
  describe('calculateFreelanceDayRate', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateFreelanceDayRate(inputs);

      expect(result.currency).toBe('USD');
      expect(result.grossDayRate).toBeCloseTo(319.15, 2);
      expect(result.netDayRate).toBeCloseTo(223.4, 1);
      // The hourly rate is the invoice rate too: 319.15 / 8.
      expect(result.hourlyRate).toBeCloseTo(39.89, 2);
      // Twelve months must add up to the after-tax year on the same screen.
      expect(result.monthlyIncome).toBeCloseTo(4375, 2);
      expect(result.monthlyIncome * 12).toBeCloseTo(result.annualComparison.asFreelancer, 1);
      expect(result.weeklyIncome).toBeCloseTo(1117.02, 2);
      expect(result.workingDays).toBe(235);
    });

    it('takes about 20% tax by default on the UK salary of 50,000', () => {
      // GOV.UK 2026/27: 20% income tax and 6% Class 4 between 12,570 and 50,270.
      const taxDue = (50000 - 12570) * (0.2 + 0.06);
      const inputs = getDefaultInputs('GBP');

      expect(inputs.annualSalary).toBe(50000);
      expect(Math.abs(inputs.taxRate - taxDue / 50000)).toBeLessThan(0.01);
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.annualSalary = 0;

      const result = calculateFreelanceDayRate(inputs);

      expect(result).toBeDefined();
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.annualSalary = 7500000;

      const result = calculateFreelanceDayRate(inputs);

      expect(result).toBeDefined();
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateFreelanceDayRate(inputs);
      const result2 = calculateFreelanceDayRate(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
