/**
 * UkSalarySacrificeCalculator Calculator - Unit Tests
 */

import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { calculateSalarySacrifice } from '../../src/components/calculators/UKSalarySacrificeCalculator/calculations';
import { getDefaultInputs } from '../../src/components/calculators/UKSalarySacrificeCalculator/types';

beforeAll(() => vi.setSystemTime(new Date('2026-12-24T12:00:00')));
afterAll(() => vi.useRealTimers());

describe('UkSalarySacrificeCalculator', () => {
  describe('calculateSalarySacrifice', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateSalarySacrifice(inputs);

      expect(result.grossSalaryBefore).toBe(50000);
      expect(result.grossSalaryAfter).toBe(45000);
      expect(result.incomeTaxBefore).toBe(7486);
      expect(result.incomeTaxAfter).toBe(6486);
      expect(result.incomeTaxSaved).toBe(1000);
      expect(result.niBeforeEmployee).toBeCloseTo(2994.4, 1);
      expect(result.niAfterEmployee).toBeCloseTo(2594.4, 1);
      expect(result.niSavedEmployee).toBe(400);
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.grossSalary = 0;

      const result = calculateSalarySacrifice(inputs);

      expect(result).toBeDefined();
      expect(typeof result.grossSalaryBefore).toBe('number');
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.grossSalary = 5000000;

      const result = calculateSalarySacrifice(inputs);

      expect(result).toBeDefined();
      expect(typeof result.grossSalaryBefore).toBe('number');
      expect(isFinite(result.grossSalaryBefore)).toBe(true);
    });

    // Bands: GOV.UK "Income Tax rates and allowances: current and past", 2026 to 2027.
    // They count income after the Personal Allowance.
    it.each([
      // salary, sacrifice, region, tax before, tax after, total saved, percent
      [60000, 5000, 'england', 11432, 9432, 2100, 42],
      [50000, 5000, 'scotland', 8982.05, 6882.05, 2500, 50],
      [120000, 20000, 'england', 39432, 27432, 12400, 62],
      [130000, 5000, 'england', 44703, 42432, 2371, 47.4],
    ] as const)(
      'taxes %i less %i in %s on income after the allowance',
      (grossSalary, sacrificeAmount, taxRegion, before, after, saved, percent) => {
        const result = calculateSalarySacrifice({
          ...getDefaultInputs(),
          grossSalary,
          sacrificeAmount,
          taxRegion,
        });

        expect(result.incomeTaxBefore).toBeCloseTo(before, 2);
        expect(result.incomeTaxAfter).toBeCloseTo(after, 2);
        expect(result.totalSavings).toBeCloseTo(saved, 2);
        expect(result.effectiveDiscount).toBe(percent);
      }
    );

    // GOV.UK: vouchers are free of tax and NI "up to a limit of £55 per week", 2,860 a year
    it.each([
      ['childcare', 2860, 800.8], // 28%
      ['childcare', 5000, 800.8],
      ['pension', 5000, 1400],
    ] as const)('%s of %i on a 50,000 salary saves %d', (sacrificeType, sacrificeAmount, saved) => {
      const result = calculateSalarySacrifice({
        ...getDefaultInputs(),
        sacrificeType,
        sacrificeAmount,
      });
      expect(result.totalSavings).toBeCloseTo(saved, 2);
      expect(result.netPayBefore - result.netPayAfter).toBeCloseTo(sacrificeAmount - saved, 2);
    });

    it.each([
      ['empty salary', NaN, 5000, 0],
      ['zero salary', 0, 5000, 0],
      ['negative salary', -5000, 5000, 0],
      ['negative sacrifice', 50000, -5000, 0],
      ['empty sacrifice', 50000, NaN, 0],
      ['sacrifice above salary', 20000, 25000, 20000],
      ['very large salary', 1e9, 5000, 5000],
    ])('keeps pay and sacrifice in range: %s', (_name, grossSalary, sacrificeAmount, applied) => {
      const result = calculateSalarySacrifice({
        ...getDefaultInputs(),
        grossSalary,
        sacrificeAmount,
      });

      expect(result.sacrificeApplied).toBe(applied);
      expect(result.netPayAfter).toBeGreaterThanOrEqual(0);
      expect(result.totalSavings).toBeGreaterThanOrEqual(0);
      expect(Object.values(result).every(Number.isFinite)).toBe(true);
    });

    it.each(['england', 'scotland'] as const)(
      'never cuts take-home for more pay in %s',
      (region) => {
        const net = (grossSalary: number) =>
          calculateSalarySacrifice({
            ...getDefaultInputs(),
            grossSalary,
            sacrificeAmount: 0,
            taxRegion: region,
          }).netPayBefore;

        for (const limit of [12570, 16537, 29526, 43662, 50270, 75000, 100000, 125140]) {
          expect(net(limit + 100)).toBeGreaterThan(net(limit));
          expect(net(limit)).toBeGreaterThan(net(limit - 100));
        }
      }
    );

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateSalarySacrifice(inputs);
      const result2 = calculateSalarySacrifice(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
