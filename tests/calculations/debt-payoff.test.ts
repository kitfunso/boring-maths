/**
 * DebtPayoffCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculateDebtPayoff } from '../../src/components/calculators/DebtPayoff/calculations';
import { getDefaultInputs } from '../../src/components/calculators/DebtPayoff/types';

describe('DebtPayoffCalculator', () => {
  describe('calculateDebtPayoff', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateDebtPayoff(inputs);

      expect(result.currency).toBe('USD');
      expect(result.totalDebt).toBe(20000);
      expect(result.totalMinimumPayments).toBe(475);
      expect(result.monthlyPayment).toBe(675);
      expect(result.interestSaved).toBeCloseTo(152.74, 2); // 675 paid every month until the last
      expect(result.timeDifference).toBe(0);
      expect(result.selectedStrategy).toBe('avalanche');
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.extraPayment = 0;

      const result = calculateDebtPayoff(inputs);

      expect(result).toBeDefined();
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.extraPayment = 20000;

      const result = calculateDebtPayoff(inputs);

      expect(result).toBeDefined();
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateDebtPayoff(inputs);
      const result2 = calculateDebtPayoff(inputs);

      expect(result1).toEqual(result2);
    });

    it('counts a debt that has no name', () => {
      const inputs = getDefaultInputs();
      inputs.debts.push({
        id: 'x',
        name: '',
        balance: 8000,
        interestRate: 20,
        minimumPayment: 200,
      });
      const result = calculateDebtPayoff(inputs);
      expect(result.totalDebt).toBe(28000);
      expect(result.monthlyPayment).toBe(875);
      expect(result.avalanche.payoffOrder).toContain('Debt #4');
    });

    it('says so when the payments never clear the debt', () => {
      const debt = { id: 'x', name: 'Card', balance: 10000, interestRate: 24, minimumPayment: 150 };
      const inputs = { ...getDefaultInputs(), debts: [debt], extraPayment: 0 };
      expect(calculateDebtPayoff(inputs).avalanche.cleared).toBe(false);
      expect(calculateDebtPayoff({ ...inputs, extraPayment: 100 }).avalanche.cleared).toBe(true);
    });

    // A UK or EU APR of 24.9% is 1.249^(1/12) - 1 a month (SI 2010/1011); a US rate is 24.9% / 12.
    // Months and interest come from an own month by month sum
    it.each([
      ['GBP', 53, 2905.73],
      ['EUR', 53, 2905.73],
      ['USD', 58, 3593.6],
    ] as const)('%s 5,000 at 24.9%% with 150 a month', (currency, months, interest) => {
      const debt = {
        id: 'x',
        name: 'Card',
        balance: 5000,
        interestRate: 24.9,
        minimumPayment: 150,
      };
      const inputs = { ...getDefaultInputs(currency), debts: [debt], extraPayment: 0 };
      const { avalanche } = calculateDebtPayoff(inputs);
      expect(avalanche.months).toBe(months);
      expect(avalanche.totalInterest).toBeCloseTo(interest, 0);
    });

    it('passes the rest of a last minimum payment to the next debt', () => {
      const inputs = {
        ...getDefaultInputs(),
        extraPayment: 0,
        debts: [
          { id: 'a', name: 'A', balance: 1000, interestRate: 0, minimumPayment: 400 },
          { id: 'b', name: 'B', balance: 2000, interestRate: 0, minimumPayment: 100 },
        ],
      };
      // 3,000 at 500 a month is 6 months
      const { avalanche } = calculateDebtPayoff(inputs);
      expect(avalanche.months).toBe(6);
      expect(avalanche.timeline.map((m) => m.totalPayment)).toEqual([500, 500, 500, 500, 500, 500]);
    });
  });
});
