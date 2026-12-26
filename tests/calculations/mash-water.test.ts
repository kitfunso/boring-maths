/**
 * MashWater Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculateMashWater } from '../../src/components/calculators/MashWaterCalculator/calculations';
import type { MashWaterInputs } from '../../src/components/calculators/MashWaterCalculator/types';

describe('MashWaterCalculator', () => {
  describe('calculateMashWater', () => {
    it('should calculate strike water for a 5 gallon batch', () => {
      const inputs: MashWaterInputs = {
        grainWeight: 10,
        weightUnit: 'pounds',
        grainTemp: 68,
        targetMashTemp: 152,
        tempUnit: 'fahrenheit',
        mashThickness: 1.25,
        equipmentLoss: 0.5,
        grainAbsorption: 0.12,
        boilTime: 60,
        evaporationRate: 1,
        preboilVolume: 6.5,
        volumeUnit: 'gallons',
        spargeType: 'batch',
        batchSpargeCount: 2,
      };

      const result = calculateMashWater(inputs);

      expect(result.strikeWaterTemp).toBeGreaterThan(inputs.targetMashTemp);
      expect(result.strikeWaterVolume).toBeGreaterThan(0);
      expect(result.totalWaterNeeded).toBeGreaterThan(result.strikeWaterVolume);
    });

    const defaults: MashWaterInputs = {
      grainWeight: 10,
      weightUnit: 'pounds',
      grainTemp: 68,
      targetMashTemp: 152,
      tempUnit: 'fahrenheit',
      mashThickness: 1.25,
      equipmentLoss: 0.25,
      grainAbsorption: 0.125,
      boilTime: 60,
      evaporationRate: 1,
      preboilVolume: 6.5,
      volumeUnit: 'gallons',
      spargeType: 'batch',
      batchSpargeCount: 2,
    };

    // BYO: grain keeps 0.5 quarts per pound, so 10 lb keeps 5 quarts = 1.25 gal
    it('counts the water that the grain keeps in gallons', () => {
      const result = calculateMashWater(defaults);

      expect(result.waterAbsorbedByGrain).toBe(1.25);
      expect(result.spargeWaterVolume).toBe(4.88); // 6.5 - (3.125 - 1.25 - 0.25)
      expect(result.totalWaterNeeded).toBe(8);
    });

    it('gives a metric brewer the same mash as an imperial one', () => {
      const result = calculateMashWater({
        ...defaults,
        grainWeight: 5,
        weightUnit: 'kg',
        grainTemp: 20,
        targetMashTemp: 67,
        tempUnit: 'celsius',
        equipmentLoss: 1,
        evaporationRate: 4,
        preboilVolume: 25,
        volumeUnit: 'liters',
      });

      expect(result.strikeWaterTemp).toBe(74.5); // 0.16 x 47 + 67
      expect(result.strikeWaterVolume).toBeCloseTo(13.04, 1); // 5 kg x 2.6 L/kg
      expect(result.waterAbsorbedByGrain).toBeCloseTo(5.2, 1); // 5 kg x 1.04 L/kg
    });

    it('puts all the water in the mash when there is no sparge', () => {
      const result = calculateMashWater({ ...defaults, spargeType: 'no-sparge' });

      expect(result.strikeWaterVolume).toBe(8); // 6.5 + 1.25 absorbed + 0.25 dead space
      expect(result.firstRunningsVolume).toBe(6.5);
      expect(result.totalWaterNeeded).toBe(8);
      expect(result.strikeWaterTemp).toBe(157.3); // 0.2 / 3.2 qt/lb x 84 + 152
    });

    it.each([
      { grainWeight: 0 },
      { grainWeight: 0, preboilVolume: 0, equipmentLoss: 0 },
      { grainWeight: -10, preboilVolume: -5 },
      { mashThickness: 0.75, grainAbsorption: 0.2 },
      { boilTime: 1e6 },
    ])('gives no NaN and no negative water for %o', (edge) => {
      for (const spargeType of ['batch', 'fly', 'no-sparge'] as const) {
        const result = calculateMashWater({ ...defaults, ...edge, spargeType });

        for (const value of Object.values(result).filter((v) => typeof v === 'number')) {
          expect(value).toBeGreaterThanOrEqual(0);
          expect(value).toBeLessThan(Infinity);
        }
      }
    });

    it('should calculate higher strike temp for colder grain', () => {
      const warm: MashWaterInputs = {
        grainWeight: 10,
        weightUnit: 'pounds',
        grainTemp: 72,
        targetMashTemp: 152,
        tempUnit: 'fahrenheit',
        mashThickness: 1.25,
        equipmentLoss: 0.5,
        grainAbsorption: 0.12,
        boilTime: 60,
        evaporationRate: 1,
        preboilVolume: 6.5,
        volumeUnit: 'gallons',
        spargeType: 'batch',
        batchSpargeCount: 2,
      };

      const cold: MashWaterInputs = { ...warm, grainTemp: 40 };

      const warmResult = calculateMashWater(warm);
      const coldResult = calculateMashWater(cold);

      expect(coldResult.strikeWaterTemp).toBeGreaterThan(warmResult.strikeWaterTemp!);
    });

    it('should handle no-sparge brewing', () => {
      const inputs: MashWaterInputs = {
        grainWeight: 12,
        weightUnit: 'pounds',
        grainTemp: 68,
        targetMashTemp: 152,
        tempUnit: 'fahrenheit',
        mashThickness: 2.0,
        equipmentLoss: 0.5,
        grainAbsorption: 0.12,
        boilTime: 60,
        evaporationRate: 1,
        preboilVolume: 6.5,
        volumeUnit: 'gallons',
        spargeType: 'no-sparge',
        batchSpargeCount: 0,
      };

      const result = calculateMashWater(inputs);

      expect(result.strikeWaterTemp).toBeGreaterThan(0);
      expect(result.strikeWaterVolume).toBeGreaterThan(0);
    });

    it('should produce consistent results', () => {
      const inputs: MashWaterInputs = {
        grainWeight: 10,
        weightUnit: 'pounds',
        grainTemp: 68,
        targetMashTemp: 152,
        tempUnit: 'fahrenheit',
        mashThickness: 1.25,
        equipmentLoss: 0.5,
        grainAbsorption: 0.12,
        boilTime: 60,
        evaporationRate: 1,
        preboilVolume: 6.5,
        volumeUnit: 'gallons',
        spargeType: 'batch',
        batchSpargeCount: 2,
      };

      const result1 = calculateMashWater(inputs);
      const result2 = calculateMashWater(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
