/**
 * PrimingSugar Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculatePrimingSugar } from '../../src/components/calculators/PrimingSugarCalculator/calculations';
import type { PrimingSugarInputs } from '../../src/components/calculators/PrimingSugarCalculator/types';

describe('PrimingSugarCalculator', () => {
  describe('calculatePrimingSugar', () => {
    it('should calculate priming sugar for a standard 5 gallon batch', () => {
      const inputs: PrimingSugarInputs = {
        batchVolume: 5,
        volumeUnit: 'gallons',
        beerTemp: 65,
        tempUnit: 'fahrenheit',
        targetCO2: 2.5,
        sugarType: 'corn-sugar',
        containerType: 'bottle',
      };

      const result = calculatePrimingSugar(inputs);

      // Typical priming sugar for a 5-gallon batch is ~4-5oz corn sugar
      expect(result.sugarAmount).toBeGreaterThan(0);
      expect(result.sugarPerBottle).toBeGreaterThan(0);
    });

    // BYO: 85 g anhydrous glucose gives 1.12 volumes in 18.9 L, so 4.0 g per litre per volume.
    it.each([
      ['corn', 'gallons', 5, 116.2],
      ['corn', 'liters', 18.92705, 116.2],
      ['corn', 'gallons', 1, 23.2],
      ['table', 'gallons', 5, 111],
    ] as const)(
      'primes with %s for %s batches of %d',
      (sugarType, volumeUnit, batchVolume, grams) => {
        const result = calculatePrimingSugar({
          batchVolume,
          volumeUnit,
          beerTemp: 65,
          tempUnit: 'fahrenheit',
          targetCO2: 2.4,
          sugarType,
          containerType: 'bottle',
        });

        expect(result.sugarAmount).toBeCloseTo(grams, 1);
        expect(result.sugarUnit).toBe('g');
      }
    );

    it.each([
      [3.0, false],
      [3.2, true], // the Wheat Beers button
      [3.5, true], // the Saisons button
    ])('warns about ordinary bottles at %d volumes: %s', (targetCO2, warns) => {
      const { warnings } = calculatePrimingSugar({
        batchVolume: 5,
        volumeUnit: 'gallons',
        beerTemp: 65,
        tempUnit: 'fahrenheit',
        targetCO2,
        sugarType: 'corn',
        containerType: 'bottle',
      });

      expect(warnings.some((w) => w.includes('can burst'))).toBe(warns);
    });

    it.each([5, 0, -5])(
      'gives the sugar for one 12 oz bottle for a %d gallon batch',
      (batchVolume) => {
        const result = calculatePrimingSugar({
          batchVolume,
          volumeUnit: 'gallons',
          beerTemp: 65,
          tempUnit: 'fahrenheit',
          targetCO2: 2.4,
          sugarType: 'corn',
          containerType: 'bottle',
        });

        // 0.3549 L x 1.535 volumes x 4.0 g
        expect(result.sugarPerBottle).toBeCloseTo(2.18, 2);
        expect(result.sugarAmount).toBeGreaterThanOrEqual(0);
      }
    );

    it('should use less sugar at higher temperatures (more residual CO2)', () => {
      const cold: PrimingSugarInputs = {
        batchVolume: 5,
        volumeUnit: 'gallons',
        beerTemp: 40,
        tempUnit: 'fahrenheit',
        targetCO2: 2.5,
        sugarType: 'corn-sugar',
        containerType: 'bottle',
      };

      const warm: PrimingSugarInputs = { ...cold, beerTemp: 75 };

      const coldResult = calculatePrimingSugar(cold);
      const warmResult = calculatePrimingSugar(warm);

      // Warmer beer has less dissolved CO2, needs more sugar
      expect(warmResult.sugarAmount).toBeGreaterThan(coldResult.sugarAmount);
    });

    it('should scale with batch volume', () => {
      const small: PrimingSugarInputs = {
        batchVolume: 2.5,
        volumeUnit: 'gallons',
        beerTemp: 65,
        tempUnit: 'fahrenheit',
        targetCO2: 2.5,
        sugarType: 'corn-sugar',
        containerType: 'bottle',
      };

      const large: PrimingSugarInputs = { ...small, batchVolume: 10 };

      const smallResult = calculatePrimingSugar(small);
      const largeResult = calculatePrimingSugar(large);

      expect(largeResult.sugarAmount).toBeGreaterThan(smallResult.sugarAmount);
    });

    it('should produce consistent results', () => {
      const inputs: PrimingSugarInputs = {
        batchVolume: 5,
        volumeUnit: 'gallons',
        beerTemp: 65,
        tempUnit: 'fahrenheit',
        targetCO2: 2.5,
        sugarType: 'corn-sugar',
        containerType: 'bottle',
      };

      const result1 = calculatePrimingSugar(inputs);
      const result2 = calculatePrimingSugar(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
