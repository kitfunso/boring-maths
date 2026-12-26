/**
 * ConsultingRateCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculateConsultingRate } from '../../src/components/calculators/ConsultingRate/calculations';
import {
  getDefaultInputs,
  UK_TAX_SHARES,
} from '../../src/components/calculators/ConsultingRate/types';
import { contractorTax } from '../../src/components/calculators/ContractorVsEmployeeCalculator/taxModels';

describe('ConsultingRateCalculator', () => {
  describe('calculateConsultingRate', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateConsultingRate(inputs);

      expect(result.currency).toBe('USD');
      expect(result.hourlyRate).toBe(196);
      expect(result.dayRate).toBe(1567);
      expect(result.weekRate).toBe(7833);
      expect(result.monthlyRetainer).toBe(22045);
      expect(result.minimumHourlyRate).toBe(157);
      expect(result.annualRevenueNeeded).toBe(244380);
      expect(result.billableHoursPerYear).toBe(1248);
    });

    it('leaves the asked take-home after both taxes, costs and the margin', () => {
      const inputs = getDefaultInputs();
      const revenue = calculateConsultingRate(inputs).annualRevenueNeeded;

      const costs =
        inputs.businessExpenses + inputs.healthInsurance + inputs.retirementContributions;
      const taxed = revenue * (1 - inputs.profitMargin / 100) - costs;
      const taxRate = (inputs.incomeTaxRate + inputs.selfEmploymentTaxRate) / 100;
      expect(taxed * (1 - taxRate)).toBeCloseTo(100000, 0);
    });

    it('writes no NaN in the tips when every money box is empty', () => {
      const { insights } = calculateConsultingRate({
        ...getDefaultInputs(),
        desiredAnnualIncome: 0,
        businessExpenses: 0,
        healthInsurance: 0,
        retirementContributions: 0,
      });
      expect(insights.join(' ')).not.toContain('NaN');
    });

    it('bills the retainer on the same hours as the hourly rate', () => {
      const inputs = getDefaultInputs();
      const result = calculateConsultingRate(inputs);

      const months = inputs.weeksPerYear / 4.33;
      expect(Math.abs(result.monthlyRetainer * months - result.annualRevenueNeeded)).toBeLessThan(
        20
      );
    });

    // GOV.UK 2026/27, read 2026-12-24: Class 4 is "6% on profits over £12,570 up to £50,270",
    // then 2%; income tax is 40% over 50,270 and the allowance tapers away from 100,000.
    it('presets UK rates that leave the asked take-home after the real tax', () => {
      const uk = {
        currency: 'GBP',
        filingStatus: 'single',
        stateTaxRate: 0,
        euCountry: 'DE',
        selfEmployedSocialRate: 0,
        year: 2026,
      } as const;
      const d = getDefaultInputs('GBP');
      const preset = {
        takeHome: d.desiredAnnualIncome,
        incomeTax: d.incomeTaxRate,
        class4: d.selfEmploymentTaxRate,
      };
      for (const { takeHome, incomeTax, class4 } of [...UK_TAX_SHARES, preset]) {
        const profit = takeHome / (1 - (incomeTax + class4) / 100);
        const real = contractorTax(profit, 0, 0, uk);
        expect(Math.abs(profit - real.incomeTax - real.socialTax - takeHome)).toBeLessThan(400);
        expect(Math.abs(real.socialTax - (profit * class4) / 100)).toBeLessThan(400);
      }
    });

    it('compares with the hourly pay of an employee on the same income', () => {
      const result = calculateConsultingRate(getDefaultInputs());
      // 195.82 an hour against 100,000 / 2,080 = 48.08
      expect(result.employeeEquivalent.multiplierVsEmployee).toBe(4.1);
      expect(result.insights[0]).toContain('4.1x');
    });

    it('prints no Infinity when the income box is empty', () => {
      const result = calculateConsultingRate({ ...getDefaultInputs(), desiredAnnualIncome: 0 });
      expect(JSON.stringify(result)).not.toMatch(/Infinity|NaN|null/);
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.desiredAnnualIncome = 0;

      const result = calculateConsultingRate(inputs);

      expect(result).toBeDefined();
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.desiredAnnualIncome = 10000000;

      const result = calculateConsultingRate(inputs);

      expect(result).toBeDefined();
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateConsultingRate(inputs);
      const result2 = calculateConsultingRate(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
