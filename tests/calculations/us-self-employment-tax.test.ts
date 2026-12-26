/**
 * UsSelfEmploymentTaxCalculator Calculator - Unit Tests
 */

import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { calculateSelfEmploymentTax } from '../../src/components/calculators/USSelfEmploymentTaxCalculator/calculations';
import { getDefaultInputs } from '../../src/components/calculators/USSelfEmploymentTaxCalculator/types';

// The figures below are the 2026 ones; rates-2027-*.test.ts covers the switch
beforeAll(() => {
  vi.setSystemTime(new Date('2026-12-24T12:00:00'));
});
afterAll(() => {
  vi.useRealTimers();
});

describe('UsSelfEmploymentTaxCalculator', () => {
  describe('calculateSelfEmploymentTax', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateSelfEmploymentTax(inputs);

      expect(result.netSelfEmployment).toBe(70000);
      expect(result.selfEmploymentTax).toBeCloseTo(9890.69, 2);
      expect(result.socialSecurityTax).toBeCloseTo(8015.98, 2);
      expect(result.medicareTax).toBeCloseTo(1874.71, 2);
      expect(result.additionalMedicareTax).toBe(0);
      expect(result.halfSETaxDeduction).toBe(4945);
      // QBI: 20% of 65,054.66 capped at 20% of 48,954.66 taxable = 9,790.93
      expect(result.qbiDeduction).toBe(9791);
      expect(result.taxableIncome).toBe(39164);
      // 12,400 x 10% + 26,763.73 x 12%
      expect(result.federalIncomeTax).toBeCloseTo(4451.65, 2);
    });

    it('should use the 125,000 Additional Medicare threshold for married filing separately', () => {
      const inputs = getDefaultInputs();
      inputs.selfEmploymentIncome = 150000;
      inputs.businessExpenses = 0;

      inputs.filingStatus = 'married_separately';
      // 0.9% x (150,000 x 92.35% - 125,000) = 0.9% x 13,525
      expect(calculateSelfEmploymentTax(inputs).additionalMedicareTax).toBeCloseTo(121.73, 2);

      inputs.filingStatus = 'single';
      expect(calculateSelfEmploymentTax(inputs).additionalMedicareTax).toBe(0);
    });

    it('lets W-2 wages use up the wage base and the Additional Medicare threshold', () => {
      const inputs = getDefaultInputs();
      inputs.selfEmploymentIncome = 50000;
      inputs.businessExpenses = 0;
      inputs.ownWages = 184500;

      const result = calculateSelfEmploymentTax(inputs);
      expect(result.socialSecurityTax).toBe(0);
      // Single threshold 200,000 less 184,500 of wages leaves 15,500 for SE earnings of 46,175
      expect(result.additionalMedicareTax).toBeCloseTo((46175 - 15500) * 0.009, 2);
    });

    it('takes tax already withheld from paychecks off the quarterly payment', () => {
      const inputs = {
        ...getDefaultInputs(),
        selfEmploymentIncome: 50000,
        businessExpenses: 0,
        ownWages: 60000,
        taxWithheld: 5020,
      };
      const result = calculateSelfEmploymentTax(inputs);
      // SE 7,064.775 + income tax 12,548.2998 = 19,613.0748; less 5,020, over 4
      expect(result.totalTax).toBeCloseTo(19613.07, 2);
      expect(result.quarterlyPayment).toBe(3648);
      // 110,000 - 19,613.07 - 60,000 x 7.65%
      expect(result.afterTaxIncome).toBe(85797);
      expect(calculateSelfEmploymentTax({ ...inputs, taxWithheld: 99999 }).quarterlyPayment).toBe(
        0
      );
    });

    it("does not let a spouse's wages, rent or a pension use up the Social Security base", () => {
      const inputs = {
        ...getDefaultInputs(),
        filingStatus: 'married_jointly' as const,
        selfEmploymentIncome: 100000,
        businessExpenses: 0,
      };
      // 92,350 x 12.4%
      const spouse = calculateSelfEmploymentTax({ ...inputs, spouseWages: 150000 });
      expect(spouse.socialSecurityTax).toBeCloseTo(11451.4, 2);
      const rent = calculateSelfEmploymentTax({ ...inputs, otherIncome: 120000 });
      expect(rent.socialSecurityTax).toBeCloseTo(11451.4, 2);
      // A spouse amount left over from a joint entry is ignored for a single filer
      const single = { ...inputs, filingStatus: 'single' as const };
      expect(calculateSelfEmploymentTax({ ...single, spouseWages: 150000 })).toEqual(
        calculateSelfEmploymentTax(single)
      );
    });

    it('takes a business loss off other income (Pub. 334) and charges no SE tax', () => {
      const result = calculateSelfEmploymentTax({
        ...getDefaultInputs(),
        selfEmploymentIncome: 5000,
        businessExpenses: 15000,
        ownWages: 60000,
      });
      // 50,000 - 16,100 = 33,900: 1,240 + 21,500 x 12%
      expect(result.netSelfEmployment).toBe(-10000);
      expect(result.selfEmploymentTax).toBe(0);
      expect(result.federalIncomeTax).toBeCloseTo(3820, 2);
    });

    it('measures the effective rate against income after expenses', () => {
      // 14,342.33 / 70,000
      expect(calculateSelfEmploymentTax(getDefaultInputs()).effectiveRate).toBeCloseTo(20.49, 2);
    });

    it.each([NaN, -5000])('reads %s in any box as 0', (bad) => {
      const base = { ...getDefaultInputs(), selfEmploymentIncome: 0, businessExpenses: 0 };
      const result = calculateSelfEmploymentTax({
        ...base,
        selfEmploymentIncome: bad,
        businessExpenses: bad,
        ownWages: bad,
        otherIncome: bad,
        taxWithheld: bad,
      });
      expect(result).toEqual(calculateSelfEmploymentTax(base));
      expect(result.effectiveRate).toBe(0);
    });

    it('should list the 2026 quarterly due dates', () => {
      const result = calculateSelfEmploymentTax(getDefaultInputs());

      expect(result.quarterlyDueDates).toEqual([
        'April 15, 2026',
        'June 15, 2026',
        'September 15, 2026',
        'January 15, 2027',
      ]);
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.selfEmploymentIncome = 0;

      const result = calculateSelfEmploymentTax(inputs);

      expect(result).toBeDefined();
      expect(typeof result.netSelfEmployment).toBe('number');
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.selfEmploymentIncome = 8000000;

      const result = calculateSelfEmploymentTax(inputs);

      expect(result).toBeDefined();
      expect(typeof result.netSelfEmployment).toBe('number');
      expect(isFinite(result.netSelfEmployment)).toBe(true);
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateSelfEmploymentTax(inputs);
      const result2 = calculateSelfEmploymentTax(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
