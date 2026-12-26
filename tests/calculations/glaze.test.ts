import { describe, it, expect } from 'vitest';
import { calculateGlaze } from '../../src/components/calculators/GlazeCalculator/calculations';
import type {
  GlazeInputs,
  GlazeIngredient,
} from '../../src/components/calculators/GlazeCalculator/types';

describe('GlazeCalculator', () => {
  describe('calculateGlaze', () => {
    it('should calculate with valid inputs', () => {
      const ingredients: GlazeIngredient[] = [
        { id: '1', name: 'Silica', percentage: 40 },
        { id: '2', name: 'Kaolin', percentage: 30 },
        { id: '3', name: 'Feldspar', percentage: 30 },
      ];

      const inputs: GlazeInputs = {
        ingredients,
        targetWeight: 100,
        weightUnit: 'grams',
        waterRatio: 0.5,
      };

      const result = calculateGlaze(inputs);

      expect(result).toBeDefined();
      expect(result.ingredientWeights).toHaveLength(3);
      expect(result.totalDryWeight).toBeGreaterThan(0);
    });

    const glaze: GlazeInputs = {
      ingredients: [
        { id: '1', name: 'Custer Feldspar', percentage: 60 },
        { id: '2', name: 'Whiting', percentage: 40 },
      ],
      targetWeight: 1000,
      weightUnit: 'grams',
      waterRatio: 1,
    };

    it('keeps the target dry weight when a colorant goes on top of 100%', () => {
      const iron = { id: '3', name: 'Iron Oxide (Red)', percentage: 10 };
      const result = calculateGlaze({ ...glaze, ingredients: [...glaze.ingredients, iron] });

      expect(result.percentageTotal).toBe(110);
      expect(result.ingredientWeights.map((i) => i.weight)).toEqual([545.45, 363.64, 90.91]);
    });

    it.each([
      { targetWeight: -1000 },
      { targetWeight: 0 },
      { ingredients: [{ id: '1', name: 'Whiting', percentage: 0 }] },
      { ingredients: [...glaze.ingredients, { id: '3', name: 'Talc', percentage: -20 }] },
    ])('gives no negative weight for %o', (edge) => {
      const { ingredientWeights, totalBatchWeight } = calculateGlaze({ ...glaze, ...edge });

      expect(
        Math.min(totalBatchWeight, ...ingredientWeights.map((i) => i.weight))
      ).toBeGreaterThanOrEqual(0);
    });

    it.each([
      ['pounds', 5, 0.5, 0.025],
      ['pounds', 2, 0.2, 0.004],
      ['ounces', 16, 0.5, 0.08],
      ['grams', 1000, 0.5, 5],
    ] as const)('weighs a small colorant in %s: %d x %d%%', (weightUnit, dry, percent, weight) => {
      const result = calculateGlaze({
        ...glaze,
        weightUnit,
        targetWeight: dry,
        ingredients: [
          { id: '1', name: 'Whiting', percentage: 100 - percent },
          { id: '2', name: 'Cobalt Carbonate', percentage: percent },
        ],
      });

      expect(result.ingredientWeights[1].weight).toBe(weight);
    });

    it('should produce consistent results', () => {
      const ingredients: GlazeIngredient[] = [
        { id: '1', name: 'Silica', percentage: 50 },
        { id: '2', name: 'Kaolin', percentage: 50 },
      ];

      const inputs: GlazeInputs = {
        ingredients,
        targetWeight: 100,
        weightUnit: 'grams',
        waterRatio: 0.5,
      };

      const result1 = calculateGlaze(inputs);
      const result2 = calculateGlaze(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
