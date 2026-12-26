/**
 * IdealGasLawCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculateIdealGas } from '../../src/components/calculators/IdealGasLawCalculator/calculations';
import { getDefaultInputs } from '../../src/components/calculators/IdealGasLawCalculator/types';

describe('IdealGasLawCalculator', () => {
  it('gives no negative density for a negative molar mass', () => {
    expect(calculateIdealGas({ ...getDefaultInputs(), molarMass: -5 }).density).toBe(0);
  });

  describe('calculateIdealGas', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateIdealGas(inputs);

      expect(result.pressure).toBeCloseTo(101.38254910714285, 2);
      expect(result.volume).toBeCloseTo(22.4, 1);
      expect(result.moles).toBe(1);
      expect(result.temperature).toBe(0);
      expect(result.temperatureK).toBeCloseTo(273.15, 2);
      expect(result.density).toBeCloseTo(1.293, 2);
      expect(result.molarVolume).toBeCloseTo(22.4, 1);
      expect(result.compressibilityNote).toBe('Ideal gas assumption is reasonable');
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.pressure = 0;

      const result = calculateIdealGas(inputs);

      expect(result).toBeDefined();
      expect(typeof result.pressure).toBe('number');
    });

    it.each([
      ['no volume', { volume: 0 }],
      ['a negative amount', { moles: -1 }],
      ['no pressure', { solveFor: 'volume' as const, pressure: 0 }],
      ['absolute zero', { temperature: -273.15 }],
      ['less than absolute zero', { solveFor: 'moles' as const, temperature: -300 }],
      ['no amount', { solveFor: 'temperature' as const, moles: 0 }],
    ])('gives no result for %s', (_case, change) => {
      const result = calculateIdealGas({ ...getDefaultInputs(), ...change });

      expect(result.isValid).toBe(false);
      for (const value of Object.values(result)) {
        if (typeof value === 'number') expect(Number.isFinite(value)).toBe(true);
      }
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.pressure = 10132.5;

      const result = calculateIdealGas(inputs);

      expect(result).toBeDefined();
      expect(typeof result.pressure).toBe('number');
      expect(isFinite(result.pressure)).toBe(true);
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateIdealGas(inputs);
      const result2 = calculateIdealGas(inputs);

      expect(result1).toEqual(result2);
    });

    it('gives the density of a thin gas, not 0', () => {
      const result = calculateIdealGas({
        ...getDefaultInputs(),
        solveFor: 'volume',
        pressure: 0.1,
        temperature: 20,
        molarMass: 2.02,
      });

      // 100 Pa x 0.00202 kg/mol / (8.314 x 293.15 K)
      expect(result.density).toBeCloseTo(0.0000829, 7);
    });
  });
});
