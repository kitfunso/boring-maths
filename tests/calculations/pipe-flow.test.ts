/**
 * PipeFlowCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculatePipeFlow } from '../../src/components/calculators/PipeFlowCalculator/calculations';
import { getDefaultInputs } from '../../src/components/calculators/PipeFlowCalculator/types';

describe('PipeFlowCalculator', () => {
  describe('calculatePipeFlow', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculatePipeFlow(inputs);

      expect(result.diameter).toBe(50);
      expect(result.velocity).toBe(2);
      expect(result.flowRate).toBeCloseTo(14.14, 2);
      expect(result.crossSectionalArea).toBeCloseTo(1963.9, 1);
      expect(result.hydraulicDiameter).toBe(50);
      expect(result.velocityStatus).toBe('optimal');
      expect(result.velocityWarning).toBe('Velocity is within recommended range');
      expect(result.standardPipeSize).toBe('50mm');
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.diameter = 0;

      const result = calculatePipeFlow(inputs);

      expect(result).toBeDefined();
      expect(typeof result.diameter).toBe('number');
    });

    it.each([
      [16, '65mm (next size up)'], // 53.2 mm: a 50 mm pipe is too small
      [14.14, '50mm'],
      [2500, 'larger than 600mm'], // 664.9 mm
    ])('sizes the pipe for %s m³/h as %s', (flowRate, size) => {
      expect(calculatePipeFlow({ ...getDefaultInputs(), flowRate }).standardPipeSize).toBe(size);
    });

    it.each([
      ['diameter', 'velocity'],
      ['diameter', 'flowRate'],
      ['velocity', 'diameter'],
      ['flowRate', 'velocity'],
    ] as const)('gives no %s without a %s', (solveFor, field) => {
      for (const value of [0, -5]) {
        const result = calculatePipeFlow({ ...getDefaultInputs(), solveFor, [field]: value });

        expect(result.isValid).toBe(false);
        expect(Number.isFinite(result[solveFor])).toBe(true);
      }
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.diameter = 5000;

      const result = calculatePipeFlow(inputs);

      expect(result).toBeDefined();
      expect(typeof result.diameter).toBe('number');
      expect(isFinite(result.diameter)).toBe(true);
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculatePipeFlow(inputs);
      const result2 = calculatePipeFlow(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
