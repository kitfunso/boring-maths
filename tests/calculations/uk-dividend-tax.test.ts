/**
 * UkDividendTaxCalculator Calculator - Unit Tests
 */

import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { calculateDividendTaxResult } from '../../src/components/calculators/UKDividendTaxCalculator/calculations';
import { getDefaultInputs } from '../../src/components/calculators/UKDividendTaxCalculator/types';

beforeAll(() => vi.setSystemTime(new Date('2026-12-24T12:00:00')));
afterAll(() => vi.useRealTimers());

describe('UkDividendTaxCalculator', () => {
  describe('calculateDividendTaxResult', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateDividendTaxResult(inputs);

      expect(result.dividendTax).toBeCloseTo(3396.25, 2);
      expect(result.effectiveDividendRate).toBe(34);
      expect(result.allowanceUsed).toBe(500);
      expect(result.allowanceRemaining).toBe(0);
      expect(result.totalIncome).toBe(60000);
      expect(result.totalTax).toBeCloseTo(13876.65, 2);
      expect(result.incomeTaxOnSalary).toBe(7486);
      expect(result.niOnSalary).toBeCloseTo(2994.4, 1);
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.salaryIncome = 0;

      const result = calculateDividendTaxResult(inputs);

      expect(result).toBeDefined();
      expect(typeof result.dividendTax).toBe('number');
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.salaryIncome = 5000000;

      const result = calculateDividendTaxResult(inputs);

      expect(result).toBeDefined();
      expect(typeof result.dividendTax).toBe('number');
      expect(isFinite(result.dividendTax)).toBe(true);
    });

    // GOV.UK "Tax on dividends": "You do not pay tax on any dividend income that falls within
    // your Personal Allowance" and "add your total dividend income to your other income".
    it.each([
      ['GOV.UK example, basic rate', 29570, 3000, 'england', 3400, 268.75],
      ['no salary, all in the Personal Allowance', 0, 10000, 'england', 0, 0],
      ['small salary leaves allowance for dividends', 5000, 45000, 'england', 0, 3969.98],
      ['director salary, crosses into the higher band', 12570, 50000, 'england', 0, 8396.25],
      ['allowance half gone at 110,000', 100000, 10000, 'england', 29432, 3396.25],
      ['crosses 125,140 with no allowance', 100000, 40000, 'england', 32460, 14656.21],
      ['salary above 125,140', 130000, 10000, 'england', 44703, 3738.25],
      ['Scottish salary, UK dividend bands', 50000, 10000, 'scotland', 8982.05, 3396.25],
    ] as const)('%s', (_name, salaryIncome, dividendIncome, taxRegion, salaryTax, dividendTax) => {
      const result = calculateDividendTaxResult({ salaryIncome, dividendIncome, taxRegion });

      expect(result.incomeTaxOnSalary).toBeCloseTo(salaryTax, 2);
      expect(result.dividendTax).toBeCloseTo(dividendTax, 2);
      const amounts = result.dividendBreakdown.reduce((sum, row) => sum + row.amount, 0);
      expect(amounts).toBeCloseTo(dividendIncome, 6);
    });

    it.each([
      ['all empty', NaN, NaN],
      ['zero', 0, 0],
      ['negative salary', -5000, 10000],
      ['negative dividends', 50000, -10000],
      ['very large', 1e9, 1e9],
    ])('gives finite sums that are not below zero: %s', (_name, salaryIncome, dividendIncome) => {
      const { dividendBreakdown, ...sums } = calculateDividendTaxResult({
        ...getDefaultInputs(),
        salaryIncome,
        dividendIncome,
      });

      for (const value of [...Object.values(sums), ...dividendBreakdown.map((row) => row.amount)]) {
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThan(Infinity);
      }
    });

    it.each([
      [90000, 10000, 0],
      [100000, 10000, 2000], // 5,000 of allowance lost x 40%
      [130000, 10000, 0], // the salary alone has already lost all of it
    ])(
      'salary %i with dividends %i adds %i to the tax on the salary',
      (salary, dividend, extra) => {
        const result = calculateDividendTaxResult({
          ...getDefaultInputs(),
          salaryIncome: salary,
          dividendIncome: dividend,
        });
        expect(result.extraSalaryTax).toBe(extra);
      }
    );

    it('never takes more than one pound for one pound more of dividends', () => {
      const net = (dividendIncome: number) => {
        const result = calculateDividendTaxResult({
          ...getDefaultInputs(),
          salaryIncome: 12570,
          dividendIncome,
        });
        return result.totalIncome - result.totalTax;
      };

      for (const limit of [500, 37700, 87430, 112570]) {
        expect(net(limit + 100)).toBeGreaterThan(net(limit));
        expect(net(limit)).toBeGreaterThan(net(limit - 100));
      }
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateDividendTaxResult(inputs);
      const result2 = calculateDividendTaxResult(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
