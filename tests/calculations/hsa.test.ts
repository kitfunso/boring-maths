/**
 * HsaCalculator Calculator - Unit Tests
 */

import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { calculateHSA } from '../../src/components/calculators/HSACalculator/calculations';
import { getDefaultInputs } from '../../src/components/calculators/HSACalculator/types';

// The figures below are the 2026 ones; rates-2027-*.test.ts covers the switch
beforeAll(() => {
  vi.setSystemTime(new Date('2026-12-24T12:00:00'));
});
afterAll(() => {
  vi.useRealTimers();
});

describe('HsaCalculator', () => {
  describe('calculateHSA', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateHSA(inputs);

      expect(result.maxContribution).toBe(4400);
      expect(result.catchUpAmount).toBe(0);
      expect(result.totalLimit).toBe(4400);
      expect(result.totalContribution).toBe(3500);
      expect(result.overContribution).toBe(0);
      expect(result.remainingRoom).toBe(900);
      expect(result.federalTaxSavings).toBe(660);
      expect(result.stateTaxSavings).toBe(150);
    });

    it('should apply the 2026 family limit with the 55+ catch-up', () => {
      const inputs = getDefaultInputs();
      inputs.coverageType = 'family';
      inputs.age = 55;
      inputs.annualContribution = 9000;
      inputs.employerContribution = 1000;

      const result = calculateHSA(inputs);

      expect(result.maxContribution).toBe(8750);
      expect(result.catchUpAmount).toBe(1000);
      expect(result.totalLimit).toBe(9750);
      expect(result.overContribution).toBe(250);
      expect(result.remainingRoom).toBe(0);
    });

    it('gives zero tax savings, not negative, when the employer alone passes the limit', () => {
      const inputs = getDefaultInputs();
      inputs.coverageType = 'individual';
      inputs.age = 40;
      inputs.annualContribution = 1000;
      inputs.employerContribution = 5000;

      const result = calculateHSA(inputs);

      expect(result.totalAnnualTaxSavings).toBe(0);
      expect(result.effectiveDiscount).toBe(0);
    });

    it('takes the projection to age 65 from the age, with growth counted before medical spending', () => {
      // 5000 x 1.07^30 = 38061; 3000 a year x 94.46079 = 283382; growth = 321444 + 15000 spent - 110000 paid in
      const at35 = calculateHSA(getDefaultInputs());
      expect(at35.projectedBalance).toBe(321444);
      expect(at35.totalGrowth).toBe(226444);

      // 5000 x 1.07^20 = 19348; 3000 x 40.99549 = 122986
      const at45 = calculateHSA({ ...getDefaultInputs(), age: 45 });
      expect(at45.projectedBalance).toBe(142335);
      expect(at45.projections.at(-1)?.age).toBe(65);

      // 5000 x 1.07^45 = 105012; 3000 x 285.74931 = 857248
      expect(calculateHSA({ ...getDefaultInputs(), age: 20 }).projectedBalance).toBe(962260);
      expect(calculateHSA({ ...getDefaultInputs(), age: 65 }).projectedBalance).toBe(5000);
    });

    it('never takes the balance below zero when medical spending passes the deposits', () => {
      const result = calculateHSA({ ...getDefaultInputs(), annualMedicalExpenses: 8000 });
      expect(Math.min(...result.projections.map((p) => p.balance))).toBe(0);
      expect(result.totalGrowth).toBeGreaterThan(0);
    });

    it.each([
      [24, 229.5],
      [32, 43.5], // pay above the wage base saves only the 1.45% Medicare tax: 3000 x 1.45%
    ])('payroll tax saving on 3,000 in the %i%% bracket', (federalTaxRate, saving) => {
      const result = calculateHSA({ ...getDefaultInputs(), federalTaxRate });
      expect(result.ficaTaxSavings).toBe(Math.round(saving));
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.annualContribution = 0;

      const result = calculateHSA(inputs);

      expect(result).toBeDefined();
      expect(typeof result.maxContribution).toBe('number');
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.annualContribution = 300000;

      const result = calculateHSA(inputs);

      expect(result).toBeDefined();
      expect(typeof result.maxContribution).toBe('number');
      expect(isFinite(result.maxContribution)).toBe(true);
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateHSA(inputs);
      const result2 = calculateHSA(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
