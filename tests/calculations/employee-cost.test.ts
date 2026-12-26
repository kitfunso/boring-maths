/**
 * EmployeeCostCalculator Calculator - Unit Tests
 */

import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { calculateEmployeeCost } from '../../src/components/calculators/EmployeeCost/calculations';
import { getDefaultInputs } from '../../src/components/calculators/EmployeeCost/types';

// The figures below are the 2026 ones; rates-2027-*.test.ts covers the switch
beforeAll(() => {
  vi.setSystemTime(new Date('2026-12-24T12:00:00'));
});
afterAll(() => {
  vi.useRealTimers();
});

describe('EmployeeCostCalculator', () => {
  describe('calculateEmployeeCost', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateEmployeeCost(inputs);

      expect(result.currency).toBe('USD');
      expect(result.totalAnnualCost).toBe(84990);
      expect(result.trueHourlyCost).toBeCloseTo(45.21, 2);
      expect(result.monthlyBurdenCost).toBe(7083);
      expect(result.burdenMultiplier).toBeCloseTo(1.42, 2);
      expect(result.billableRate).toBeCloseTo(64.58, 2);
      expect(result.costPerWorkingDay).toBe(362);
      expect(result.actualWorkingHours).toBe(1880);
    });

    it.each([
      // 15% above 5,000 a year (HMRC 2026 to 2027)
      ['GBP', 25000, 3000],
      ['GBP', 45000, 6000],
      ['GBP', 5000, 0],
      ['GBP', 5001, 0],
      // 6.2% up to 184,500 and 1.45% on all pay (IRS Publication 15, 2026)
      ['USD', 184500, 14114],
      ['USD', 250000, 15064],
      ['EUR', 51000, 10200],
    ] as const)('%s payroll tax on %i is %i', (currency, annualSalary, tax) => {
      const result = calculateEmployeeCost({ ...getDefaultInputs(currency), annualSalary });

      expect(result.salaryVsTotalCost.taxes).toBe(tax);
    });

    it('the hourly multiplier compares the two hourly rates', () => {
      const result = calculateEmployeeCost(getDefaultInputs());

      // 45.21 true against 28.85 nominal; 1.42 is total cost over salary
      expect(result.hourlyMultiplier).toBe(1.57);
      expect(result.burdenMultiplier).toBe(1.42);
    });

    it('UK statutory leave is 28 days with the 8 bank holidays inside', () => {
      const result = calculateEmployeeCost(getDefaultInputs('GBP'));

      expect(result.actualWorkingHours).toBe((260 - 28) * 8);
    });

    it.each([
      ['no salary', { annualSalary: 0 }],
      ['negative salary', { annualSalary: -100 }],
      [
        'nothing at all',
        {
          annualSalary: 0,
          healthInsurance: 0,
          trainingBudget: 0,
          equipmentCost: 0,
          officeCost: 0,
          otherBenefits: 0,
        },
      ],
    ])('shows no Infinity or NaN with %s', (_, change) => {
      const result = calculateEmployeeCost({ ...getDefaultInputs(), ...change });

      expect(result.burdenMultiplier).toBe(0);
      expect(result.hourlyMultiplier).toBe(0);
      expect(JSON.stringify(result)).not.toMatch(/null|NaN|Infinity/);
      expect(result.totalAnnualCost).toBeGreaterThanOrEqual(0);
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.annualSalary = 0;

      const result = calculateEmployeeCost(inputs);

      expect(result).toBeDefined();
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.annualSalary = 6000000;

      const result = calculateEmployeeCost(inputs);

      expect(result).toBeDefined();
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateEmployeeCost(inputs);
      const result2 = calculateEmployeeCost(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
