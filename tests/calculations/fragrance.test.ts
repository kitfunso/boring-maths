/**
 * Fragrance Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculateFragrance } from '../../src/components/calculators/FragranceCalculator/calculations';
import type { FragranceInputs } from '../../src/components/calculators/FragranceCalculator/types';

describe('FragranceCalculator', () => {
  it.each([
    { waxWeight: -16, numberOfCandles: 2 },
    { waxWeight: 16, numberOfCandles: 0 },
    { waxWeight: 16, numberOfCandles: -2 },
  ])('gives amounts of 0 or more, and finite, for %o', (edge) => {
    const result = calculateFragrance({
      weightUnit: 'ounces',
      fragranceLoad: 8,
      waxType: 'soy-464',
      ...edge,
    });

    for (const amount of [result.fragranceAmount, result.fragrancePerCandle, result.waxPerCandle]) {
      expect(amount).toBeGreaterThanOrEqual(0);
      expect(amount).toBeLessThanOrEqual(16);
    }
  });

  // 1 lb at 8% is 1.28 oz of oil; 0.01 lb for each of 12 candles was 12%, over the soy limit
  it('gives the oil of one candle in ounces when the batch is in pounds', () => {
    const result = calculateFragrance({
      waxWeight: 1.05,
      weightUnit: 'pounds',
      fragranceLoad: 8,
      waxType: 'soy-464',
      numberOfCandles: 12,
    });

    expect(result).toMatchObject({
      fragranceAmount: 0.084,
      totalWeight: 1.134,
      fragrancePerCandle: 0.11,
      waxPerCandle: 1.4,
      perCandleUnit: 'ounces',
    });
  });

  describe('calculateFragrance', () => {
    it('should calculate fragrance amount for standard candle', () => {
      const inputs: FragranceInputs = {
        waxWeight: 8,
        weightUnit: 'ounces',
        fragranceLoad: 10,
        waxType: 'soy-464',
        numberOfCandles: 1,
      };

      const result = calculateFragrance(inputs);

      // 10% of 8oz = 0.8oz fragrance
      expect(result.fragranceAmount).toBeCloseTo(0.8, 1);
      expect(result.totalWeight).toBeCloseTo(8.8, 1);
      expect(result.isWithinLimit).toBe(true);
    });

    it('should detect exceeding max fragrance limit', () => {
      const inputs: FragranceInputs = {
        waxWeight: 8,
        weightUnit: 'ounces',
        fragranceLoad: 15,
        waxType: 'soy-464',
        numberOfCandles: 1,
      };

      const result = calculateFragrance(inputs);

      // Soy 464 max is 10%, so 15% should exceed
      expect(result.isWithinLimit).toBe(false);
    });

    it('should scale for multiple candles', () => {
      const inputs: FragranceInputs = {
        waxWeight: 8,
        weightUnit: 'ounces',
        fragranceLoad: 8,
        waxType: 'soy-464',
        numberOfCandles: 10,
      };

      const result = calculateFragrance(inputs);

      expect(result.fragranceAmount).toBeGreaterThan(result.fragrancePerCandle);
    });

    it('should produce consistent results', () => {
      const inputs: FragranceInputs = {
        waxWeight: 8,
        weightUnit: 'ounces',
        fragranceLoad: 10,
        waxType: 'soy-464',
        numberOfCandles: 1,
      };

      const result1 = calculateFragrance(inputs);
      const result2 = calculateFragrance(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
