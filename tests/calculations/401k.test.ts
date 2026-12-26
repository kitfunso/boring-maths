/**
 * 401kCalculator Calculator - Unit Tests
 */

import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { calculate401k } from '../../src/components/calculators/401kCalculator/calculations';
import { getDefaultInputs } from '../../src/components/calculators/401kCalculator/types';

// The figures below are the 2026 ones; rates-2027-*.test.ts covers the switch
beforeAll(() => {
  vi.setSystemTime(new Date('2026-12-24T12:00:00'));
});
afterAll(() => {
  vi.useRealTimers();
});

describe('401kCalculator', () => {
  describe('calculate401k', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculate401k(inputs);

      // 50000 x 1.07^35 = 533829; 9750 a year in monthly parts, growing 2%, adds 1745575
      expect(result.totalAtRetirement).toBe(2279404);
      expect(result.totalContributions).toBe(374959);
      expect(result.employerContributions).toBe(112488);
      expect(result.investmentGrowth).toBe(1741958);
      expect(result.monthlyIncomeAt4Percent).toBe(7598);
    });

    it('caps employee contributions at the 2026 IRS limits ($24,500, $32,500 from age 50, $35,750 at 60 to 63)', () => {
      const inputs = {
        ...getDefaultInputs(),
        currentAge: 30,
        retirementAge: 64,
        annualSalary: 1000000,
        contributionPercent: 100,
        employerMatchPercent: 0,
        employerMatchLimit: 0,
        salaryGrowth: 0,
      };

      const { yearlyBreakdown } = calculate401k(inputs);

      const at = (age: number) => yearlyBreakdown.find((y) => y.age === age)?.yourContribution;
      expect([49, 50, 59, 60, 63, 64].map(at)).toEqual([24500, 32500, 32500, 35750, 35750, 32500]);
    });

    it('grows money at the typed yearly return, with twelve months making exactly one year', () => {
      const inputs = { ...getDefaultInputs(), retirementAge: 31, contributionPercent: 0 };
      expect(calculate401k(inputs).totalAtRetirement).toBe(53500); // 50000 x 1.07
    });

    it.each([
      // 10% of 300,000 is cut to 24,500, and a dollar-for-dollar match follows the 24,500
      [300000, 100, 10, 24500],
      // pay above 360,000 does not count: 360,000 x 6% x 50%
      [500000, 50, 6, 10800],
    ])('matches only money that goes in: salary %i', (annualSalary, match, limit, employer) => {
      const { yearlyBreakdown } = calculate401k({
        ...getDefaultInputs(),
        annualSalary,
        employerMatchPercent: match,
        employerMatchLimit: limit,
      });
      expect(yearlyBreakdown[0].employerContribution).toBe(employer);
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.currentAge = 0;

      const result = calculate401k(inputs);

      expect(result).toBeDefined();
      expect(typeof result.totalAtRetirement).toBe('number');
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.currentBalance = 5000000;

      const result = calculate401k(inputs);

      expect(result).toBeDefined();
      expect(typeof result.totalAtRetirement).toBe('number');
      expect(isFinite(result.totalAtRetirement)).toBe(true);
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculate401k(inputs);
      const result2 = calculate401k(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
