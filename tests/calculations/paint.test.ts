/**
 * PaintCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculatePaint } from '../../src/components/calculators/PaintCalculator/calculations';
import { getDefaultInputs } from '../../src/components/calculators/PaintCalculator/types';

describe('PaintCalculator', () => {
  describe('calculatePaint', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculatePaint(inputs);

      expect(result.currency).toBe('USD');
      expect(result.wallArea).toBe(387);
      expect(result.ceilingArea).toBe(144);
      expect(result.trimLength).toBe(89);
      expect(result.totalPaintableArea).toBe(387);
      expect(result.wallPaintGallons).toBe(3);
      expect(result.ceilingPaintGallons).toBe(0);
      expect(result.trimPaintQuarts).toBe(2);
    });

    it('does not add a gallon when the paint fits exactly', () => {
      const result = calculatePaint({
        ...getDefaultInputs(),
        roomLength: 300,
        roomWidth: 200,
        ceilingHeight: 10,
        doorCount: 0,
        windowCount: 0,
      });

      // 10,000 sq ft x 2 coats / 400 = 50 gallons, plus 10% = 55
      expect(result.wallPaintGallons).toBe(55);
    });

    it('prints whole square feet on the shopping list', () => {
      const result = calculatePaint({
        ...getDefaultInputs(),
        roomLength: 12.3,
        ceilingHeight: 8.1,
        includeCeiling: true,
        needsPrimer: true,
      });

      for (const item of result.items) expect(item.coverage).toMatch(/^\d+ /);
    });

    it('counts a primer coat in the time', () => {
      const plain = calculatePaint(getDefaultInputs());
      const primed = calculatePaint({ ...getDefaultInputs(), needsPrimer: true });

      expect(primed.totalTimeHours).toBeGreaterThan(plain.totalTimeHours);
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.roomLength = 0;

      const result = calculatePaint(inputs);

      expect(result).toBeDefined();
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.roomLength = 1200;

      const result = calculatePaint(inputs);

      expect(result).toBeDefined();
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculatePaint(inputs);
      const result2 = calculatePaint(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
