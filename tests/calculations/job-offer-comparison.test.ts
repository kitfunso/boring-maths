/**
 * JobOfferComparisonCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculateComparison } from '../../src/components/calculators/JobOfferComparison/calculations';
import { getDefaultInputs } from '../../src/components/calculators/JobOfferComparison/types';

describe('JobOfferComparisonCalculator', () => {
  describe('calculateComparison', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateComparison(inputs);

      expect(result.currency).toBe('USD');
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.hourlyTimeValue = 0;

      const result = calculateComparison(inputs);

      expect(result).toBeDefined();
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.hourlyTimeValue = 3500;

      const result = calculateComparison(inputs);

      expect(result).toBeDefined();
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateComparison(inputs);
      const result2 = calculateComparison(inputs);

      expect(result1).toEqual(result2);
    });

    it.each([
      // match rate, up to, own contribution, expected on 75,000
      [0.5, 0.06, 0.06, 2250],
      [1, 0.06, 0.06, 4500],
      [0.5, 0.06, 0.04, 1500],
      [0.5, 0.06, 0.1, 2250],
      [0.5, 0, 0.06, 0],
    ])('a %d match up to %d with %d of own pay in is worth %i', (rate, limit, own, expected) => {
      const inputs = getDefaultInputs();
      inputs.contribution401k = own;
      inputs.offer1 = { ...inputs.offer1, match401kPercentage: rate, match401kLimit: limit };

      expect(calculateComparison(inputs).offer1.match401kValue).toBeCloseTo(expected, 6);
    });

    it('PTO cuts the hours worked and the commute days', () => {
      const inputs = getDefaultInputs();
      const base = { ...inputs.offer1, ptoDays: 0 };
      const { offer1, offer2 } = calculateComparison({
        ...inputs,
        offer1: base,
        offer2: { ...base, ptoDays: 26 },
      });

      expect(offer2.commuteCost).toBeCloseTo(offer1.commuteCost * 0.9, 6);
      expect(offer2.effectiveHourlyRate).toBeGreaterThan(offer1.effectiveHourlyRate);
    });

    it('commute time lowers the hourly rate once and not twice', () => {
      const inputs = getDefaultInputs();
      const withTime = calculateComparison({ ...inputs, includeCommuteTime: true }).offer2;
      const without = calculateComparison({ ...inputs, includeCommuteTime: false }).offer2;

      expect(withTime.effectiveHourlyRate).toBeCloseTo(without.effectiveHourlyRate, 6);
      // 245 days x (8 h + 50 min each way)
      const hours = 245 * (8 + 50 / 30);
      expect(withTime.effectiveHourlyRate).toBeCloseTo(without.netComp / hours, 6);
    });

    it.each([
      [30, 50 / 30],
      [50, 1],
      [0, 0],
    ])('at %i mph a 50 mile round trip takes %d hours', (commuteSpeed, hours) => {
      const inputs = getDefaultInputs();
      inputs.offer2 = { ...inputs.offer2, commuteSpeed, ptoDays: 0 };

      expect(calculateComparison(inputs).offer2.commuteTimeValue).toBeCloseTo(260 * hours * 35, 6);
    });

    it('says how much higher the better offer is, from the lower one', () => {
      const inputs = getDefaultInputs();
      const plain = { ...inputs.offer1, bonusPercentage: 0, match401kPercentage: 0 };
      const bare = { ...plain, healthBenefitValue: 0, healthInsuranceCost: 0, commuteDistance: 0 };
      const offer = (baseSalary: number) => ({ ...bare, baseSalary });
      const reason = (a: number, b: number) =>
        calculateComparison({ ...inputs, offer1: offer(a), offer2: offer(b) }).recommendation;

      expect(reason(100000, 80000).reason).toContain('25.0% higher');
      expect(reason(80000, 100000).reason).toContain('25.0% higher');
      expect(reason(0, 80000)).toMatchObject({ winner: 2 });
      expect(reason(0, 80000).reason).not.toMatch(/Infinity|NaN/);
      expect(reason(0, 0).winner).toBe('tie');
    });

    it('should yield finite outputs when inputs are NaN (cleared/partial fields)', () => {
      const inputs = getDefaultInputs();
      inputs.offer1.baseSalary = NaN;
      inputs.offer2.match401kLimit = NaN;
      inputs.hourlyTimeValue = NaN;
      inputs.costPerMile = NaN;

      const result = calculateComparison(inputs);

      expect(Number.isFinite(result.offer1.netComp)).toBe(true);
      expect(Number.isFinite(result.offer2.netComp)).toBe(true);
      expect(Number.isFinite(result.offer1.effectiveHourlyRate)).toBe(true);
      expect(Number.isFinite(result.offer2.match401kValue)).toBe(true);
      expect(Number.isFinite(result.difference.netComp)).toBe(true);
      expect(Number.isFinite(result.difference.percentageDiff)).toBe(true);
    });
  });
});
