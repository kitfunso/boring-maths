/**
 * CollegeRoiCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculateCollegeROI } from '../../src/components/calculators/CollegeROI/calculations';
import {
  EDUCATION_DEFAULTS,
  getDefaultInputs,
} from '../../src/components/calculators/CollegeROI/types';

describe('CollegeRoiCalculator', () => {
  describe('calculateCollegeROI', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateCollegeROI(inputs);

      expect(result.currency).toBe('USD');
      expect(result.totalCost).toBe(160000);
      expect(result.totalLoanAmount).toBe(160000);
      expect(result.totalInterestPaid).toBe(58012);
      expect(result.monthlyLoanPayment).toBe(1817);
      expect(result.paybackPeriod).toBe(16);
      expect(result.lifetimeEarningsPremium).toBe(1288272);
      expect(result.roi).toBe(376);
    });

    it('takes the course cost off once, through the loan payments', () => {
      const result = calculateCollegeROI(getDefaultInputs());
      const last = result.yearlyProjections[result.yearlyProjections.length - 1];
      const pay = result.yearlyProjections.reduce((sum, y) => sum + y.withEducation.earnings, 0);

      const paidOut = pay - last.withEducation.cumulativeNet;
      expect(Math.abs(paidOut - (result.totalCost + result.totalInterestPaid))).toBeLessThan(50);
    });

    it.each([
      [5, 15],
      [10, 16],
      [15, 17],
      [20, 17],
      [25, 17],
    ])(
      'a %d year loan does not count as paid back while it is owed',
      (loanRepaymentYears, year) => {
        const result = calculateCollegeROI({ ...getDefaultInputs(), loanRepaymentYears });
        expect(result.paybackPeriod).toBe(year);
      }
    );

    it.each([
      ['bootcamp', 0.5, 15000, 15000],
      ['trade_school', 1.5, 15000, 45375],
    ] as const)('%s: half years count as half years', (path, years, tuition, forgone) => {
      const d = EDUCATION_DEFAULTS.USD[path];
      const result = calculateCollegeROI({
        ...getDefaultInputs(),
        annualTuition: d.tuition,
        yearsOfStudy: d.years,
        livingExpenses: 0,
      });

      expect(d.years).toBe(years);
      expect(result.totalCost).toBe(tuition);
      expect(result.opportunityCost).toBe(forgone);
    });

    // Year by year sum: the first year in which the gain is at least the loan still owed
    it.each([
      [0.5, 2],
      [1, 3],
      [1.5, 5],
    ])('a %d year course pays back in %d whole years after it ends', (years, paidBack) => {
      const result = calculateCollegeROI({ ...getDefaultInputs(), yearsOfStudy: years });

      expect(result.paybackPeriod).toBe(paidBack + years);
      expect(result.breakEvenAge).toBe(18 + paidBack + years);
    });

    it('going straight to work has nothing to pay back and no negative verdict', () => {
      const d = EDUCATION_DEFAULTS.USD.direct_work;
      const result = calculateCollegeROI({
        ...getDefaultInputs(),
        educationPath: 'direct_work',
        annualTuition: d.tuition,
        yearsOfStudy: d.years,
        expectedStartingSalary: d.startingSalary,
        salaryGrowthRate: d.growthRate,
      });

      expect(result.paybackPeriod).toBeNull();
      expect(result.breakEvenAge).toBeNull();
      expect(result.factors.map((f) => f.text).join()).not.toContain('Negative ROI');
    });

    it('does not count a grant above the cost as pay', () => {
      const result = calculateCollegeROI({ ...getDefaultInputs(), scholarshipAmount: 60000 });
      expect(result.totalCost).toBe(0);
      expect(result.yearlyProjections[0].withEducation.cumulativeNet).toBe(55000);
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.annualTuition = 0;

      const result = calculateCollegeROI(inputs);

      expect(result).toBeDefined();
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.annualTuition = 2500000;

      const result = calculateCollegeROI(inputs);

      expect(result).toBeDefined();
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateCollegeROI(inputs);
      const result2 = calculateCollegeROI(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
