/**
 * UkChildBenefitCalculator Calculator - Unit Tests
 */

import { describe, it, expect, afterAll, beforeAll, vi } from 'vitest';
import { calculateChildBenefit } from '../../src/components/calculators/UKChildBenefitCalculator/calculations';
import { getDefaultInputs } from '../../src/components/calculators/UKChildBenefitCalculator/types';

beforeAll(() => vi.setSystemTime(new Date('2026-12-24T12:00:00')));
afterAll(() => vi.useRealTimers());

describe('UkChildBenefitCalculator', () => {
  describe('calculateChildBenefit', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateChildBenefit(inputs);

      expect(result.weeklyBenefit).toBeCloseTo(44.95, 2);
      expect(result.annualBenefit).toBeCloseTo(2337.4, 1);
      expect(result.hicbcCharge).toBe(0);
      expect(result.netBenefit).toBeCloseTo(2337.4, 1);
      expect(result.clawbackPercentage).toBe(0);
      expect(result.isWorthClaiming).toBe(true);
      expect(result.breakEvenIncome).toBe(80000);
      expect(result.pensionToAvoid).toBe(0);
    });

    // ITEPA 2003 s.681C: 1% for each £200 over £60,000; the benefit total, the percentage and the
    // charge are each rounded down to a whole number. Two children: £44.95 x 52 = £2,337.40.
    it.each([
      { income: 60000, percent: 0, charge: 0 },
      { income: 60199, percent: 0, charge: 0 },
      { income: 60200, percent: 1, charge: 23 },
      { income: 70000, percent: 50, charge: 1168 },
      { income: 79999, percent: 99, charge: 2313 },
      { income: 80000, percent: 100, charge: 2337 },
    ])(
      'charges $percent% on an income of $income, in whole pounds: $charge',
      ({ income, percent, charge }) => {
        const result = calculateChildBenefit({ ...getDefaultInputs(), annualIncome: income });

        expect(result.clawbackPercentage).toBe(percent);
        expect(result.hicbcCharge).toBe(charge);
        expect(result.netBenefit).toBeCloseTo(2337.4 - charge, 2);
      }
    );

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.annualIncome = 0;

      const result = calculateChildBenefit(inputs);

      expect(result).toBeDefined();
      expect(typeof result.weeklyBenefit).toBe('number');
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.annualIncome = 5500000;

      const result = calculateChildBenefit(inputs);

      expect(result).toBeDefined();
      expect(typeof result.weeklyBenefit).toBe('number');
      expect(isFinite(result.weeklyBenefit)).toBe(true);
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateChildBenefit(inputs);
      const result2 = calculateChildBenefit(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
