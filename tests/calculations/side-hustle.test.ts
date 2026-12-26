/**
 * SideHustleCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculateSideHustle } from '../../src/components/calculators/SideHustle/calculations';
import { getDefaultInputs } from '../../src/components/calculators/SideHustle/types';
import { calculateUKTax } from '../../src/components/calculators/UKTaxCalculator/calculations';
import { getDefaultInputs as getUKTaxDefaults } from '../../src/components/calculators/UKTaxCalculator/types';

describe('SideHustleCalculator', () => {
  describe('calculateSideHustle', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateSideHustle(inputs);

      expect(result.currency).toBe('USD');
      expect(result.monthlyGrossProfit).toBe(1200);
      expect(result.monthlyNetProfit).toBe(840);
      expect(result.annualNetProfit).toBe(10080);
      expect(result.hoursPerMonth).toBeCloseTo(43.3, 1);
      expect(result.effectiveHourlyRate).toBeCloseTo(19.4, 1);
      expect(result.opportunityCost).toBeCloseTo(757.75, 1);
      expect(result.netVsMainJob).toBeCloseTo(82.25, 1);
    });

    it('compares both jobs after tax, so equal pay before tax is a tie', () => {
      const inputs = getDefaultInputs();
      const result = calculateSideHustle({
        ...inputs,
        monthlyRevenue: 300 + 25 * 43.3, // costs plus the main job pay for the same hours
      });
      expect(result.netVsMainJob).toBe(0);
      expect(calculateSideHustle(inputs).beatsMainJob).toBe(true); // 27.71 against 25 before tax
    });

    // GOV.UK 2026/27: 20% to 50,270, 40% above; Class 4 only from 12,570 of side profit.
    it('presets the UK tax that the side profit adds to the main job', () => {
      const inputs = getDefaultInputs('GBP');
      const tax = (grossSalary: number) =>
        calculateUKTax({ ...getUKTaxDefaults(), grossSalary, pensionRate: 0 }).incomeTax;
      const mainPay = inputs.mainJobHourlyRate * 2080;
      const sideProfit = calculateSideHustle(inputs).monthlyGrossProfit * 12;
      const added = tax(mainPay + sideProfit) - tax(mainPay);
      expect(inputs.taxRate).toBeCloseTo(added / sideProfit, 2);
    });

    it('breaks even where the net profit is zero', () => {
      const inputs = getDefaultInputs();
      const { breakEvenRevenue } = calculateSideHustle(inputs);
      const atBreakEven = calculateSideHustle({ ...inputs, monthlyRevenue: breakEvenRevenue });
      expect(breakEvenRevenue).toBe(300);
      expect(atBreakEven.monthlyNetProfit).toBe(0);
    });

    it.each([
      ['a loss is shown in full', { monthlyRevenue: 100 }, -200],
      ['a tax rate over 100% takes all the profit and no more', { taxRate: 2 }, 0],
    ])('%s', (_name, change, net) => {
      const result = calculateSideHustle({ ...getDefaultInputs(), ...change });
      expect(result.monthlyNetProfit).toBe(net);
      expect(Number.isFinite(result.breakEvenRevenue)).toBe(true);
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.monthlyRevenue = 0;

      const result = calculateSideHustle(inputs);

      expect(result).toBeDefined();
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.monthlyRevenue = 150000;

      const result = calculateSideHustle(inputs);

      expect(result).toBeDefined();
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateSideHustle(inputs);
      const result2 = calculateSideHustle(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
