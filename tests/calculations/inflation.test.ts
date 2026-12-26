/**
 * InflationCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculateInflation } from '../../src/components/calculators/InflationCalculator/calculations';
import { getDefaultInputs } from '../../src/components/calculators/InflationCalculator/types';

describe('InflationCalculator', () => {
  describe('calculateInflation', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateInflation(inputs);

      expect(result.originalAmount).toBe(100);
      // CPI-U 172.2 in 2000 and 321.943 in 2025 is $186.96; one-decimal yearly rates give 186.48
      expect(result.adjustedAmount).toBeCloseTo(186.48, 1);
      expect(result.totalInflation).toBeCloseTo(86.48, 1);
      expect(result.averageAnnualRate).toBeCloseTo(2.52, 2);
      expect(result.purchasingPowerLost).toBeCloseTo(46.37, 1);
      expect(result.yearsElapsed).toBe(25);
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.amount = 0;

      const result = calculateInflation(inputs);

      expect(result).toBeDefined();
      expect(typeof result.originalAmount).toBe('number');
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.amount = 10000;

      const result = calculateInflation(inputs);

      expect(result).toBeDefined();
      expect(typeof result.originalAmount).toBe('number');
      expect(isFinite(result.originalAmount)).toBe(true);
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateInflation(inputs);
      const result2 = calculateInflation(inputs);

      expect(result1).toEqual(result2);
    });

    // CPI-U yearly averages from the BLS and the Minneapolis Fed table
    it.each([
      [2021, 2022, 270.97, 292.655],
      [2020, 2025, 258.811, 321.943],
      [1929, 1933, 17.1, 12.9],
      [1920, 2025, 20.0, 321.943],
      [2025, 2000, 321.943, 172.2],
    ])('%i to %i follows the price index', (startYear, endYear, from, to) => {
      const r = calculateInflation({ ...getDefaultInputs(), amount: 100, startYear, endYear });
      expect(Math.abs(r.adjustedAmount / ((100 * to) / from) - 1)).toBeLessThan(0.02);
    });

    it('stays finite and quick for a huge, empty or negative year', () => {
      for (const endYear of [1e12, 0, -1e12]) {
        const r = calculateInflation({ ...getDefaultInputs(), endYear });
        expect(Number.isFinite(r.adjustedAmount)).toBe(true);
        expect(r.yearsElapsed).toBeLessThan(700);
      }
    });

    it('keeps the rate when the amount is empty', () => {
      const r = calculateInflation({ ...getDefaultInputs(), amount: 0 });
      expect(r.adjustedAmount).toBe(0);
      expect(r.totalInflation).toBeCloseTo(86.48, 1);
    });
  });
});
