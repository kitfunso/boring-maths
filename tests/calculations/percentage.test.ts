/**
 * PercentageCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import {
  calculate,
  formatNumber,
} from '../../src/components/calculators/PercentageCalculator/calculations';
import {
  getDefaultInputs,
  type PercentageCalculatorInputs,
} from '../../src/components/calculators/PercentageCalculator/types';

describe('PercentageCalculator', () => {
  describe('calculate', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculate(inputs);

      expect(result.mode).toBe('percentOf');
      expect(result.primaryResult).toBe(30);
      expect(result.primaryLabel).toBe('15% of 200');
      expect(result.formattedPrimary).toBe('30');
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.percentOf_percentage = 0;

      const result = calculate(inputs);

      expect(result).toBeDefined();
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.increaseDecrease_value = 10000;

      const result = calculate(inputs);

      expect(result).toBeDefined();
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculate(inputs);
      const result2 = calculate(inputs);

      expect(result1).toEqual(result2);
    });
  });

  const run = (inputs: Partial<PercentageCalculatorInputs>) =>
    calculate({ ...getDefaultInputs(), ...inputs });
  const change = (from: number, to: number) =>
    run({ mode: 'percentChange', percentChange_fromValue: from, percentChange_toValue: to });

  it.each([
    [100, 125, '25%', 'Increase', 1.25],
    [100, 80, '-20%', 'Decrease', 0.8],
    [100, 100, '0%', 'No change', 1],
    [-50, 25, '150%', 'Increase', -0.5],
    [0, -5, 'Not defined', 'Decrease', undefined],
    [0, 5, 'Not defined', 'Increase', undefined],
  ])('change from %s to %s is %s, %s', (from, to, percent, label, multiplier) => {
    const r = change(from, to);
    expect([r.formattedPrimary, r.secondaryLabel, r.multiplier]).toEqual([
      percent,
      label,
      multiplier,
    ]);
  });

  it('does not show a small answer as 0', () => {
    const inputs = { whatPercent_partValue: 3, whatPercent_wholeValue: 100000 };
    expect(run({ mode: 'whatPercent', ...inputs }).formattedPrimary).toBe('0.003%');
    expect(run({ percentOf_percentage: 2, percentOf_value: 0.1 }).formattedPrimary).toBe('0.002');
    expect(formatNumber(0)).toBe('0');
    expect(run({ percentOf_value: 1.005 }).primaryLabel).toBe('15% of 1.005');
  });

  it('has no percentage of a whole of 0', () => {
    const r = run({ mode: 'whatPercent', whatPercent_wholeValue: 0 });
    expect([r.formattedPrimary, r.secondaryResult]).toEqual(['Not defined', undefined]);
  });

  it('says Subtracted when a negative percentage makes an increase go down', () => {
    const r = run({ mode: 'increaseDecrease', increaseDecrease_percentage: -20 });
    expect([r.formattedPrimary, r.secondaryLabel]).toEqual(['80', 'Subtracted']);
  });
});
