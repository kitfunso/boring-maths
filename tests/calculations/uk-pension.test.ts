/**
 * UkPensionCalculator Calculator - Unit Tests
 */

import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { calculatePension } from '../../src/components/calculators/UKPensionCalculator/calculations';
import { getDefaultInputs } from '../../src/components/calculators/UKPensionCalculator/types';

beforeAll(() => vi.setSystemTime(new Date('2026-12-24T12:00:00')));
afterAll(() => vi.useRealTimers());

describe('UkPensionCalculator', () => {
  describe('calculatePension', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculatePension(inputs);

      expect(result.projectedPot).toBe(625630);
      expect(result.projectedPotReal).toBe(263622);
      expect(result.totalContributions).toBe(214000);
      expect(result.totalGrowth).toBe(411630);
      expect(result.annualIncome4Percent).toBe(25025);
      expect(result.annualIncomeReal).toBe(10545);
      expect(result.monthlyIncome).toBe(2085);
      expect(result.monthlyIncomeReal).toBe(879);
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.currentAge = 0;

      const result = calculatePension(inputs);

      expect(result).toBeDefined();
      expect(typeof result.projectedPot).toBe('number');
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.currentPot = 2500000;

      const result = calculatePension(inputs);

      expect(result).toBeDefined();
      expect(typeof result.projectedPot).toBe('number');
      expect(isFinite(result.projectedPot)).toBe(true);
    });

    it('matches the page example: 200 a month from 25 to 67 at 5%', () => {
      const result = calculatePension({
        ...getDefaultInputs(),
        currentAge: 25,
        retirementAge: 67,
        currentPot: 0,
        monthlyContribution: 200,
        employerContribution: 0,
      });

      // 2,400 x (1.05^42 - 1) / 0.05
      expect(result.projectedPot).toBe(324556);
      expect(result.annualIncome4Percent).toBe(12982);
    });

    it.each([
      [54, 55, true],
      [30, 56, true],
      [30, 57, false],
    ])(
      'warns when the pot is locked: age %i, retire at %i',
      (currentAge, retirementAge, locked) => {
        const inputs = { ...getDefaultInputs(), currentAge, retirementAge };
        expect(calculatePension(inputs).beforeAccessAge).toBe(locked);
      }
    );

    it.each([
      [4850, 150, false],
      [4851, 150, true],
    ])('warns above the 60,000 annual allowance: %i + %i a month', (own, employer, over) => {
      const inputs = {
        ...getDefaultInputs(),
        monthlyContribution: own,
        employerContribution: employer,
      };
      expect(calculatePension(inputs).overAnnualAllowance).toBe(over);
    });

    it.each([
      ['empty pot', { currentPot: NaN }],
      ['negative payment', { monthlyContribution: -300, employerContribution: -1 }],
      ['negative pot', { currentPot: -25000, monthlyContribution: 0, employerContribution: 0 }],
      ['retired already', { currentAge: 70, retirementAge: 65 }],
      ['very large pot', { currentPot: 1e9 }],
      ['very large age', { retirementAge: 1e9 }],
      ['very large growth', { currentAge: 18, retirementAge: 85, expectedGrowth: 1e9 }],
      ['very large inflation', { inflationRate: 1e9 }],
      ['zero growth and inflation', { expectedGrowth: 0, inflationRate: 0 }],
    ])('gives finite sums that are not below zero: %s', (_name, change) => {
      const result = calculatePension({ ...getDefaultInputs(), ...change });

      for (const value of [result.projectedPot, result.projectedPotReal, result.totalGrowth]) {
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThan(Infinity);
      }
      expect(result.yearlyProjection.length).toBeLessThan(30);
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculatePension(inputs);
      const result2 = calculatePension(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
