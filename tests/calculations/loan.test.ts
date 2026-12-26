/**
 * LoanCalculator Calculator - Unit Tests
 */

import { describe, it, expect, vi } from 'vitest';
import { calculateLoan } from '../../src/components/calculators/LoanCalculator/calculations';
import { getDefaultInputs } from '../../src/components/calculators/LoanCalculator/types';

describe('LoanCalculator', () => {
  describe('calculateLoan', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateLoan(inputs);

      expect(result.monthlyPayment).toBeCloseTo(500.95, 2);
      expect(result.totalPayment).toBeCloseTo(30056.92, 2);
      expect(result.totalInterest).toBeCloseTo(5056.92, 2);
      expect(result.effectiveRate).toBeCloseTo(20.2, 1);
      // payoffDate is computed from today + loan term, so assert its format, not a fixed month.
      expect(result.payoffDate).toMatch(
        /^(January|February|March|April|May|June|July|August|September|October|November|December) \d{4}$/
      );
    });

    // UK and EU APR is X in sum of payments x (1 + X)^-years = loan, so 1.075^(1/12) - 1 a month.
    it.each([
      ['GBP', 20000, 7.5, 60, 398.42],
      ['GBP', 10000, 14.9, 36, 341.63],
      ['EUR', 22000, 7.5, 60, 438.27],
      ['GBP', 20000, 0, 60, 333.33],
      ['USD', 20000, 7.5, 60, 400.76],
    ] as const)('%s %i at %s% for %i months', (currency, loanAmount, rate, loanTerm, payment) => {
      const result = calculateLoan({
        ...getDefaultInputs(currency),
        loanAmount,
        interestRate: rate,
        loanTerm,
      });
      expect(result.monthlyPayment).toBeCloseTo(payment, 2);
      expect(result.amortization.at(-1)!.balance).toBe(0);
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.loanAmount = 0;

      const result = calculateLoan(inputs);

      expect(result).toBeDefined();
      expect(typeof result.monthlyPayment).toBe('number');
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.loanAmount = 2500000;

      const result = calculateLoan(inputs);

      expect(result).toBeDefined();
      expect(typeof result.monthlyPayment).toBe('number');
      expect(isFinite(result.monthlyPayment)).toBe(true);
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateLoan(inputs);
      const result2 = calculateLoan(inputs);

      expect(result1).toEqual(result2);
    });

    it('names the right payoff month when today is the 31st', () => {
      vi.useFakeTimers({ now: new Date(2027, 0, 31) });
      const r = calculateLoan({ ...getDefaultInputs(), loanTerm: 13 });
      vi.useRealTimers();
      expect(r.payoffDate).toBe('February 2028');
      vi.useFakeTimers({ now: new Date(2027, 7, 31) });
      expect(calculateLoan({ ...getDefaultInputs(), loanTerm: 13 }).payoffDate).toBe(
        'September 2028'
      );
      vi.useRealTimers();
    });
  });
});
