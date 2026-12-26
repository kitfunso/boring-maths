/**
 * GraduationPartyPlannerCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculateGraduationParty } from '../../src/components/calculators/GraduationPartyPlanner/calculations';
import { getDefaultInputs } from '../../src/components/calculators/GraduationPartyPlanner/types';

describe('GraduationPartyPlannerCalculator', () => {
  describe('calculateGraduationParty', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateGraduationParty(inputs);

      expect(result.currency).toBe('USD');
      expect(result.totalFoodServings).toBe(250);
      // 50 x 1.5 x 4 = 300 needed: 25 coffee, then 275 / 3 = 92 of each cold drink, punch in 6 gallons
      expect(result.totalDrinkServings).toBe(92 + 92 + 96 + 25);
      expect(result.estimatedFoodCost).toBe(700);
      expect(result.estimatedDrinkCost).toBe(200);
      expect(result.estimatedSuppliesCost).toBe(100);
      expect(result.totalEstimatedCost).toBe(1000);
      expect(result.costPerGuest).toBe(20);
    });

    it('gives the raw weight to buy for the cooked main protein', () => {
      const { foodItems } = calculateGraduationParty({ ...getDefaultInputs(), guestCount: 60 });

      // 60 x 5.6 oz x 1.15 / 16 = 24.15 lbs cooked, / 0.75 = 32.2 lbs raw
      expect(foodItems[0].quantity).toBe(25);
      expect(foodItems[0].notes).toContain('cooked weight. To cook it yourself, buy 33 lbs raw');
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.guestCount = 0;

      const result = calculateGraduationParty(inputs);

      expect(result).toBeDefined();
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.guestCount = 5000;

      const result = calculateGraduationParty(inputs);

      expect(result).toBeDefined();
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateGraduationParty(inputs);
      const result2 = calculateGraduationParty(inputs);

      expect(result1).toEqual(result2);
    });

    it('counts 55 servings of cake and of dessert for 50 guests, not 56', () => {
      const { foodItems } = calculateGraduationParty({
        ...getDefaultInputs(),
        menuStyle: 'catered',
      });
      const servings = foodItems.filter((f) => /cake|dessert/i.test(f.item)).map((f) => f.quantity);
      expect(servings).toEqual([55, 55]);
    });

    it('covers the drinks that the guests need when only coffee is on', () => {
      const r = calculateGraduationParty({
        ...getDefaultInputs(),
        includeSoftDrinks: false,
        includeWater: false,
        includePunch: false,
      });
      expect(r.totalDrinkServings).toBe(300);
      expect(r.drinkItems.find((d) => d.item === 'Water')?.quantity).toBe(18); // 275 / 16
    });

    it.each([
      [2, 100],
      [4, 200],
      [6, 300],
    ])('charges %i hours of drinks at $%i', (partyDuration, cost) => {
      const r = calculateGraduationParty({ ...getDefaultInputs(), partyDuration });
      expect(r.estimatedDrinkCost).toBe(cost);
      expect(r.estimatedFoodCost).toBe(700);
    });

    it('does not charge for menu items that are off', () => {
      const cakeOnly = calculateGraduationParty({
        ...getDefaultInputs(),
        includeMainDish: false,
        includeSides: false,
        includeAppetizers: false,
        includeDessert: false,
      });
      expect(cakeOnly.estimatedFoodCost).toBe(53);
    });

    it.each([0, -10])('gives zeros for %i guests', (guestCount) => {
      const r = calculateGraduationParty({ ...getDefaultInputs(), guestCount });
      expect(r.costPerGuest).toBe(0);
      expect(r.totalEstimatedCost).toBe(0);
    });
  });
});
