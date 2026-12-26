/**
 * UkStudentLoanCalculator Calculator - Unit Tests
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { calculateStudentLoan } from '../../src/components/calculators/UKStudentLoanCalculator/calculations';
import {
  getDefaultInputs,
  LOAN_PLANS,
} from '../../src/components/calculators/UKStudentLoanCalculator/types';

describe('UkStudentLoanCalculator', () => {
  // The totals depend on the year, because the Plan 2 threshold stands still until April 2030
  beforeEach(() => vi.useFakeTimers({ now: new Date('2026-12-24') }));
  afterEach(() => vi.useRealTimers());

  describe('calculateStudentLoan', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateStudentLoan(inputs);

      // Plan 2 threshold is GBP 29,385 from April 2026 (gov.uk); repayment = 9% of income above it.
      // Interest is the income-contingent Plan 2 sliding rate (RPI to RPI+3%), not the flat max rate.
      expect(result.monthlyRepayment).toBeCloseTo(42.11, 2);
      expect(result.annualRepayment).toBeCloseTo(505.35, 2);
      expect(result.yearsToRepay).toBe(30);
      expect(result.totalRepaid).toBeCloseTo(34265.88, 2);
      expect(result.totalInterest).toBeCloseTo(143590.0, 2);
      // write-off is currentYear + 30 (kept dynamic so the test does not rot each year).
      expect(result.writeOffDate).toBe(new Date().getFullYear() + 30);
      expect(result.amountWrittenOff).toBeCloseTo(159324.13, 2);
      expect(result.willRepayInFull).toBe(false);
    });

    it('applies Plan 2 interest as RPI plus a 3-point income slide, capped at 6%', () => {
      const at = (annualSalary: number) =>
        calculateStudentLoan({ ...getDefaultInputs(), loanBalance: 50000, annualSalary })
          .yearlyBreakdown[0].interestCharged;
      // £40,000: 4.1% + (40,000 - 29,385) / 23,500 x 3% = 5.455%
      expect(at(40000)).toBeCloseTo(2727.55, 1);
      expect(at(25000)).toBeCloseTo(2050, 1);
      // RPI + 3% would be 7.1%; the cap holds it at 6% from about £44,000 up
      expect(at(60000)).toBeCloseTo(3000, 1);
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.loanBalance = 0;

      const result = calculateStudentLoan(inputs);

      expect(result).toBeDefined();
      expect(typeof result.monthlyRepayment).toBe('number');
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.loanBalance = 5000000;

      const result = calculateStudentLoan(inputs);

      expect(result).toBeDefined();
      expect(typeof result.monthlyRepayment).toBe('number');
      expect(isFinite(result.monthlyRepayment)).toBe(true);
    });

    it('counts the write-off from the April the user was first due to repay', () => {
      const thisYear = new Date().getFullYear();
      const result = calculateStudentLoan({ ...getDefaultInputs(), firstDueYear: thisYear - 10 });

      expect(result.yearsToRepay).toBe(20);
      expect(result.writeOffDate).toBe(thisYear + 20);
      // 0.09 x (35,000 x 1.03^n - threshold) over 20 years; the threshold rises from the fifth year
      expect(result.totalRepaid).toBeCloseTo(19155.95, 2);
    });

    // DfE student loan forecasts: Plan 2 "frozen at 2026-27 levels until April 2030", undergraduate
    // plans then follow RPI and Plan 3 follows earnings. Pay growth stands in for both.
    it.each([
      ['plan1', 26578.8],
      ['plan5', 67861.13],
      ['postgrad', 41672.62],
    ] as const)('lets the %s threshold grow with pay: %s repaid in total', (loanPlan, total) => {
      const result = calculateStudentLoan({ ...getDefaultInputs(), loanPlan });
      expect(result.totalRepaid).toBeCloseTo(total, 2);
    });

    it.each([0, NaN, 201])('treats a first due year of %s as not entered', (firstDueYear) => {
      const result = calculateStudentLoan({ ...getDefaultInputs(), firstDueYear });
      expect(result.writeOffDate).toBe(new Date().getFullYear() + 30);
    });

    it('shows the interest rate that the sums use', () => {
      expect(calculateStudentLoan(getDefaultInputs()).interestRate).toBeCloseTo(0.04817, 5);
    });

    it.each([
      ['balance paid off', 0, 0, 0],
      ['empty balance', NaN, 0, 0],
      ['negative balance', -500, 0, 0],
      ['balance under one month of repayments', 30, 30, 31.45],
    ])('never asks for more than is owed: %s', (_name, loanBalance, monthly, firstYear) => {
      const result = calculateStudentLoan({ ...getDefaultInputs(), loanBalance });

      expect(result.monthlyRepayment).toBe(monthly);
      expect(result.annualRepayment).toBeCloseTo(firstYear, 2);
      expect(result.willRepayInFull).toBe(true);
    });

    // Thresholds: GOV.UK "Repaying your student loan: How much you repay"
    it.each([
      ['plan1', 26900],
      ['plan2', 29385],
      ['plan4', 33795],
      ['plan5', 25000],
      ['postgrad', 21000],
    ] as const)('%s repays nothing at the threshold and a little above it', (loanPlan, limit) => {
      const at = (annualSalary: number) =>
        calculateStudentLoan({ ...getDefaultInputs(), loanPlan, annualSalary }).annualRepayment;

      expect(at(limit)).toBe(0);
      expect(at(limit + 1)).toBeCloseTo(LOAN_PLANS[loanPlan].rate, 2);
    });

    it.each([
      ['empty salary', { annualSalary: NaN }],
      ['negative salary', { annualSalary: -1000 }],
      ['empty growth', { salaryGrowth: NaN }],
      ['very large growth', { salaryGrowth: 1e9 }],
      ['very large salary', { annualSalary: 1e9 }],
    ])('gives finite sums that are not below zero: %s', (_name, change) => {
      const { yearlyBreakdown, willRepayInFull, ...sums } = calculateStudentLoan({
        ...getDefaultInputs(),
        ...change,
      });

      expect(typeof willRepayInFull).toBe('boolean');
      for (const value of [...Object.values(sums), ...yearlyBreakdown.map((row) => row.salary)]) {
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThan(Infinity);
      }
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateStudentLoan(inputs);
      const result2 = calculateStudentLoan(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
