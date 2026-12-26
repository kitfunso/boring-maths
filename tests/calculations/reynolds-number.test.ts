/**
 * ReynoldsNumberCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculateReynolds } from '../../src/components/calculators/ReynoldsNumberCalculator/calculations';
import { getDefaultInputs } from '../../src/components/calculators/ReynoldsNumberCalculator/types';

describe('ReynoldsNumberCalculator', () => {
  describe('calculateReynolds', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateReynolds(inputs);

      // NIST webbook, water at 20 °C: 1001.4 µPa·s / 998.21 kg/m³ = 1.003e-6 m²/s, so Re = 99,680
      expect(Math.abs(result.reynoldsNumber / 99680 - 1)).toBeLessThan(0.002);
      expect(result.kinematicViscosity * 1e6).toBeCloseTo(1.003, 2);
      expect(result.frictionFactorEstimate).toBeCloseTo(0.0178, 4);
    });

    // NIST webbook at 1 atm: °C, viscosity in µPa·s, density in kg/m³
    it.each([
      [0.01, 1791.1, 999.84],
      [10, 1305.5, 999.7],
      [40, 652.61, 992.21],
      [60, 465.96, 983.19],
      [80, 354.01, 971.78],
    ])('matches NIST water at %s °C', (temperature, viscosity, density) => {
      const result = calculateReynolds({ ...getDefaultInputs(), temperature });

      const expected = (viscosity * 1e-6) / density;
      expect(Math.abs(result.kinematicViscosity / expected - 1)).toBeLessThan(0.03);
    });

    it('uses air at 1.204 kg/m³ at 20 °C', () => {
      const result = calculateReynolds({ ...getDefaultInputs(), fluidType: 'air' });

      // 1.813e-5 Pa·s / 1.204 kg/m³
      expect(result.kinematicViscosity * 1e5).toBeCloseTo(1.506, 2);
    });

    it.each([
      ['no diameter', { diameter: 0 }],
      ['a negative velocity', { velocity: -1 }],
      ['ice', { temperature: -5 }],
      ['boiling water', { temperature: 101 }],
      ['air at absolute zero', { fluidType: 'air' as const, temperature: -273.15 }],
      ['a custom fluid without a viscosity', { fluidType: 'custom' as const, kinematicViscosity: 0 }],
    ])('gives no result for %s', (_case, change) => {
      const result = calculateReynolds({ ...getDefaultInputs(), ...change });

      expect(result.isValid).toBe(false);
      expect(Number.isFinite(result.reynoldsNumber)).toBe(true);
      expect(Number.isFinite(result.frictionFactorEstimate)).toBe(true);
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.diameter = 0;

      const result = calculateReynolds(inputs);

      expect(result).toBeDefined();
      expect(typeof result.reynoldsNumber).toBe('number');
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.diameter = 5000;

      const result = calculateReynolds(inputs);

      expect(result).toBeDefined();
      expect(typeof result.reynoldsNumber).toBe('number');
      expect(isFinite(result.reynoldsNumber)).toBe(true);
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateReynolds(inputs);
      const result2 = calculateReynolds(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
