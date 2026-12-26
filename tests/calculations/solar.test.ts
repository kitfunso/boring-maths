/**
 * SolarCalculator Calculator - Unit Tests
 */

import { afterAll, beforeAll, describe, it, expect, vi } from 'vitest';
import { calculateSolar } from '../../src/components/calculators/SolarCalculator/calculations';
import {
  estimateSystemCost,
  getDefaultInputs,
  withSystemSize,
} from '../../src/components/calculators/SolarCalculator/types';

describe('SolarCalculator', () => {
  beforeAll(() => vi.setSystemTime(new Date('2026-12-24T12:00:00')));
  afterAll(() => vi.useRealTimers());

  describe('calculateSolar', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateSolar(inputs);

      expect(result.currency).toBe('USD');
      expect(result.annualProductionKwh).toBe(10859);
      expect(result.monthlyProductionKwh).toBe(905);
      expect(result.coveragePercent).toBe(91);
      expect(result.grossCost).toBe(19250);
      expect(result.federalCredit).toBe(0);
      expect(result.stateCredit).toBe(0);
      expect(result.totalIncentives).toBe(0);
      expect(result.netCost).toBe(19250);
    });

    it('still takes a typed federal credit off the cost', () => {
      const result = calculateSolar({ ...getDefaultInputs(), federalTaxCredit: 30 });

      expect(result.federalCredit).toBe(5775);
      expect(result.netCost).toBe(13475);
    });

    it.each([
      // usage = bill x 12 / rate; the surplus earns the export rate and not the full rate
      ['GBP default', getDefaultInputs('GBP'), 1200 + (7601 - 4000) * 0.12],
      ['GBP, no export pay', { ...getDefaultInputs('GBP'), exportRate: 0 }, 1200],
      ['USD default, below the bill', getDefaultInputs('USD'), 10859 * 0.18],
    ])('year 1 saving stops at the bill plus export pay: %s', (_, inputs, expected) => {
      expect(calculateSolar(inputs).firstYearSavings).toBe(Math.round(expected));
    });

    it('says that self-use is assumed, unless surplus earns the full rate', () => {
      const tips = (exportRate: number) =>
        calculateSolar({ ...getDefaultInputs('GBP'), exportRate }).tips.join();

      expect(tips(0.12)).toContain('your real savings are lower');
      expect(tips(0.3)).not.toContain('your real savings are lower');
    });

    it('panels lose 0.5% of their output each year', () => {
      const flat = { ...getDefaultInputs(), annualRateIncrease: 0 };
      const result = calculateSolar(flat);

      // 10,859 kWh x 0.18 x (1 - 0.995^25) / 0.005
      const expected = (10859 * 0.18 * (1 - 0.995 ** 25)) / 0.005;
      expect(Math.abs(result.lifetimeSavings - expected)).toBeLessThan(1);
      expect(calculateSolar(getDefaultInputs()).lifetimeSavings).toBe(66636);
    });

    it('CO2 uses the 2023 US grid average of 0.8 lb per kWh', () => {
      expect(calculateSolar(getDefaultInputs()).co2OffsetTons).toBe(4.3);
    });

    it('counts loan interest in the payback and the ROI', () => {
      const cash = calculateSolar(getDefaultInputs());
      const loan = calculateSolar({ ...getDefaultInputs(), financed: true });

      // 19,250 at 6% over 15 years: 162.44 a month, 29,239 in total
      expect(loan.loanInterest).toBe(9990);
      expect(loan.paybackYears!).toBeGreaterThan(cash.paybackYears!);
      expect(loan.roi25Year!).toBe(Math.round((66636 / 29240 - 1) * 100));
    });

    it('says so when the savings never cover the cost in 25 years', () => {
      const result = calculateSolar({ ...getDefaultInputs(), monthlyElectricBill: 30 });

      expect(result.lifetimeSavings).toBeLessThan(result.netCost);
      expect(result.paybackYears).toBeNull();
    });

    it.each([
      ['no cost', { systemCost: 0 }],
      ['credits above the cost', { stateTaxCredit: 80, localRebate: 10000 }],
    ])('has no return to show with %s', (_, change) => {
      const result = calculateSolar({ ...getDefaultInputs(), ...change });

      expect(result.netCost).toBe(0);
      expect(result.paybackYears).toBe(0);
      expect(result.roi25Year).toBeNull();
    });

    it.each([
      ['zero rate', { electricityRate: 0 }],
      ['zero bill', { monthlyElectricBill: 0 }],
      ['zero size', { systemSizeKw: 0 }],
      ['negative bill', { monthlyElectricBill: -50 }],
      ['negative size', { systemSizeKw: -5 }],
      ['negative cost', { systemCost: -5000 }],
    ])('gives finite, non-negative figures for a %s', (_, change) => {
      const { tips, currency, ...numbers } = calculateSolar({ ...getDefaultInputs(), ...change });

      expect(currency).toBe('USD');
      expect(tips.length).toBeGreaterThan(0);
      for (const [key, value] of Object.entries(numbers)) {
        if (value === null || key === 'roi25Year') continue;
        expect(Number.isFinite(value), key).toBe(true);
        expect(value, key).toBeGreaterThanOrEqual(0);
      }
    });

    it('a custom size moves the estimated cost but keeps a typed quote', () => {
      const estimate = getDefaultInputs();
      expect(withSystemSize(estimate, 12).systemCost).toBe(33000);
      expect(withSystemSize({ ...estimate, systemCost: 15000 }, 12).systemCost).toBe(15000);
      expect(estimateSystemCost(7, 'GBP')).toBe(17500);
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.systemSizeKw = 0;

      const result = calculateSolar(inputs);

      expect(result).toBeDefined();
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.systemSizeKw = 700;

      const result = calculateSolar(inputs);

      expect(result).toBeDefined();
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateSolar(inputs);
      const result2 = calculateSolar(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
