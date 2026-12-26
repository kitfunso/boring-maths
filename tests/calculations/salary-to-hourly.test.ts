/**
 * SalaryToHourlyCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculateSalaryToHourly } from '../../src/components/calculators/SalaryToHourly/calculations';
import { getDefaultInputs } from '../../src/components/calculators/SalaryToHourly/types';

describe('SalaryToHourlyCalculator', () => {
  describe('calculateSalaryToHourly', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateSalaryToHourly(inputs);

      expect(result.currency).toBe('USD');
      expect(result.standardHourlyRate).toBeCloseTo(31.25, 2);
      expect(result.actualHourlyRate).toBeCloseTo(30.73, 2);
      expect(result.totalCompHourlyRate).toBeCloseTo(36.41, 2);
      expect(result.totalCompensation).toBe(77000);
      expect(result.actualHoursPerYear).toBe(2115);
      expect(result.standardHoursPerYear).toBe(2080);
      expect(result.extraHoursPerYear).toBe(235);
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.annualSalary = 0;

      const result = calculateSalaryToHourly(inputs);

      expect(result).toBeDefined();
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.annualSalary = 6500000;

      const result = calculateSalaryToHourly(inputs);

      expect(result).toBeDefined();
    });

    it('4 unpaid weeks lower the pay as well as the hours', () => {
      const result = calculateSalaryToHourly({ ...getDefaultInputs(), unpaidTimeOff: 4 });

      // 65,000 x 48 / 52 = 60,000 over 43 weeks x 45 hours = 1,935 hours
      expect(result.unpaidLeaveCost).toBe(5000);
      expect(result.actualHourlyRate).toBeCloseTo(31.01, 2);
      expect(result.totalCompensation).toBe(72000);
      expect(result.comparison.hourlyAt40).toBeCloseTo(34.88, 2);
    });

    it('50 hours at 65,000 is 27.66 with the default leave and 25 without', () => {
      const at50 = { ...getDefaultInputs(), hoursPerWeek: 50 };
      expect(calculateSalaryToHourly(at50).actualHourlyRate).toBeCloseTo(27.66, 2);
      expect(
        calculateSalaryToHourly({ ...at50, ptoDays: 0, paidHolidays: 0 }).actualHourlyRate
      ).toBe(25);
    });

    it.each([
      ['no salary', { annualSalary: 0 }],
      ['52 unpaid weeks', { unpaidTimeOff: 52 }],
      ['60 unpaid weeks', { unpaidTimeOff: 60 }],
      ['300 days of leave', { ptoDays: 300 }],
      ['no hours', { hoursPerWeek: 0 }],
      ['negative salary', { annualSalary: -5000 }],
      ['negative leave', { ptoDays: -10, paidHolidays: -10, unpaidTimeOff: -4 }],
      ['empty fields', { annualSalary: NaN, ptoDays: NaN, benefitsValue: NaN }],
    ])('gives a real figure of zero or more: %s', (_, change) => {
      const { currency, comparison, ...rest } = calculateSalaryToHourly({
        ...getDefaultInputs(),
        ...change,
      });
      expect(currency).toBe('USD');
      for (const value of [...Object.values(rest), ...Object.values(comparison)]) {
        expect(Number.isFinite(value)).toBe(true);
        expect(value).toBeGreaterThanOrEqual(0);
      }
      expect(rest.effectiveWeeksWorked).toBeLessThanOrEqual(52);
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateSalaryToHourly(inputs);
      const result2 = calculateSalaryToHourly(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
