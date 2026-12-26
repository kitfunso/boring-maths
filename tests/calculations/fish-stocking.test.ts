/**
 * FishStockingCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculateFishStocking } from '../../src/components/calculators/FishStockingCalculator/calculations';
import { getDefaultInputs } from '../../src/components/calculators/FishStockingCalculator/types';

describe('FishStockingCalculator', () => {
  describe('calculateFishStocking', () => {
    it('starts with a stock that its own rule and its own warnings accept', () => {
      const result = calculateFishStocking(getDefaultInputs());

      expect(result.stockingLevel).toBe(82); // 6 x 1.5 = 9 in of 11 in
      expect(result.warnings).toEqual([]);
    });

    it('does not turn two negative sides into a tank', () => {
      const result = calculateFishStocking({
        ...getDefaultInputs(),
        tankLength: -24,
        tankWidth: -12,
      });

      expect(result.tankVolume).toBe(0);
    });

    it('should calculate a tank above the 1 inch per 2 gallon rule', () => {
      const inputs = getDefaultInputs();
      inputs.fish.push({ id: '2', species: 'Cory Catfish (small)', quantity: 4, size: 2 });

      const result = calculateFishStocking(inputs);

      expect(result.tankVolume).toBeCloseTo(19.9, 1);
      expect(result.effectiveVolume).toBeCloseTo(21.9, 1);
      expect(result.totalFishInches).toBe(17);
      expect(result.stockingLevel).toBe(155);
      expect(result.stockingStatus).toBe('critical');
      expect(result.bioloadPercentage).toBe(171);
      expect(result.recommendedMaxInches).toBe(11);
    });

    // 44.9 gal and 74.8 gal: 15 in is only 61% and 36% of the inch rule, but a common pleco needs 75+ gal
    it.each([
      [36, 18, 16, 'overstocked', 1],
      [48, 18, 20, 'overstocked', 1],
      [48, 18, 21, 'understocked', 0],
    ] as const)('checks a common pleco against a %dx%dx%d tank', (l, w, h, status, warnings) => {
      const result = calculateFishStocking({
        ...getDefaultInputs(),
        tankLength: l,
        tankWidth: w,
        tankHeight: h,
        fish: [{ id: '1', species: 'Common Pleco', quantity: 1, size: 15 }],
      });

      expect(result.stockingStatus).toBe(status);
      expect(result.warnings).toHaveLength(warnings);
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.tankLength = 0;

      const result = calculateFishStocking(inputs);

      expect(result).toBeDefined();
      expect(typeof result.tankVolume).toBe('number');
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.tankLength = 2400;

      const result = calculateFishStocking(inputs);

      expect(result).toBeDefined();
      expect(typeof result.tankVolume).toBe('number');
      expect(isFinite(result.tankVolume)).toBe(true);
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateFishStocking(inputs);
      const result2 = calculateFishStocking(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
