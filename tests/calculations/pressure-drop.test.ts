/**
 * PressureDropCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculatePressureDrop } from '../../src/components/calculators/PressureDropCalculator/calculations';
import { getDefaultInputs } from '../../src/components/calculators/PressureDropCalculator/types';

describe('PressureDropCalculator', () => {
  describe('calculatePressureDrop', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculatePressureDrop(inputs);

      expect(result.pressureDrop).toBeCloseTo(87.189, 2);
      expect(result.headLoss).toBeCloseTo(8.906, 2);
      expect(result.frictionFactor).toBeCloseTo(0.0218, 2);
      expect(result.reynoldsNumber).toBe(99601);
      expect(result.flowRegime).toBe('Turbulent');
      expect(result.velocity).toBe(2);
      expect(result.relativeRoughness).toBeCloseTo(0.0008999999999999999, 2);
      expect(result.pressureDropPer100).toBeCloseTo(87.189, 2);
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.diameter = 0;

      const result = calculatePressureDrop(inputs);

      expect(result).toBeDefined();
      expect(typeof result.pressureDrop).toBe('number');
    });

    it.each(['diameter', 'length', 'velocity', 'density', 'viscosity'] as const)(
      'gives no result without a %s',
      (field) => {
        for (const value of [0, -5]) {
          const result = calculatePressureDrop({ ...getDefaultInputs(), [field]: value });

          expect(result.isValid).toBe(false);
          for (const number of Object.values(result)) {
            if (typeof number === 'number') expect(Number.isFinite(number)).toBe(true);
          }
        }
      }
    );

    it('gives the same velocity head in feet as in metres', () => {
      const metric = calculatePressureDrop(getDefaultInputs());
      const imperial = calculatePressureDrop({
        ...getDefaultInputs(),
        unitSystem: 'imperial',
        velocity: 2 / 0.3048,
      });

      // 2 m/s squared / (2 x 9.81) = 0.204 m = 0.669 ft
      expect(metric.velocityHead).toBeCloseTo(0.204, 3);
      expect(imperial.velocityHead).toBeCloseTo(0.669, 3);
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.diameter = 5000;

      const result = calculatePressureDrop(inputs);

      expect(result).toBeDefined();
      expect(typeof result.pressureDrop).toBe('number');
      expect(isFinite(result.pressureDrop)).toBe(true);
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculatePressureDrop(inputs);
      const result2 = calculatePressureDrop(inputs);

      expect(result1).toEqual(result2);
    });

    it('gives the small loss of air in a short duct, not 0', () => {
      const result = calculatePressureDrop({
        ...getDefaultInputs(),
        diameter: 100,
        length: 2,
        velocity: 1,
        density: 1.2,
        viscosity: 0.0000181,
      });

      // f 0.0351 x (2 / 0.1) x (1.2 x 1² / 2) = 0.42 Pa
      expect(result.pressureDrop).toBeCloseTo(0.00042, 5);
    });
  });
});
