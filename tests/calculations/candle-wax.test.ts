/**
 * CandleWax Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculateCandleWax } from '../../src/components/calculators/CandleWaxCalculator/calculations';
import {
  CONTAINER_PRESETS,
  type CandleWaxInputs,
} from '../../src/components/calculators/CandleWaxCalculator/types';

describe('CandleWaxCalculator', () => {
  describe('calculateCandleWax', () => {
    it('should calculate wax for a standard 8oz jar', () => {
      const inputs: CandleWaxInputs = {
        calculationMode: 'dimensions',
        containerDiameter: 3,
        containerHeight: 4,
        containerShape: 'cylinder',
        ovalWidth: 0,
        fillPercentage: 90,
        directVolume: 0,
        volumeUnit: 'ounces',
        waxType: 'soy-464',
        numberOfContainers: 1,
        weightUnit: 'ounces',
      };

      const result = calculateCandleWax(inputs);

      expect(result.containerVolume).toBeGreaterThan(0);
      expect(result.usableVolume).toBeGreaterThan(0);
      expect(result.waxWeight).toBeGreaterThan(0);
      expect(result.burnTime).toBeGreaterThan(0);
      expect(result.suggestedWickSize).toBeDefined();
    });

    // Fluid ounces to the rim and advised wax fill (oz) from supplier pages, read 2026-12-24:
    // candlescience.com/containers (tins, straight sided, tumbler, 16oz mason), jarstore.com (Libbey)
    it.each([
      ['4oz Tin', 4.7, 2.7],
      ['8oz Tin', 8.5, 5.0],
      ['8oz Straight Side', 9.3, 5.8],
      ['9oz Tumbler', 11.9, 8.5],
      ['12oz Status', 12.5, 9],
      ['16oz Mason', 16.4, 12.3],
      ['3-Wick 14oz', 14, 10],
    ])('has a %s button that holds what the real container holds', (label, rimFlOz, waxOz) => {
      const preset = CONTAINER_PRESETS.find((p) => p.label === label)!;
      const result = calculateCandleWax({
        calculationMode: 'dimensions',
        containerDiameter: preset.diameter,
        containerHeight: preset.height,
        containerShape: preset.shape,
        ovalWidth: 0,
        fillPercentage: 85,
        directVolume: 0,
        volumeUnit: 'ounces',
        waxType: 'soy-464',
        numberOfContainers: 1,
        weightUnit: 'ounces',
      });

      expect(Math.abs(result.containerVolume / rimFlOz - 1)).toBeLessThan(0.07);
      expect(Math.abs(result.waxWeight - waxOz)).toBeLessThan(1.5);
    });

    it('should calculate using direct volume mode', () => {
      const inputs: CandleWaxInputs = {
        calculationMode: 'volume',
        containerDiameter: 0,
        containerHeight: 0,
        containerShape: 'cylinder',
        ovalWidth: 0,
        fillPercentage: 100,
        directVolume: 8,
        volumeUnit: 'ounces',
        waxType: 'soy-464',
        numberOfContainers: 1,
        weightUnit: 'ounces',
      };

      const result = calculateCandleWax(inputs);

      expect(result.waxWeight).toBeGreaterThan(0);
      // Soy 464 density is 0.86, so 8oz volume = ~6.88oz wax
      expect(result.waxWeightPerContainer).toBeCloseTo(6.88, 0);
    });

    const tenOunces: CandleWaxInputs = {
      calculationMode: 'volume',
      containerDiameter: 3,
      containerHeight: 3,
      containerShape: 'cylinder',
      ovalWidth: 2,
      fillPercentage: 85,
      directVolume: 10,
      volumeUnit: 'ounces',
      waxType: 'soy-464',
      numberOfContainers: 1,
      weightUnit: 'ounces',
    };

    it('gives pounds to a hundredth, so one candle is not 2 oz out', () => {
      expect(calculateCandleWax(tenOunces).waxWeight).toBe(7.3);
      expect(calculateCandleWax({ ...tenOunces, weightUnit: 'pounds' }).waxWeight).toBe(0.46);
    });

    it.each([
      { directVolume: -10 },
      { directVolume: 0 },
      { numberOfContainers: -3 },
      { calculationMode: 'dimensions', containerHeight: -3 },
    ] as Partial<CandleWaxInputs>[])('gives 0 wax for %o', (edge) => {
      expect(calculateCandleWax({ ...tenOunces, ...edge }).waxWeight).toBe(0);
    });

    it('should scale for multiple containers', () => {
      const inputs: CandleWaxInputs = {
        calculationMode: 'volume',
        containerDiameter: 0,
        containerHeight: 0,
        containerShape: 'cylinder',
        ovalWidth: 0,
        fillPercentage: 100,
        directVolume: 8,
        volumeUnit: 'ounces',
        waxType: 'soy-464',
        numberOfContainers: 10,
        weightUnit: 'ounces',
      };

      const result = calculateCandleWax(inputs);

      expect(result.waxWeight).toBeGreaterThan(result.waxWeightPerContainer);
    });

    it('should produce consistent results', () => {
      const inputs: CandleWaxInputs = {
        calculationMode: 'dimensions',
        containerDiameter: 3,
        containerHeight: 4,
        containerShape: 'cylinder',
        ovalWidth: 0,
        fillPercentage: 90,
        directVolume: 0,
        volumeUnit: 'ounces',
        waxType: 'soy-464',
        numberOfContainers: 1,
        weightUnit: 'ounces',
      };

      const result1 = calculateCandleWax(inputs);
      const result2 = calculateCandleWax(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
