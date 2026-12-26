/**
 * CO2 Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import {
  calculateCO2,
  calculateTargetPH,
} from '../../src/components/calculators/CO2Calculator/calculations';
import type { CO2Inputs } from '../../src/components/calculators/CO2Calculator/types';

describe('CO2Calculator', () => {
  it.each([1, 2, 3, 4, 5, 6, 8, 10, 12, 15])(
    'names a lowest pH that keeps the CO2 at or below 30 ppm at KH %d',
    (kh) => {
      const ph = calculateTargetPH(kh, 30);
      const { co2ppm, co2Level } = calculateCO2({
        ph,
        kh,
        tankVolume: 55,
        volumeUnit: 'gallons',
      });

      expect(co2ppm).toBeGreaterThan(29);
      expect(co2ppm).toBeLessThanOrEqual(30);
      expect(co2Level).toBe('optimal');
    }
  );

  describe('calculateCO2', () => {
    it('should calculate CO2 from pH and KH', () => {
      const inputs: CO2Inputs = {
        ph: 6.8,
        kh: 4,
        tankVolume: 20,
        volumeUnit: 'gallons',
      };

      const result = calculateCO2(inputs);

      // CO2 ppm from pH/KH chart: at pH 6.8 and KH 4, CO2 should be ~15-20 ppm
      expect(result.co2ppm).toBeGreaterThan(10);
      expect(result.co2ppm).toBeLessThan(30);
      expect(result.co2Level).toBeDefined();
      expect(result.suggestedBubbleRate).toBeGreaterThan(0);
    });

    it('should detect low CO2 at high pH', () => {
      const inputs: CO2Inputs = {
        ph: 7.6,
        kh: 4,
        tankVolume: 20,
        volumeUnit: 'gallons',
      };

      const result = calculateCO2(inputs);

      expect(result.co2ppm).toBeLessThan(10);
      expect(result.co2Level).toBe('low');
    });

    it('should detect high CO2 at low pH', () => {
      const inputs: CO2Inputs = {
        ph: 6.0,
        kh: 4,
        tankVolume: 20,
        volumeUnit: 'gallons',
      };

      const result = calculateCO2(inputs);

      expect(result.co2ppm).toBeGreaterThan(35);
    });

    // ppm = 3 x KH x 10^(7 - pH); at pH 7 it is 3 x KH, so KH sets the level exactly
    it.each([
      [7, 4.9, 'low', 'Blue (too low)'],
      [7, 5, 'light', 'Blue-Green (low-medium)'],
      [7, 7, 'optimal', 'Green (optimal)'],
      [7, 10, 'optimal', 'Green (optimal)'],
      [7, 10.1, 'high', 'Yellow-Green (high)'],
      [7, 13.3, 'high', 'Yellow-Green (high)'],
      [7, 13.4, 'dangerous', 'Yellow (dangerous)'],
      [6.4, 4, 'dangerous', 'Yellow (dangerous)'], // 47.8 ppm
      [0, 4, 'invalid', 'Unknown'],
      [6.8, 0, 'invalid', 'Unknown'],
      [6.8, -4, 'invalid', 'Unknown'],
    ])('rates pH %d with KH %d as %s', (ph, kh, level, color) => {
      const result = calculateCO2({ ph, kh, tankVolume: 20, volumeUnit: 'gallons' });

      expect(result.co2Level).toBe(level);
      expect(result.dropCheckerColor).toBe(color);
      expect(result.co2ppm).toBeLessThan(1000);
    });

    it('does not call the default 19 ppm optimal next to a target of 20-30 ppm', () => {
      const result = calculateCO2({ ph: 6.8, kh: 4, tankVolume: 20, volumeUnit: 'gallons' });

      expect(result.co2ppm).toBe(19);
      expect(result.adjustmentNeeded).not.toContain('optimal');
      expect(result.adjustmentNeeded).toContain('aim for 20-30 ppm');
    });

    it('never says a tank is more than 100% below its target', () => {
      const result = calculateCO2({ ph: 7.2, kh: 4, tankVolume: 20, volumeUnit: 'gallons' });

      expect(result.adjustmentNeeded).toContain('70% below 25 ppm'); // (25 - 7.57) / 25
    });

    it.each([
      [55, 7.2, 3],
      [55, 6.8, 3],
      [125, 7.2, 6],
      [250, 6.8, 12],
      [5, 6.8, 0.5],
      [65, 6.8, 3.5],
      [0, 6.8, 0],
      [-20, 6.8, 0],
      [55, 6.0, 0], // dangerous: turn the gas off
    ])('starts a %d gallon tank at pH %d with %d bubbles per second', (tankVolume, ph, rate) => {
      const result = calculateCO2({ ph, kh: 4, tankVolume, volumeUnit: 'gallons' });

      expect(result.suggestedBubbleRate).toBe(rate);
    });

    it('should produce consistent results', () => {
      const inputs: CO2Inputs = {
        ph: 6.8,
        kh: 4,
        tankVolume: 20,
        volumeUnit: 'gallons',
      };

      const result1 = calculateCO2(inputs);
      const result2 = calculateCO2(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
