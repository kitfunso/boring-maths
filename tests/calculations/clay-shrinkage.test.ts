/**
 * ClayShrinkageCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import {
  calculateClayShrinkage,
  formatSize,
} from '../../src/components/calculators/ClayShrinkageCalculator/calculations';
import { getDefaultInputs } from '../../src/components/calculators/ClayShrinkageCalculator/types';

describe('ClayShrinkageCalculator', () => {
  describe('calculateClayShrinkage', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateClayShrinkage(inputs);

      expect(result.resultSize).toBeCloseTo(8.8, 1);
      expect(result.totalShrinkage).toBe(12);
      expect(result.dryShrinkage).toBe(6);
      expect(result.firingShrinkage).toBe(6);
      expect(result.shrinkageFactor).toBeCloseTo(0.88, 2);
      expect(result.sizeChange).toBeCloseTo(1.2, 1);
    });

    it.each([
      [11.95, '12"'],
      [0.97, '1"'],
      [8.8, '8¾"'],
      [11.364, '11⅜"'],
      [0.1, '⅛"'],
      [12, '12"'],
    ])('rounds %d to the nearest eighth of an inch', (value, text) => {
      expect(formatSize(value, 'in')).toBe(text);
    });

    it.each([
      [4, 2, 2],
      [0, 0, 0],
      [20, 10, 10],
      [100, 25, 25],
      [150, 25, 25],
      [-5, 0, 0],
    ])(
      'splits a custom shrinkage of %d%% into two parts, both 0 or more',
      (percent, dry, fired) => {
        const result = calculateClayShrinkage({
          ...getDefaultInputs(),
          calculationMode: 'fired-to-thrown',
          clayType: 'custom',
          shrinkagePercent: percent,
        });

        expect([result.dryShrinkage, result.firingShrinkage]).toEqual([dry, fired]);
        expect(result.resultSize).toBeGreaterThanOrEqual(10);
        expect(result.resultSize).toBeLessThanOrEqual(20);
      }
    );

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.knownSize = 0;

      const result = calculateClayShrinkage(inputs);

      expect(result).toBeDefined();
      expect(typeof result.resultSize).toBe('number');
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.knownSize = 1000;

      const result = calculateClayShrinkage(inputs);

      expect(result).toBeDefined();
      expect(typeof result.resultSize).toBe('number');
      expect(isFinite(result.resultSize)).toBe(true);
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateClayShrinkage(inputs);
      const result2 = calculateClayShrinkage(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
