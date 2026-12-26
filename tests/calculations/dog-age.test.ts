/**
 * DogAgeCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculateDogAge } from '../../src/components/calculators/DogAgeCalculator/calculations';
import {
  getDefaultInputs,
  type DogSize,
} from '../../src/components/calculators/DogAgeCalculator/types';

describe('DogAgeCalculator', () => {
  describe('calculateDogAge', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateDogAge(inputs);

      expect(result.humanYears).toBe(36);
      expect(result.lifeStage).toBe('Adult');
      expect(result.stageDescription).toBe('Prime of life, fully mature');
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.dogYears = 0;

      const result = calculateDogAge(inputs);

      expect(result).toBeDefined();
      expect(typeof result.humanYears).toBe('number');
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.dogYears = 500;

      const result = calculateDogAge(inputs);

      expect(result).toBeDefined();
      expect(typeof result.humanYears).toBe('number');
      expect(isFinite(result.humanYears)).toBe(true);
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateDogAge(inputs);
      const result2 = calculateDogAge(inputs);

      expect(result1).toEqual(result2);
    });
  });

  // First senior month: 75% of the middle lifespan, inside the ranges that the page gives
  it.each([
    ['small', 10, 6],
    ['medium', 9, 0],
    ['large', 7, 6],
    ['giant', 6, 0],
  ] as [DogSize, number, number][])(
    'calls a %s dog senior from %i years %i months',
    (size, y, m) => {
      const stage = (dogYears: number, dogMonths: number) =>
        calculateDogAge({ size, dogYears, dogMonths }).lifeStage;
      expect(stage(y, m)).toBe('Senior');
      expect(m > 0 ? stage(y, m - 1) : stage(y - 1, 11)).toBe('Mature');
      expect([stage(0, 0), stage(1, 0), stage(2, 0)]).toEqual(['Puppy', 'Adolescent', 'Adult']);
    }
  );

  it('counts a negative age as 0', () => {
    const r = calculateDogAge({ size: 'medium', dogYears: -1, dogMonths: -3 });
    expect([r.humanYears, r.remainingYears.max, r.lifeProgress]).toEqual([0, 14, 0]);
  });
});
