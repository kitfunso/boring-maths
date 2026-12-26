/**
 * ToolDeflection Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculateToolDeflection } from '../../src/components/calculators/ToolDeflectionCalculator/calculations';
import type { ToolDeflectionInputs } from '../../src/components/calculators/ToolDeflectionCalculator/types';

const CUT: ToolDeflectionInputs = {
  toolDiameter: 0.25,
  stickout: 1,
  lengthUnit: 'inches',
  toolMaterial: 'carbide',
  cuttingForce: 10,
  forceUnit: 'lbs',
  calculationMode: 'parameters',
  depthOfCut: 0.1,
  widthOfCut: 0.125,
  feedRate: 10,
  spindleRpm: 3600,
  specificForce: 2100,
};

describe('ToolDeflectionCalculator', () => {
  // Chip area = 0.1 x 0.125 x 10 / (pi x 0.25 x 3600) = 0.0000442 sq in = 0.02852 mm2.
  // Force = 2100 x 0.02852 = 59.9 N = 13.47 lb. The stiff diameter is 0.8 x 0.25 = 0.2 in,
  // so I = pi x 0.2^4 / 64 and the bend is 13.47 x 1 / (3 x 87,000,000 x I) = 0.000657 in.
  it('works out the force from the chip area and the specific cutting force', () => {
    const result = calculateToolDeflection(CUT);

    expect(result.deflection).toBeCloseTo(0.000657, 6);
    expect(result.deflectionRatio).toBe(2.63);
  });

  it('gives the same answer for the same cut in mm', () => {
    const result = calculateToolDeflection({
      ...CUT,
      lengthUnit: 'mm',
      toolDiameter: 6.35,
      stickout: 25.4,
      depthOfCut: 2.54,
      widthOfCut: 3.175,
      feedRate: 254,
    });

    expect(result.deflection).toBeCloseTo(0.000657 * 25.4, 4);
    expect(result.deflectionRatio).toBe(2.63);
  });

  it('counts a fluted tool as a bar of 80% of its diameter', () => {
    const result = calculateToolDeflection({ ...CUT, calculationMode: 'force' });

    // 3 x 87,000,000 x pi x 0.2^4 / 64 = 20,499 lb an inch
    expect(result.stiffness).toBe(20499);
  });

  it('never tells the user to take a thinner shank', () => {
    const result = calculateToolDeflection({ ...CUT, calculationMode: 'force', cuttingForce: 50 });

    expect(result.status).toBe('danger');
    expect(result.recommendations.join()).not.toMatch(/reduced-shank/);
  });

  it.each([
    ['tool diameter', { toolDiameter: 0 }],
    ['stickout', { stickout: 0 }],
    ['spindle speed', { spindleRpm: 0 }],
    ['depth of cut', { depthOfCut: 0 }],
    ['width of cut', { widthOfCut: 0 }],
    ['feed rate', { feedRate: 0 }],
    ['cutting force', { calculationMode: 'force' as const, cuttingForce: 0 }],
    ['tool diameter above 0', { toolDiameter: -1 }],
    ['feed rate', { feedRate: NaN }],
  ])('asks for a value with no %s', (_, change) => {
    const result = calculateToolDeflection({ ...CUT, ...change });

    expect(result.isValid).toBe(false);
    expect([result.deflection, result.deflectionRatio, result.stiffness]).toEqual([0, 0, 0]);
  });

  describe('calculateToolDeflection', () => {
    it('should calculate deflection for a 1/2" carbide endmill', () => {
      const inputs: ToolDeflectionInputs = {
        toolDiameter: 0.5,
        stickout: 2.0,
        lengthUnit: 'inches',
        toolMaterial: 'carbide',
        cuttingForce: 50,
        forceUnit: 'lbs',
        calculationMode: 'force',
        depthOfCut: 0.1,
        widthOfCut: 0.25,
        feedRate: 10,
        spindleRpm: 3600,
        specificForce: 2100,
      };

      const result = calculateToolDeflection(inputs);

      expect(result.deflection).toBeGreaterThan(0);
      expect(result.deflection).toBeLessThan(0.01); // sub-0.01" for typical setup
      expect(result.momentOfInertia).toBeGreaterThan(0);
    });

    it('should increase with stickout length', () => {
      const short: ToolDeflectionInputs = {
        toolDiameter: 0.5,
        stickout: 1.5,
        lengthUnit: 'inches',
        toolMaterial: 'carbide',
        cuttingForce: 50,
        forceUnit: 'lbs',
        calculationMode: 'force',
        depthOfCut: 0.1,
        widthOfCut: 0.25,
        feedRate: 10,
        spindleRpm: 3600,
        specificForce: 2100,
      };

      const long: ToolDeflectionInputs = { ...short, stickout: 4.0 };

      const shortResult = calculateToolDeflection(short);
      const longResult = calculateToolDeflection(long);

      // Deflection scales with L^3
      expect(longResult.deflection).toBeGreaterThan(shortResult.deflection);
    });

    it('should decrease with larger diameter', () => {
      const small: ToolDeflectionInputs = {
        toolDiameter: 0.25,
        stickout: 2.0,
        lengthUnit: 'inches',
        toolMaterial: 'carbide',
        cuttingForce: 50,
        forceUnit: 'lbs',
        calculationMode: 'force',
        depthOfCut: 0.1,
        widthOfCut: 0.125,
        feedRate: 10,
        spindleRpm: 3600,
        specificForce: 2100,
      };

      const large: ToolDeflectionInputs = { ...small, toolDiameter: 0.75 };

      const smallResult = calculateToolDeflection(small);
      const largeResult = calculateToolDeflection(large);

      expect(largeResult.deflection).toBeLessThan(smallResult.deflection);
    });

    it('should produce consistent results', () => {
      const inputs: ToolDeflectionInputs = {
        toolDiameter: 0.5,
        stickout: 2.0,
        lengthUnit: 'inches',
        toolMaterial: 'carbide',
        cuttingForce: 50,
        forceUnit: 'lbs',
        calculationMode: 'force',
        depthOfCut: 0.1,
        widthOfCut: 0.25,
        feedRate: 10,
        spindleRpm: 3600,
        specificForce: 2100,
      };

      const result1 = calculateToolDeflection(inputs);
      const result2 = calculateToolDeflection(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
