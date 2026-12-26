/**
 * UK100kTaxTrap Calculator - Unit Tests
 */

import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { calculateUK100kTax } from '../../src/components/calculators/UK100kTaxTrapCalculator/calculations';
import { getDefaultInputs } from '../../src/components/calculators/UK100kTaxTrapCalculator/types';

beforeAll(() => vi.setSystemTime(new Date('2026-12-24T12:00:00')));
afterAll(() => vi.useRealTimers());

describe('UK100kTaxTrapCalculator', () => {
  describe('calculateUK100kTax', () => {
    it('should calculate with default inputs (110k salary)', () => {
      const inputs = getDefaultInputs();

      const result = calculateUK100kTax(inputs);

      expect(result.totalIncome).toBe(110000);
      expect(result.incomeTax).toBeGreaterThan(0);
      expect(result.nationalInsurance).toBeGreaterThan(0);
      expect(result.takeHomePay).toBeGreaterThan(0);
      expect(result.takeHomePay).toBeLessThan(110000);
      // At 110k, should be in the tax trap zone
      expect(result.personalAllowanceLost).toBeGreaterThan(0);
      expect(result.effectiveTaxRate).toBeGreaterThan(0);
    });

    it('should handle zero salary', () => {
      const inputs = getDefaultInputs();
      inputs.grossSalary = 0;

      const result = calculateUK100kTax(inputs);

      expect(result.totalIncome).toBe(0);
      expect(result.incomeTax).toBe(0);
      expect(result.takeHomePay).toBeLessThanOrEqual(0);
    });

    it('should handle large salary', () => {
      const inputs = getDefaultInputs();
      inputs.grossSalary = 500000;

      const result = calculateUK100kTax(inputs);

      expect(result.totalIncome).toBe(500000);
      expect(result.incomeTax).toBeGreaterThan(0);
      expect(result.takeHomePay).toBeGreaterThan(0);
      expect(isFinite(result.takeHomePay)).toBe(true);
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateUK100kTax(inputs);
      const result2 = calculateUK100kTax(inputs);

      expect(result1).toEqual(result2);
    });

    // GOV.UK 2026/27, income after allowances: "Up to £37,700" at 20%, "£37,701 to £125,140" at 40%
    it.each([
      ['england', 100000, 0, 27432, 68557, 0],
      ['england', 110000, 5, 30132, 70267, 2790], // the defaults: 4,500 x 62%
      ['england', 120000, 0, 39432, 76157, 12400], // 20,000 x 62%
      ['england', 125140, 0, 42516, 78111, 15586], // tax and NI are each rounded to the pound
      ['england', 130000, 0, 44703, 80686, 17871],
      ['scotland', 120000, 0, 44232, 71357, 13900], // 20,000 x 69.5%
    ] as const)(
      '%s, salary %i, %i percent pension: tax %i, take-home %i, saving %i',
      (taxRegion, grossSalary, currentPensionPercent, tax, takeHome, saved) => {
        const result = calculateUK100kTax({
          ...getDefaultInputs(),
          taxRegion,
          grossSalary,
          currentPensionPercent,
        });
        expect(result.incomeTax).toBe(tax);
        expect(result.takeHomePay).toBe(takeHome);
        expect(result.annualTaxSaved).toBe(saved);
      }
    );

    // GOV.UK annual allowance: "£60,000 this tax year", cut by £1 for every £2 of adjusted income over £260,000
    it.each([
      [150000, 50000, 12570],
      [160000, 60000, 12570],
      [161000, 60000, 12070],
      [180000, 60000, 2570],
      [200000, 60000, 0],
      [300000, 40000, 0],
      [500000, 10000, 0],
    ])('salary %i: pension of %i leaves an allowance of %i', (grossSalary, pension, allowance) => {
      const result = calculateUK100kTax({
        ...getDefaultInputs(),
        grossSalary,
        currentPensionPercent: 0,
      });
      expect(result.optimalPensionContribution).toBe(pension);
      expect(result.optimizedPersonalAllowance).toBe(allowance);
    });

    it.each([
      [110000, 20000, 27.3],
      [113000, 0, 11.6], // 11.5 would leave £5 in the trap
      [170000, 0, 35.2], // the £60,000 annual allowance; 35.3 would go over it
    ])(
      'salary %i with bonus %i: the advised %d percent of salary, typed in the box, does the job',
      (grossSalary, bonusIncome, percent) => {
        const inputs = { ...getDefaultInputs(), grossSalary, bonusIncome };
        const advice = calculateUK100kTax(inputs);
        expect(advice.optimalPensionPercent).toBe(percent);
        const after = calculateUK100kTax({ ...inputs, currentPensionPercent: percent });
        expect(after.currentPensionContribution).toBeLessThanOrEqual(60000);
        expect(after.personalAllowance >= 12570 || after.taxableIncome > 110000).toBe(true);
      }
    );

    it('with a student loan, the rows of the comparison add up to the take-home change', () => {
      const { comparison } = calculateUK100kTax({
        ...getDefaultInputs(),
        studentLoanPlan: 'plan1',
      });
      const change = (label: string) => comparison.find((row) => row.label === label)!.difference;
      expect(change('Student Loan')).toBe(-405); // 9% of the 4,500 that goes to the pension
      const deductions =
        change('Income Tax') + change('National Insurance') + change('Student Loan');
      expect(change('Take-Home Pay')).toBe(change('Taxable Income') - deductions);
    });

    // GOV.UK: 8% from £12,570 to £50,270 and 2% above, on all pay from the job
    it.each([
      [90000, 20000, 5, 4121], // NI on 105,500
      [60000, 60000, 0, 4411], // NI on 120,000; the 20,000 pension then saves 2% and not 8%
    ])(
      'NI on salary %i with bonus %i and %i percent pension is %i',
      (salary, bonus, pension, ni) => {
        const result = calculateUK100kTax({
          ...getDefaultInputs(),
          grossSalary: salary,
          bonusIncome: bonus,
          currentPensionPercent: pension,
        });
        expect(result.nationalInsurance).toBe(ni);
        const niRow = result.comparison.find((row) => row.label === 'National Insurance');
        expect(niRow?.optimized).toBe(4011);
      }
    );

    it.each([
      [100000, 'england', 'none', 0.62],
      [110000, 'england', 'none', 0.62],
      [110000, 'scotland', 'none', 0.695], // 45% x 1.5 + 2%
      [125140, 'england', 'none', 0.47],
      [125140, 'scotland', 'none', 0.5],
      [50270, 'england', 'none', 0.42],
      [12570, 'england', 'none', 0.28],
      [110000, 'england', 'postgrad', 0.68],
      [110000, 'england', 'plan2', 0.71],
      [20000, 'england', 'plan2', 0.28], // under the £29,385 threshold
    ] as const)(
      'the next pound on %i in %s with loan %s costs %d',
      (salary, region, plan, rate) => {
        const result = calculateUK100kTax({
          ...getDefaultInputs(),
          grossSalary: salary,
          taxRegion: region,
          studentLoanPlan: plan,
          currentPensionPercent: 0,
        });
        expect(result.marginalTaxRate).toBeCloseTo(rate, 6);
      }
    );

    it.each([
      [120000, 'england', 4000], // 10,000 of allowance x 40%
      [120000, 'scotland', 4500], // 10,000 x 45%
      [100000, 'scotland', 0],
    ] as const)('allowance lost on %i in %s costs %i', (salary, region, cost) => {
      const result = calculateUK100kTax({
        ...getDefaultInputs(),
        grossSalary: salary,
        taxRegion: region,
        currentPensionPercent: 0,
      });
      expect(result.taxTrapCost).toBe(cost);
    });

    it.each([
      [0, 0, 5],
      [0, 120000, 5],
      [-50000, 0, 5],
      [110000, -20000, 5],
      [110000, 0, -5],
      [110000, 0, 150],
      [NaN, 0, 5],
      [1e9, 0, 5],
    ])(
      'salary %d, bonus %d, pension %d gives real numbers, none below zero',
      (salary, bonus, pension) => {
        const { comparison, taxBreakdown, ...numbers } = calculateUK100kTax({
          ...getDefaultInputs(),
          grossSalary: salary,
          bonusIncome: bonus,
          currentPensionPercent: pension,
        });
        for (const [key, value] of Object.entries(numbers)) {
          expect(Number.isFinite(Number(value)), key).toBe(true);
          expect(Number(value), key).toBeGreaterThanOrEqual(0);
        }
        expect(comparison.every((row) => Number.isFinite(row.difference))).toBe(true);
        expect(taxBreakdown.every((band) => band.taxPaid > 0)).toBe(true);
      }
    );
  });
});
