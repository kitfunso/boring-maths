/**
 * PetCostCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculatePetCost } from '../../src/components/calculators/PetCost/calculations';
import { getDefaultInputs } from '../../src/components/calculators/PetCost/types';

describe('PetCostCalculator', () => {
  describe('calculatePetCost', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculatePetCost(inputs);

      expect(result.currency).toBe('USD');
      expect(result.petType).toBe('dog');
      expect(result.annualCost).toBe(2200);
      expect(result.monthlyCost).toBe(183);
      expect(result.lifetimeCost).toBe(20350);
      expect(result.expectedLifespan).toBe(12);
      expect(result.foodCost).toBe(600);
      expect(result.vetCost).toBe(500);
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.age = 0;

      const result = calculatePetCost(inputs);

      expect(result).toBeDefined();
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.groomingFrequency = 400;

      const result = calculatePetCost(inputs);

      expect(result).toBeDefined();
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculatePetCost(inputs);
      const result2 = calculatePetCost(inputs);

      expect(result1).toEqual(result2);
    });

    it.each([
      // nine years left (ages 3 to 11): vet 500 x (5 + 3 x 1.2 + 1.5); all else 1,700 a year
      [{}, 20350],
      // insurance 600 takes the same age factors
      [{ hasPetInsurance: true }, 20350 + 600 * 10.1],
    ])('adds up each year of age for the lifetime cost %o', (change, lifetime) => {
      expect(calculatePetCost({ ...getDefaultInputs(), ...change }).lifetimeCost).toBe(lifetime);
    });

    it.each([12, 15])('still counts one year for a dog of %i', (age) => {
      const result = calculatePetCost({ ...getDefaultInputs(), age });
      expect(result.remainingYears).toBe(1);
      expect(result.lifetimeCost).toBe(result.annualCost);
    });

    it.each(['dog', 'cat', 'bird', 'fish', 'rabbit', 'reptile'] as const)(
      'calls the start values for a %s about average',
      (petType) => {
        const result = calculatePetCost({ ...getDefaultInputs(), petType });
        expect(result.comparisonToAverage).toBe('average');
      }
    );

    it('switching daycare on adds its cost', () => {
      const result = calculatePetCost({ ...getDefaultInputs(), useDaycare: true });
      expect(result.daycareCost).toBe(1440); // 30 x 4 days x 12
    });

    it.each([
      ['USD', 3000],
      ['GBP', 2400],
      ['EUR', 2700],
    ] as const)('recommends a medium dog emergency fund in %s', (currency, fund) => {
      expect(calculatePetCost(getDefaultInputs(currency)).recommendedEmergencyFund).toBe(fund);
    });
  });
});
