/**
 * AbvCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculateABV } from '../../src/components/calculators/ABVCalculator/calculations';
import { getDefaultInputs } from '../../src/components/calculators/ABVCalculator/types';

describe('AbvCalculator', () => {
  describe('calculateABV', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateABV(inputs);

      expect(result.abv).toBeCloseTo(5.25, 2);
      expect(result.abw).toBeCloseTo(4.17, 2);
      expect(result.apparentAttenuation).toBe(80);
      expect(result.realAttenuation).toBe(65);
      // BYO: kcal per 100 mL = 6.9 x ABW + 4 x (RE - ash); "multiply by 3.55" for a 12 oz bottle
      expect(result.calories).toBeCloseTo(13.65, 2);
      expect(result.caloriesPerServing).toBe(164);
      expect(result.extractLeft).toBeCloseTo(43.8, 1); // 4.34 g per 100 g x 1.010 x 10
      expect(result.originalPlato).toBeCloseTo(12.4, 1);
    });

    it('corrects a warm OG sample and a cool FG sample apart from each other', () => {
      const result = calculateABV({
        ...getDefaultInputs(),
        temperatureCorrection: true,
        measurementTemp: 80,
        finalMeasurementTemp: 60,
        calibrationTemp: 60,
      });

      // 80F reads 0.0024 low on a 60F hydrometer: (1.0524 - 1.010) x 131.25
      expect(result.abv).toBeCloseTo(5.57, 1);
      expect(result.abv).toBeGreaterThan(5.5);
    });

    it.each([
      [1.048, 1.012, 4.82], // BYO's own example: 4.8%
      [1.13, 1.025, 15.99],
    ])('gives the high-gravity figure for %d to %d', (originalGravity, finalGravity, abv) => {
      const result = calculateABV({ ...getDefaultInputs(), originalGravity, finalGravity });

      expect(result.abvHighGravity).toBeCloseTo(abv, 1);
    });

    it.each([
      [1.08, 1.01, 9.19], // 0.070 x 131.25, still the standard formula
      [1.13, 1.025, 15.99],
    ])('leads with the formula the page names for OG %d', (originalGravity, finalGravity, abv) => {
      const result = calculateABV({ ...getDefaultInputs(), originalGravity, finalGravity });

      expect(result.abv).toBe(abv);
      expect(result.abw).toBeCloseTo(abv * 0.79336, 1);
    });

    it.each([
      [1.01, 1.05],
      [1, 1],
      [1050, 1010],
      [0, 0],
      [1.05, 0],
      [-1.05, -1.1],
      [NaN, 1.01],
    ])(
      'marks OG %d with FG %d as readings that cannot be right',
      (originalGravity, finalGravity) => {
        const result = calculateABV({ ...getDefaultInputs(), originalGravity, finalGravity });

        expect(result.valid).toBe(false);
        expect(result.abv).toBe(0);
      }
    );

    it('makes no correction for an empty temperature box', () => {
      const inputs = {
        ...getDefaultInputs(),
        temperatureCorrection: true,
        finalMeasurementTemp: 0,
      };

      expect(calculateABV(inputs).abv).toBe(5.25);
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.originalGravity = 0;

      const result = calculateABV(inputs);

      expect(result).toBeDefined();
      expect(typeof result.abv).toBe('number');
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.originalGravity = 105;

      const result = calculateABV(inputs);

      expect(result).toBeDefined();
      expect(typeof result.abv).toBe('number');
      expect(isFinite(result.abv)).toBe(true);
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateABV(inputs);
      const result2 = calculateABV(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
