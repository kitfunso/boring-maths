/**
 * MulchCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import {
  calculateMulch,
  MULCH_TYPE_CONFIGS,
} from '../../src/components/calculators/MulchCalculator/calculations';
import { getDefaultInputs } from '../../src/components/calculators/MulchCalculator/types';

describe('MulchCalculator', () => {
  describe('calculateMulch', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateMulch(inputs);

      expect(result.currency).toBe('USD');
      expect(result.areaSqFt).toBe(40);
      expect(result.volumeCuFt).toBe(10);
      expect(result.volumeCuYards).toBeCloseTo(0.37, 2);
      expect(result.bags2CuFt).toBe(5);
      expect(result.bags3CuFt).toBe(4);
      expect(result.estimatedWeight).toBe(180);
      // 0.37 cu yd is sold as half a yard at $30
      expect(result.bulkCost).toBe(15);
    });

    it.each([
      [10, 4, 3, 0.5], // 0.37 cu yd
      [18, 9, 1, 0.5], // 0.5 cu yd exactly
      [18, 9, 2, 1],
      [20, 9, 3, 2], // 1.67 cu yd
      [0, 4, 3, 0],
    ])('charges %s x %s ft at %s in as %s cu yd of bulk', (length, width, depth, yards) => {
      const result = calculateMulch({ ...getDefaultInputs(), length, width, depth });

      expect(result.bulkCuYards).toBe(yards);
      expect(result.bulkCost).toBe(yards * 30);
    });

    it.each(['USD', 'GBP', 'EUR'] as const)('starts from the wood chips prices in %s', (c) => {
      const inputs = getDefaultInputs(c);
      const wood = MULCH_TYPE_CONFIGS['wood-chips'];

      expect(inputs.pricePerCubicYard).toBe(wood.defaultPricePerCuYard[c]);
      expect(inputs.pricePer2CuFtBag).toBe(wood.defaultPricePer2CuFtBag[c]);
      expect(inputs.pricePer3CuFtBag).toBe(wood.defaultPricePer3CuFtBag[c]);
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.length = 0;

      const result = calculateMulch(inputs);

      expect(result).toBeDefined();
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.length = 1000;

      const result = calculateMulch(inputs);

      expect(result).toBeDefined();
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateMulch(inputs);
      const result2 = calculateMulch(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
