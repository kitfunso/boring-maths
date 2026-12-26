/**
 * BmiCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import {
  calculateBMI,
  convertUnits,
} from '../../src/components/calculators/BMICalculator/calculations';
import { getDefaultInputs } from '../../src/components/calculators/BMICalculator/types';

describe('BmiCalculator', () => {
  describe('calculateBMI', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateBMI(inputs);

      expect(result.bmi).toBeCloseTo(24.2, 1);
      expect(result.category).toBe('Normal');
      expect(result.categoryColor).toBe('green');
      expect(result.weightToHealthy).toBe(0);
      expect(result.isHealthy).toBe(true);
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.heightCm = 0;

      const result = calculateBMI(inputs);

      expect(result).toBeDefined();
      expect(typeof result.bmi).toBe('number');
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.heightCm = 17000;

      const result = calculateBMI(inputs);

      expect(result).toBeDefined();
      expect(typeof result.bmi).toBe('number');
      expect(isFinite(result.bmi)).toBe(true);
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateBMI(inputs);
      const result2 = calculateBMI(inputs);

      expect(result1).toEqual(result2);
    });

    it.each([
      [5, 4, [108, 145]],
      [5, 8, [122, 164]],
      [6, 0, [136, 184]],
    ])('gives the healthy range that the FAQ states for %i ft %i in', (ft, inch, expected) => {
      const r = calculateBMI({
        ...getDefaultInputs(),
        unitSystem: 'imperial',
        heightFeet: ft,
        heightInches: inch,
      });
      const { min, max } = r.healthyWeightRange;
      expect([Math.round(min), Math.round(max)]).toEqual(expected);
    });

    // 200 cm gives BMI = kg / 4
    it.each([
      [73.7, 18.4, 'Underweight', 0.3],
      [74, 18.5, 'Normal', 0],
      [99.6, 24.9, 'Normal', 0],
      [99.7, 24.9, 'Normal', 0],
      [99.9, 25, 'Overweight', 0.3],
      [100, 25, 'Overweight', 0.4],
      [120, 30, 'Obese', 20.4],
    ])('200 cm and %f kg gives one message', (weightKg, bmi, category, toHealthy) => {
      const r = calculateBMI({ ...getDefaultInputs(), heightCm: 200, weightKg });
      expect([r.bmi, r.category, r.weightToHealthy]).toEqual([bmi, category, toHealthy]);
      expect(r.message).toBeNull();
    });

    it.each([
      [0, 70],
      [170, 0],
      [0, 0],
      [-170, 70],
      [170, -70],
      [1.7, 70],
      [85, 70],
      [170, 5],
      [NaN, 70],
    ])('asks for the numbers at %f cm and %f kg', (heightCm, weightKg) => {
      const r = calculateBMI({ ...getDefaultInputs(), heightCm, weightKg });
      expect(r.message).toMatch(/Enter your height and weight/);
      expect([r.bmi, r.category]).toEqual([0, '']);
    });

    it.each([
      [172, 74, [5, 7.717, 163.142], 'Overweight'],
      [182.9, 80, [6, 0.008, 176.37], 'Normal'],
      [170, 70, [5, 6.929, 154.324], 'Normal'],
    ])('%f cm and %f kg keep the category in pounds', (heightCm, weightKg, body, category) => {
      const metric = { ...getDefaultInputs(), heightCm, weightKg };
      const imperial = convertUnits(metric, 'imperial');
      expect([imperial.heightFeet, imperial.heightInches, imperial.weightLbs]).toEqual(body);
      expect([calculateBMI(metric).category, calculateBMI(imperial).category]).toEqual([
        category,
        category,
      ]);
      expect(convertUnits(imperial, 'metric').weightKg).toBe(weightKg);
    });
  });
});
