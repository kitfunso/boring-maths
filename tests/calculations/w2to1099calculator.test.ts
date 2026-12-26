/**
 * W2to1099calculatorCalculator Calculator - Unit Tests
 */

import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { calculateW2To1099 } from '../../src/components/calculators/W2To1099Calculator/calculations';
import { getDefaultInputs } from '../../src/components/calculators/W2To1099Calculator/types';

// The figures below are the 2026 ones; rates-2027-*.test.ts covers the switch
beforeAll(() => {
  vi.setSystemTime(new Date('2026-12-24T12:00:00'));
});
afterAll(() => {
  vi.useRealTimers();
});

describe('W2to1099calculatorCalculator', () => {
  describe('calculateW2To1099', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateW2To1099(inputs);

      expect(result.w2HourlyRate).toBe(50);
      expect(result.w2AnnualSalary).toBe(104000);
      // Take-home to match: 104,000 - 7,956 FICA + 7,200 + 4,160 + 8,000 + 2,000 = 117,404
      // Profit 117,404 / (1 - 0.9235 x 0.153) = 136,722.17, SE tax 19,318.17; plus 3,600 expenses
      expect(result.equivalent1099Annual).toBe(140322);
      // 140,322.17 / 1,768 billed hours
      expect(result.equivalent1099Hourly).toBeCloseTo(79.37, 2);
      expect(result.multiplier).toBeCloseTo(1.59, 2);
      expect(result.selfEmploymentTax).toBe(19318);
      expect(result.employerFicaLoss).toBe(7956);
      expect(result.healthInsuranceCost).toBe(7200);
    });

    it('should cap Social Security at the 2026 wage base but not Medicare', () => {
      const inputs = getDefaultInputs();
      inputs.inputMode = 'salary';
      inputs.w2AnnualSalary = 250000;

      const result = calculateW2To1099(inputs);

      // Take-home 250,000 - 15,514 + 7,200 + 10,000 + 19,230.77 + 2,000 = 272,916.77
      // SE = 12.4% x 184,500 + 2.9% x E + 0.9% x (E - 200,000), E = 92.35% of profit 304,687.15
      expect(result.selfEmploymentTax).toBe(31770);
      expect(result.equivalent1099Annual).toBe(308287);
      // Employer pays 6.2% x 184,500 + 1.45% x 250,000
      expect(result.employerFicaLoss).toBe(15064);
    });

    it('asks for no more than the salary, extra SE tax and expenses when there are no benefits', () => {
      const result = calculateW2To1099({
        ...getDefaultInputs(),
        healthInsuranceMonthly: 0,
        retirement401kMatch: 0,
        ptoDays: 0,
        otherBenefitsAnnual: 0,
      });
      // (104,000 - 7,956) / 0.8587045 + 3,600 = 115,447.6; / 1,768
      expect(result.equivalent1099Annual).toBe(115448);
      expect(result.equivalent1099Hourly).toBeCloseTo(65.3, 2);
    });

    it('does not add paid days off on top of the W2 salary that pays them', () => {
      const inputs = getDefaultInputs();
      // 104,000 + 7,956 + 7,200 + 4,160 + 2,000
      expect(calculateW2To1099(inputs).totalW2Value).toBe(125316);
      expect(calculateW2To1099({ ...inputs, ptoDays: 0 }).totalW2Value).toBe(125316);
    });

    it.each([40000, 104000, 250000, 1000000])(
      'adds the breakdown up to the totals at %i',
      (pay) => {
        const inputs = { ...getDefaultInputs(), inputMode: 'salary' as const, w2AnnualSalary: pay };
        const result = calculateW2To1099(inputs);
        const sum = (key: 'w2Value' | 'contractorCost') =>
          result.breakdown.reduce((total, row) => total + row[key], 0);
        expect(sum('contractorCost')).toBeCloseTo(result.equivalent1099Annual, 0);
        expect(sum('w2Value')).toBeCloseTo(result.totalW2Value, 0);
      }
    );

    it('has no state input, since income tax is left out on both sides', () => {
      expect(getDefaultInputs()).not.toHaveProperty('state');
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.w2HourlyRate = 0;

      const result = calculateW2To1099(inputs);

      expect(result).toBeDefined();
      expect(typeof result.w2HourlyRate).toBe('number');
    });

    it('reads a cleared or negative benefit as 0', () => {
      const zero = calculateW2To1099({ ...getDefaultInputs(), healthInsuranceMonthly: 0 });
      for (const healthInsuranceMonthly of [NaN, -600]) {
        expect(calculateW2To1099({ ...getDefaultInputs(), healthInsuranceMonthly })).toEqual(zero);
      }
      const noPay = calculateW2To1099({ ...getDefaultInputs(), w2HourlyRate: NaN });
      expect(noPay.equivalent1099Hourly).toBe(0);
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.w2AnnualSalary = 10400000;

      const result = calculateW2To1099(inputs);

      expect(result).toBeDefined();
      expect(typeof result.w2HourlyRate).toBe('number');
      expect(isFinite(result.w2HourlyRate)).toBe(true);
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateW2To1099(inputs);
      const result2 = calculateW2To1099(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
