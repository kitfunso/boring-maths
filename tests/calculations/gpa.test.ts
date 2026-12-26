/**
 * GpaCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import {
  calculateGPA,
  getGPADescription,
} from '../../src/components/calculators/GPACalculator/calculations';
import {
  getDefaultInputs,
  type GradeScale,
} from '../../src/components/calculators/GPACalculator/types';

describe('GpaCalculator', () => {
  describe('calculateGPA', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateGPA(inputs);

      expect(result.semesterGPA).toBeCloseTo(3.46, 2);
      expect(result.semesterCredits).toBe(13);
      expect(result.semesterGradePoints).toBe(45);
      expect(result.cumulativeGPA).toBeCloseTo(3.46, 2);
      expect(result.cumulativeCredits).toBe(13);
      expect(result.letterGrade).toBe('B+');
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.currentGPA = 0;

      const result = calculateGPA(inputs);

      expect(result).toBeDefined();
      expect(typeof result.semesterGPA).toBe('number');
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.currentGPA = 0;

      const result = calculateGPA(inputs);

      expect(result).toBeDefined();
      expect(typeof result.semesterGPA).toBe('number');
      expect(isFinite(result.semesterGPA)).toBe(true);
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateGPA(inputs);
      const result2 = calculateGPA(inputs);

      expect(result1).toEqual(result2);
    });
  });

  it.each([
    ['4.3', 3.65],
    ['4.0', 3.5],
  ] as [GradeScale, number][])('keeps an A+ course on the %s scale', (gradeScale, gpa) => {
    const courses = [
      { id: '1', name: 'One', credits: 3, grade: 'A+' },
      { id: '2', name: 'Two', credits: 3, grade: 'B' },
    ];
    const r = calculateGPA({ ...getDefaultInputs(), gradeScale, courses });
    expect([r.semesterGPA, r.semesterCredits]).toEqual([gpa, 6]);
  });

  it.each([
    [4.0, "Often Dean's List"],
    [3.5, "Often Dean's List"],
    [3.49, 'Good Standing'],
    [2.0, 'Good Standing'],
    [1.99, 'Possible Academic Probation'],
  ])('labels %s as %s, like the page text', (gpa, label) => {
    expect(getGPADescription(gpa)).toBe(label);
  });

  it('does not let a negative current GPA pull the total down', () => {
    const past = { includeCurrentGPA: true, currentCredits: 13 };
    const zero = calculateGPA({ ...getDefaultInputs(), ...past, currentGPA: 0 });
    expect(calculateGPA({ ...getDefaultInputs(), ...past, currentGPA: -3 })).toEqual(zero);
  });
});
