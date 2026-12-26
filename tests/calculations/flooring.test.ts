/**
 * FlooringCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculateFlooring } from '../../src/components/calculators/FlooringCalculator/calculations';
import { getDefaultInputs } from '../../src/components/calculators/FlooringCalculator/types';

describe('FlooringCalculator', () => {
  describe('calculateFlooring', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateFlooring(inputs);

      expect(result.currency).toBe('USD');
      expect(result.baseArea).toBe(180);
      expect(result.closetArea).toBe(12);
      expect(result.stairArea).toBe(0);
      expect(result.totalArea).toBe(192);
      expect(result.wastePercentage).toBeCloseTo(0.1, 1);
      expect(result.areaWithWaste).toBe(211);
      expect(result.boxesNeeded).toBe(10);
    });

    it('does not add a box when the area fills the boxes exactly', () => {
      const result = calculateFlooring({
        ...getDefaultInputs(),
        roomLength: 10,
        roomWidth: 10,
        closetCount: 0,
        sqftPerBox: 22,
      });

      // 100 sq ft + 10% = 110 sq ft = 5 boxes of 22
      expect(result.boxesNeeded).toBe(5);
    });

    it('covers the tread and riser of a code-minimum stair', () => {
      const result = calculateFlooring({ ...getDefaultInputs(), stairSteps: 14 });

      // IRC R311.7: 36 in wide, 10 in tread, 7 3/4 in riser = 4.4 sq ft a step
      expect(result.stairArea / 14).toBeCloseTo((36 * 17.75) / 144, 1);
    });

    it('prices the whole underlayment rolls on the shopping list', () => {
      const result = calculateFlooring({ ...getDefaultInputs(), includeUnderlayment: true });
      const rolls = result.shoppingList.find((i) => i.unit === 'rolls');

      expect(rolls?.quantity).toBe(3);
      // 3 rolls x 100 sq ft x $0.50
      expect(rolls?.estimatedPrice).toBe(150);
      expect(result.underlaymentCost).toBe(150);
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.roomLength = 0;

      const result = calculateFlooring(inputs);

      expect(result).toBeDefined();
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.roomLength = 1500;

      const result = calculateFlooring(inputs);

      expect(result).toBeDefined();
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateFlooring(inputs);
      const result2 = calculateFlooring(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
