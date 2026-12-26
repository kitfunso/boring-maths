/**
 * WaterChange Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculateWaterChange } from '../../src/components/calculators/WaterChangeCalculator/calculations';
import { PARAMETER_PRESETS } from '../../src/components/calculators/WaterChangeCalculator/types';
import type { WaterChangeInputs } from '../../src/components/calculators/WaterChangeCalculator/types';

describe('WaterChangeCalculator', () => {
  describe('calculateWaterChange', () => {
    it('should calculate water change volume and parameter reduction', () => {
      const inputs: WaterChangeInputs = {
        tankVolume: 20,
        volumeUnit: 'gallons',
        changePercent: 25,
        currentParameter: 40,
        targetParameter: 10,
        parameterType: 'nitrate',
        newWaterParameter: 0,
        changeFrequency: 'weekly',
      };

      const result = calculateWaterChange(inputs);

      expect(result.waterToRemove).toBe(5); // 25% of 20 gallons
      expect(result.parameterAfterChange).toBeLessThan(40);
      expect(result.changesNeeded).toBeGreaterThan(0);
    });

    it('should calculate that 50% change halves the parameter', () => {
      const inputs: WaterChangeInputs = {
        tankVolume: 10,
        volumeUnit: 'gallons',
        changePercent: 50,
        currentParameter: 100,
        targetParameter: 10,
        parameterType: 'nitrate',
        newWaterParameter: 0,
        changeFrequency: 'weekly',
      };

      const result = calculateWaterChange(inputs);

      // 50% water change with 0 ppm new water should halve the parameter
      expect(result.parameterAfterChange).toBeCloseTo(50, 0);
    });

    it('should need more changes for larger reductions', () => {
      const small: WaterChangeInputs = {
        tankVolume: 20,
        volumeUnit: 'gallons',
        changePercent: 25,
        currentParameter: 40,
        targetParameter: 30,
        parameterType: 'nitrate',
        newWaterParameter: 0,
        changeFrequency: 'weekly',
      };

      const large: WaterChangeInputs = { ...small, targetParameter: 5 };

      const smallResult = calculateWaterChange(small);
      const largeResult = calculateWaterChange(large);

      expect(largeResult.changesNeeded).toBeGreaterThan(smallResult.changesNeeded);
    });

    // [parameter, current, target, new water, change %, changes needed]; -1 = cannot be reached
    it.each([
      ['nitrate', 40, 20, 0, 25, 3],
      ['nitrate', 40, 10, 0, 50, 2],
      ['ammonia', 8, 0, 0, 50, 5], // 8 / 2^5 = 0.25 ppm, the warning level
      ['ammonia', 0.5, 0, 0, 50, 1],
      ['ammonia', 0.2, 0, 0, 50, 0],
      ['nitrate', 40, 0, 0, 25, -1],
      ['nitrate', 0, 20, 0, 25, 0], // already under the target
      ['nitrate', 5, 20, 40, 25, 0],
      ['nitrate', 40, 5, 10, 25, -1],
      ['tds', 100, 200, 300, 25, 3], // rises: 150, 187.5, 215.6
      ['tds', 100, 200, 100, 25, -1],
    ] as const)(
      '%s from %d to %d with new water at %d and %d%% changes',
      (parameterType, currentParameter, targetParameter, newWaterParameter, changePercent, n) => {
        const result = calculateWaterChange({
          tankVolume: 20,
          volumeUnit: 'gallons',
          changePercent,
          currentParameter,
          targetParameter,
          parameterType,
          newWaterParameter,
          changeFrequency: 'weekly',
        });

        expect(result.changesNeeded).toBe(n);
      }
    );

    // UF/IFAS FA031: in healthy tanks ammonia should always be zero. A test kit reads 0.25, 0.5, 1.
    it.each([
      ['ammonia', 0, null],
      ['ammonia', 0.25, 'elevated'],
      ['ammonia', 1, 'dangerously high'],
      ['nitrate', 20, null],
      ['nitrate', 40, 'elevated'],
      ['nitrate', 80, 'dangerously high'],
    ] as const)('rates %s at %d ppm: %s', (parameterType, currentParameter, rating) => {
      const { recommendations } = calculateWaterChange({
        tankVolume: 20,
        volumeUnit: 'gallons',
        changePercent: 25,
        currentParameter,
        targetParameter: 0,
        parameterType,
        newWaterParameter: 0,
        changeFrequency: 'weekly',
      });
      const current = recommendations.find((r) => r.includes('Current level')) ?? null;

      if (rating) expect(current).toContain(rating);
      else expect(current).toBeNull();
    });

    it('counts one monthly change once per month', () => {
      const result = calculateWaterChange({
        tankVolume: 55,
        volumeUnit: 'gallons',
        changePercent: 25,
        currentParameter: 40,
        targetParameter: 20,
        parameterType: 'nitrate',
        newWaterParameter: 0,
        changeFrequency: 'monthly',
      });

      expect(result.monthlyVolume).toBe(13.75);
    });

    it('does not offer pH, which does not average when waters mix', () => {
      expect(PARAMETER_PRESETS.map((p) => p.value)).not.toContain('ph');
    });

    it('should produce consistent results', () => {
      const inputs: WaterChangeInputs = {
        tankVolume: 20,
        volumeUnit: 'gallons',
        changePercent: 25,
        currentParameter: 40,
        targetParameter: 10,
        parameterType: 'nitrate',
        newWaterParameter: 0,
        changeFrequency: 'weekly',
      };

      const result1 = calculateWaterChange(inputs);
      const result2 = calculateWaterChange(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
