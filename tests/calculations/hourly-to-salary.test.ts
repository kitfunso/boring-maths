/**
 * HourlyToSalaryCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculateHourlyToSalary } from '../../src/components/calculators/HourlyToSalary/calculations';
import { getDefaultInputs } from '../../src/components/calculators/HourlyToSalary/types';

describe('HourlyToSalaryCalculator', () => {
  describe('calculateHourlyToSalary', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateHourlyToSalary(inputs);

      expect(result.currency).toBe('USD');
      expect(result.grossAnnual).toBe(74880);
      expect(result.netAnnual).toBe(57657.6);
      expect(result.grossMonthly).toBe(6240);
      expect(result.netMonthly).toBe(4804.8);
      expect(result.grossBiWeekly).toBe(2880);
      expect(result.netBiWeekly).toBe(2217.6);
      expect(result.grossWeekly).toBe(1440);
    });

    it.each([
      // 2026, single, 74,880: income tax 7,643.60 + payroll tax 5,728.32 + 5% state 3,744
      ['USD', 74880, 7643.6 + 5728.32 + 3744],
      // 2026 to 2027, 49,920: 20% tax and 8% National Insurance above 12,570
      ['GBP', 49920, (49920 - 12570) * 0.28],
    ] as const)('%s default rate fits an employee on the default pay', (currency, gross, tax) => {
      const inputs = getDefaultInputs(currency);

      expect(calculateHourlyToSalary(inputs).grossAnnual).toBe(gross);
      expect(Math.abs(inputs.taxRate - tax / gross)).toBeLessThan(0.005);
    });

    it('two weeks of pay is twice the weekly pay, also with unpaid weeks', () => {
      const inputs = { ...getDefaultInputs(), hourlyRate: 25, weeksPerYear: 50 };
      const result = calculateHourlyToSalary(inputs);

      expect(result.grossWeekly).toBe(1000);
      expect(result.grossBiWeekly).toBe(2000);
      expect(result.grossAnnual).toBe(50000);
    });

    it.each([
      ['no weeks', { weeksPerYear: 0 }],
      ['no hours', { hoursPerWeek: 0 }],
      ['negative rate', { hourlyRate: -20 }],
      ['tax above 100%', { taxRate: 1.5 }],
    ])('gives finite figures of zero or more with %s', (_, change) => {
      const { currency, ...figures } = calculateHourlyToSalary({
        ...getDefaultInputs(),
        ...change,
      });

      expect(currency).toBe('USD');
      for (const value of Object.values(figures)) {
        expect(Number.isFinite(value)).toBe(true);
        expect(value).toBeGreaterThanOrEqual(0);
      }
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.hourlyRate = 0;

      const result = calculateHourlyToSalary(inputs);

      expect(result).toBeDefined();
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.hoursPerWeek = 4000;

      const result = calculateHourlyToSalary(inputs);

      expect(result).toBeDefined();
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateHourlyToSalary(inputs);
      const result2 = calculateHourlyToSalary(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
