/**
 * GoFullTimeCalculator Calculator - Unit Tests
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  calculateGoFullTime,
  formatDate,
} from '../../src/components/calculators/GoFullTimeCalculator/calculations';
import { getDefaultInputs } from '../../src/components/calculators/GoFullTimeCalculator/types';

describe('GoFullTimeCalculator', () => {
  describe('calculateGoFullTime', () => {
    beforeEach(() => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(2026, 3, 6)); // Apr 6, 2026
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('does not say that a side income of 0 is growing', () => {
      const result = calculateGoFullTime({ ...getDefaultInputs(), monthlySideIncome: 0 });
      expect(result.statusMessage).toBe('No date yet: add a side income or a growth rate.');
    });

    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateGoFullTime(inputs);

      expect(result.currency).toBe('USD');
      expect(result.monthlySalary).toBe(6250);
      expect(result.monthlyTotalCompensation).toBe(7050);
      expect(result.currentRunwayMonths).toBe(10);
      expect(result.breakEvenSideIncome).toBe(4000);
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.annualSalary = 0;

      const result = calculateGoFullTime(inputs);

      expect(result).toBeDefined();
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.annualSalary = 7500000;

      const result = calculateGoFullTime(inputs);

      expect(result).toBeDefined();
    });

    // Saves 80% of side income, which grows each month: 1,200 + 1,320 + 1,452 ... passes the missing
    // $23,000 in month 12. With no growth and $4,000 it is 23,000 / 3,200, so 8 months.
    it.each([
      { monthlyGrowthRate: 0.1, monthlySideIncome: 1500, months: 12 },
      { monthlyGrowthRate: 0, monthlySideIncome: 4000, months: 8 },
    ])(
      'adds up the savings from an income that grows by $monthlyGrowthRate: $months months',
      ({ monthlyGrowthRate, monthlySideIncome, months }) => {
        const result = calculateGoFullTime({
          ...getDefaultInputs(),
          monthlyGrowthRate,
          monthlySideIncome,
          riskTolerance: 'conservative',
          desiredSafetyBuffer: 12,
        });

        expect(result.monthsToRecommendedQuit).toBe(months);
      }
    );

    it('is not ready and has no NaN when the living expenses are empty', () => {
      const result = calculateGoFullTime({
        ...getDefaultInputs(),
        monthlyExpenses: 0,
        currentSavings: 0,
        monthlySideIncome: 0,
      });

      expect(result.isReadyToQuit).toBe(false);
      expect(result.readinessPercent).toBe(0);
      expect(result.scenarios.some((scenario) => scenario.isReady)).toBe(false);
      expect(result.statusMessage).toContain('living expenses');
    });

    it('treats negative amounts as zero', () => {
      const negative = {
        annualSalary: -1,
        monthlyBenefitsValue: -1,
        monthlyExpenses: -1,
        currentSavings: -1,
        monthlySideIncome: -1,
      };
      const zero = {
        annualSalary: 0,
        monthlyBenefitsValue: 0,
        monthlyExpenses: 0,
        currentSavings: 0,
        monthlySideIncome: 0,
      };

      expect(calculateGoFullTime({ ...getDefaultInputs(), ...negative })).toEqual(
        calculateGoFullTime({ ...getDefaultInputs(), ...zero })
      );
    });

    it('marks a scenario that is never reached with -1, not Infinity', () => {
      const result = calculateGoFullTime({ ...getDefaultInputs(), monthlySideIncome: 0 });

      expect(result.scenarios.map((scenario) => scenario.monthsUntilReady)).toEqual([-1, -1, -1]);
    });

    it('stays out of the month after next when today is the 31st', () => {
      vi.setSystemTime(new Date(2027, 0, 31));

      // $3,900 grows 10% to $4,290 in one month, so the crossover is in February
      const result = calculateGoFullTime({ ...getDefaultInputs(), monthlySideIncome: 3900 });

      expect(formatDate(result.crossoverDate)).toBe('Feb 2027');
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateGoFullTime(inputs);
      const result2 = calculateGoFullTime(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
