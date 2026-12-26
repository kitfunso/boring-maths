/**
 * KilnCost Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { CONE_TEMPS as CLAY_CONE_TEMPS } from '../../src/components/calculators/ClayShrinkageCalculator/types';
import { calculateKilnCost } from '../../src/components/calculators/KilnCostCalculator/calculations';
import {
  CONE_TEMPS,
  type KilnCostInputs,
} from '../../src/components/calculators/KilnCostCalculator/types';

describe('KilnCostCalculator', () => {
  describe('calculateKilnCost', () => {
    it('should calculate cost for a bisque firing', () => {
      const inputs: KilnCostInputs = {
        kilnType: 'electric',
        kilnSize: 7,
        kilnWattage: 11.5,
        targetCone: '04',
        firingType: 'bisque',
        firingTime: 8,
        electricityRate: 0.12,
        gasRate: 0,
        gasUnit: 'therm',
        firingSchedule: 'medium',
        loadDensity: 'medium',
      };

      const result = calculateKilnCost(inputs);

      expect(result.totalCost).toBeGreaterThan(0);
      expect(result.energyUsed).toBeGreaterThan(0);
      expect(result.estimatedTime).toBeGreaterThan(0);
      expect(result.peakTemperature).toBeGreaterThan(1000);
      expect(result.co2Emissions).toBeGreaterThan(0);
    });

    // Orton chart, self-supporting cones at 108°F/hour:
    // https://www.theceramicshop.com/technical_info/Cones/Orton-Cone-Chart-F-022-14.pdf
    it.each([
      ['022', 1087, 586],
      ['021', 1112, 600],
      ['020', 1159, 626],
      ['019', 1252, 678],
      ['018', 1319, 715],
      ['06', 1828, 998],
      ['04', 1945, 1063],
      ['4', 2124, 1162],
      ['5', 2167, 1186],
      ['6', 2232, 1222],
      ['10', 2345, 1285],
    ])('gives cone %s its Orton temperature', (cone, tempF, tempC) => {
      expect(CONE_TEMPS.find((c) => c.cone === cone)).toMatchObject({ tempF, tempC });
    });

    it('gives a cone the same temperature as the clay shrinkage tool', () => {
      expect(CONE_TEMPS).toEqual(
        expect.arrayContaining(
          CLAY_CONE_TEMPS.map(({ cone, tempF, tempC }) =>
            expect.objectContaining({ cone, tempF, tempC })
          )
        )
      );
    });

    const pageExample: KilnCostInputs = {
      kilnType: 'electric',
      kilnSize: 4.5,
      kilnWattage: 8,
      targetCone: '6',
      firingType: 'glaze',
      firingTime: 8,
      electricityRate: 0.18,
      gasRate: 1.5,
      gasUnit: 'therm',
      firingSchedule: 'medium',
      loadDensity: 'medium',
    };

    // EPA eGRID 2023, US row: 767.2 lb CO2 per MWh made, 4.2% lost on the way to the socket
    it('uses the US average CO2 rate, as in the worked example', () => {
      const result = calculateKilnCost(pageExample);

      expect(result).toMatchObject({ energyUsed: 48.8, totalCost: 8.78 });
      expect(result.co2Emissions).toBeCloseTo((48.8 * 0.7672) / 0.958, 0);
    });

    it.each([
      { kilnSize: -7 },
      { kilnWattage: -8 },
      { firingType: 'custom', firingTime: -8 },
      { kilnType: 'gas', kilnSize: 0 },
      { kilnType: 'gas', gasRate: -1 },
    ] as Partial<KilnCostInputs>[])('gives a cost of 0 or more for %o', (edge) => {
      const result = calculateKilnCost({ ...pageExample, ...edge });

      for (const key of ['totalCost', 'energyUsed', 'co2Emissions', 'costPerCubicFoot'] as const) {
        expect(result[key]).toBeGreaterThanOrEqual(0);
      }
    });

    it('should reach higher temperature for cone 6 vs cone 04', () => {
      const bisque: KilnCostInputs = {
        kilnType: 'electric',
        kilnSize: 7,
        kilnWattage: 11.5,
        targetCone: '04',
        firingType: 'bisque',
        firingTime: 8,
        electricityRate: 0.12,
        gasRate: 0,
        gasUnit: 'therm',
        firingSchedule: 'medium',
        loadDensity: 'medium',
      };

      const glaze: KilnCostInputs = {
        ...bisque,
        targetCone: '6',
        firingType: 'glaze',
        firingTime: 10,
      };

      const bisqueResult = calculateKilnCost(bisque);
      const glazeResult = calculateKilnCost(glaze);

      expect(glazeResult.peakTemperature).toBeGreaterThan(bisqueResult.peakTemperature);
      expect(glazeResult.totalCost).toBeGreaterThanOrEqual(bisqueResult.totalCost);
    });

    it('should scale cost with electricity rate', () => {
      const cheap: KilnCostInputs = {
        kilnType: 'electric',
        kilnSize: 7,
        kilnWattage: 11.5,
        targetCone: '6',
        firingType: 'glaze',
        firingTime: 10,
        electricityRate: 0.08,
        gasRate: 0,
        gasUnit: 'therm',
        firingSchedule: 'medium',
        loadDensity: 'medium',
      };

      const expensive: KilnCostInputs = { ...cheap, electricityRate: 0.25 };

      const cheapResult = calculateKilnCost(cheap);
      const expensiveResult = calculateKilnCost(expensive);

      expect(expensiveResult.totalCost).toBeGreaterThan(cheapResult.totalCost);
    });

    it('should produce consistent results', () => {
      const inputs: KilnCostInputs = {
        kilnType: 'electric',
        kilnSize: 10,
        kilnWattage: 15,
        targetCone: '10',
        firingType: 'glaze',
        firingTime: 12,
        electricityRate: 0.15,
        gasRate: 0,
        gasUnit: 'therm',
        firingSchedule: 'slow',
        loadDensity: 'heavy',
      };

      const result1 = calculateKilnCost(inputs);
      const result2 = calculateKilnCost(inputs);

      expect(result1.totalCost).toBe(result2.totalCost);
      expect(result1.energyUsed).toBe(result2.energyUsed);
    });
  });
});
