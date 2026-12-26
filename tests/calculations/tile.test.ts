/**
 * TileCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculateTile } from '../../src/components/calculators/TileCalculator/calculations';
import { getDefaultInputs } from '../../src/components/calculators/TileCalculator/types';

describe('TileCalculator', () => {
  describe('calculateTile', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateTile(inputs);

      expect(result.currency).toBe('USD');
      expect(result.totalAreaSqFt).toBe(80);
      expect(result.areaWithWaste).toBe(88);
      expect(result.wastePercentage).toBeCloseTo(0.1, 1);
      expect(result.tilesNeeded).toBe(87);
      expect(result.boxesNeeded).toBe(9);
      expect(result.tilesPerSqFt).toBeCloseTo(0.98, 2);
      expect(result.groutLbs).toBe(7);
    });

    // Custom Polyblend Plus TDS-360: a 25 lb bag fills 1/8" joints on 348 sq ft of 12x12x3/8" tile.
    it.each([
      ['12x12', 348],
      ['12x24', 461],
    ] as const)('needs the grout that the maker chart gives for %s tiles', (tileSize, sqFt) => {
      const result = calculateTile({
        ...getDefaultInputs(),
        tileSize,
        areaLength: sqFt,
        areaWidth: 1,
      });
      const chartWithWaste = 25 * 1.1 * 1.1;

      expect(result.groutLbs).toBeGreaterThan(chartWithWaste * 0.85);
      expect(result.groutLbs).toBeLessThan(chartWithWaste * 1.15);
    });

    it('does not add a backer board to an exact fit', () => {
      const result = calculateTile({
        ...getDefaultInputs(),
        areaLength: 45,
        areaWidth: 10,
      });

      // 450 sq ft + 10% = 495 sq ft = 33 boards of 15 sq ft
      expect(result.backerBoardSheets).toBe(33);
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.areaLength = 0;

      const result = calculateTile(inputs);

      expect(result).toBeDefined();
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.areaLength = 1000;

      const result = calculateTile(inputs);

      expect(result).toBeDefined();
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateTile(inputs);
      const result2 = calculateTile(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
