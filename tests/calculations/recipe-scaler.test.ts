/**
 * Recipe Scaler Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import {
  calculateRecipeScaler,
  smartRound,
  formatAmount,
} from '../../src/components/calculators/RecipeScalerCalculator/calculations';
import type { RecipeScalerInputs } from '../../src/components/calculators/RecipeScalerCalculator/types';
import { getDefaultInputs } from '../../src/components/calculators/RecipeScalerCalculator/types';

describe('RecipeScalerCalculator', () => {
  describe('calculateRecipeScaler', () => {
    it('doubles all ingredients with 2x scale', () => {
      const inputs: RecipeScalerInputs = {
        originalServings: 24,
        desiredServings: 48,
        isBakingMode: false,
        ingredients: [
          { name: 'Flour', amount: 2, unit: 'cups' },
          { name: 'Sugar', amount: 1, unit: 'cups' },
          { name: 'Eggs', amount: 3, unit: 'whole' },
        ],
      };

      const result = calculateRecipeScaler(inputs);

      expect(result.scaleFactor).toBe(2);
      expect(result.scaledIngredients[0].scaledAmount).toBe(4);
      expect(result.scaledIngredients[1].scaledAmount).toBe(2);
      expect(result.scaledIngredients[2].scaledAmount).toBe(6);
    });

    it('halves all ingredients with 0.5x scale', () => {
      const inputs: RecipeScalerInputs = {
        originalServings: 12,
        desiredServings: 6,
        isBakingMode: false,
        ingredients: [
          { name: 'Flour', amount: 4, unit: 'cups' },
          { name: 'Butter', amount: 1, unit: 'cups' },
        ],
      };

      const result = calculateRecipeScaler(inputs);

      expect(result.scaleFactor).toBe(0.5);
      expect(result.scaledIngredients[0].scaledAmount).toBe(2);
      expect(result.scaledIngredients[1].scaledAmount).toBe(0.5);
    });

    it('returns scale factor of 1 when servings are equal', () => {
      const inputs: RecipeScalerInputs = {
        originalServings: 8,
        desiredServings: 8,
        isBakingMode: false,
        ingredients: [{ name: 'Salt', amount: 1, unit: 'tsp' }],
      };

      const result = calculateRecipeScaler(inputs);

      expect(result.scaleFactor).toBe(1);
      expect(result.scaledIngredients[0].scaledAmount).toBe(1);
    });

    it('handles zero original servings gracefully', () => {
      const inputs: RecipeScalerInputs = {
        originalServings: 0,
        desiredServings: 12,
        isBakingMode: false,
        ingredients: [{ name: 'Flour', amount: 2, unit: 'cups' }],
      };

      const result = calculateRecipeScaler(inputs);

      // Should default to scaleFactor 1 instead of Infinity
      expect(result.scaleFactor).toBe(1);
      expect(result.scaledIngredients[0].scaledAmount).toBe(2);
    });

    it('provides pan size adjustment for large scale', () => {
      const inputs: RecipeScalerInputs = {
        originalServings: 12,
        desiredServings: 36,
        isBakingMode: false,
        ingredients: [{ name: 'Flour', amount: 2, unit: 'cups' }],
      };

      const result = calculateRecipeScaler(inputs);

      expect(result.panSizeAdjustment).toContain('pans');
    });

    it('provides cooking time adjustment for scaling down', () => {
      const inputs: RecipeScalerInputs = {
        originalServings: 24,
        desiredServings: 6,
        isBakingMode: false,
        ingredients: [{ name: 'Flour', amount: 2, unit: 'cups' }],
      };

      const result = calculateRecipeScaler(inputs);

      expect(result.cookingTimeAdjustment).toContain('Reduce');
    });

    it('works with default inputs', () => {
      const inputs = getDefaultInputs();
      const result = calculateRecipeScaler(inputs);

      expect(result.scaleFactor).toBe(2);
      expect(result.scaledIngredients.length).toBe(9);
    });
  });

  describe('smartRound', () => {
    it('rounds whole units to nearest integer', () => {
      expect(smartRound(2.33, 'whole', true)).toBe(2);
      expect(smartRound(2.67, 'whole', true)).toBe(3);
      expect(smartRound(1.5, 'pieces', true)).toBe(2);
      // Never 0: a third of an egg is still an egg to measure
      expect(smartRound(0.4, 'whole', true)).toBe(0.4);
    });

    it('rounds cups to the nearest eighth or third in baking mode', () => {
      expect(smartRound(1.33, 'cups', true)).toBeCloseTo(4 / 3);
      expect(smartRound(1.67, 'cups', true)).toBeCloseTo(5 / 3);
      expect(smartRound(0.6, 'cups', true)).toBe(0.625);
      expect(smartRound(0.9, 'cups', true)).toBe(0.875);
      expect(smartRound(0.98, 'cups', true)).toBe(1);
    });

    it('rounds tbsp to the nearest quarter or third in baking mode', () => {
      expect(smartRound(1.1, 'tbsp', true)).toBe(1);
      expect(smartRound(1.45, 'tbsp', true)).toBe(1.5);
    });

    it('keeps 2 decimal precision in cooking mode for cups', () => {
      expect(smartRound(1.333, 'cups', false)).toBe(1.33);
      expect(smartRound(1.666, 'cups', false)).toBe(1.67);
    });

    it('keeps 2 decimal precision for weight units', () => {
      expect(smartRound(100.456, 'g', true)).toBe(100.46);
      expect(smartRound(2.333, 'lbs', true)).toBe(2.33);
    });
  });

  describe('formatAmount', () => {
    it('formats whole units as integers', () => {
      expect(formatAmount(2.33, 'whole', true)).toBe('2');
      expect(formatAmount(3.0, 'whole', true)).toBe('3');
      expect(formatAmount(0, 'whole', true)).toBe('0');
    });

    it('formats cups with fraction characters in baking mode', () => {
      const half = formatAmount(0.5, 'cups', true);
      // Should contain the unicode half fraction
      expect(half).toContain('\u00BD');

      const quarter = formatAmount(0.25, 'cups', true);
      expect(quarter).toContain('\u00BC');

      const threeQuarter = formatAmount(0.75, 'cups', true);
      expect(threeQuarter).toContain('\u00BE');
    });

    it('formats mixed numbers in baking mode', () => {
      const result = formatAmount(1.5, 'cups', true);
      expect(result).toContain('1');
      expect(result).toContain('\u00BD');
    });

    it('formats cooking mode amounts as decimals', () => {
      expect(formatAmount(1.33, 'cups', false)).toBe('1.33');
      expect(formatAmount(2.5, 'cups', false)).toBe('2.5');
    });

    it('formats zero correctly', () => {
      expect(formatAmount(0, 'cups', true)).toBe('0');
      expect(formatAmount(0, 'g', false)).toBe('0');
    });

    it('strips trailing zeros from decimals', () => {
      expect(formatAmount(2.0, 'g', false)).toBe('2');
      expect(formatAmount(1.5, 'g', false)).toBe('1.5');
    });
  });

  describe('small amounts and counts', () => {
    const scaleOne = (amount: number, unit: string, factor: number, isBakingMode = true) => {
      const [scaled] = calculateRecipeScaler({
        originalServings: 12,
        desiredServings: 12 * factor,
        isBakingMode,
        ingredients: [{ name: 'X', amount, unit }],
      }).scaledIngredients;
      return `${scaled.displayAmount} ${scaled.scaledUnit}`;
    };

    it.each([
      [0.75, 'cups', 1 / 2, '\u215C cups'],
      [2.25, 'cups', 1 / 2, '1 \u215B cups'],
      [0.33, 'cups', 1, '\u2153 cups'],
      [0.33, 'cups', 2, '\u2154 cups'],
      [1, 'cups', 1 / 3, '\u2153 cups'],
      [0.25, 'cups', 1 / 3, '1 \u2153 tbsp'],
      [0.25, 'tsp', 1 / 2, '\u215B tsp'],
      [0.25, 'tsp', 1 / 3, '\u215B tsp'],
      [0.75, 'tsp', 1 / 2, '\u215C tsp'],
      [1, 'tbsp', 1 / 2, '1 \u00BD tsp'],
    ])('scales %f %s by %f in baking mode', (amount, unit, factor, expected) => {
      expect(scaleOne(amount, unit, factor)).toBe(expected);
    });

    it.each([
      [1 / 24, 'a pinch ', '0.042 tsp'],
      [1 / 6, '\u215B tsp', '0.17 tsp'],
      [1 / 2, '\u00BD tsp', undefined],
    ])('says how much 1 tsp scaled by %f really is', (factor, shown, exact) => {
      const [salt] = calculateRecipeScaler({
        originalServings: 1,
        desiredServings: factor,
        isBakingMode: true,
        ingredients: [{ name: 'Salt', amount: 1, unit: 'tsp' }],
      }).scaledIngredients;
      expect(`${salt.displayAmount} ${salt.scaledUnit}`).toBe(shown);
      expect(salt.exactAmount).toBe(exact);
    });

    it('stays within 17% of the exact amount from a quarter cup up', () => {
      for (let cups = 0.25; cups <= 5; cups += 0.01) {
        expect(Math.abs(smartRound(cups, 'cups', true) / cups - 1)).toBeLessThan(0.17);
      }
    });

    it('keeps half a can in cooking mode, and shows the exact count in baking mode', () => {
      expect(scaleOne(1, 'cans', 1 / 2, false)).toBe('0.5 cans');
      const { scaledIngredients } = calculateRecipeScaler({
        ...getDefaultInputs(),
        desiredServings: 6,
      });
      const eggs = scaledIngredients.find((i) => i.name === 'Eggs');
      expect(eggs?.displayAmount).toBe('1');
      expect(eggs?.exactAmount).toBe('0.5');
    });

    it('gives pan advice by area and does not lengthen the bake of a second tray', () => {
      const quarter = calculateRecipeScaler({ ...getDefaultInputs(), desiredServings: 6 });
      expect(quarter.panSizeAdjustment).toContain('25% of the area');
      const double = calculateRecipeScaler(getDefaultInputs());
      expect(double.cookingTimeAdjustment).toContain('The same if you use more pans');
    });

    it('gives no negative or endless amounts', () => {
      const r = calculateRecipeScaler({ ...getDefaultInputs(), desiredServings: -4 });
      expect(r.scaleFactor).toBe(0);
      expect(scaleOne(-2, 'cups', 1)).toBe('0 cups');
    });
  });

  describe('edge cases', () => {
    it('handles empty ingredients array', () => {
      const inputs: RecipeScalerInputs = {
        originalServings: 12,
        desiredServings: 24,
        isBakingMode: true,
        ingredients: [],
      };

      const result = calculateRecipeScaler(inputs);

      expect(result.scaledIngredients).toHaveLength(0);
      expect(result.scaleFactor).toBe(2);
    });

    it('handles very large scale factor', () => {
      const inputs: RecipeScalerInputs = {
        originalServings: 1,
        desiredServings: 100,
        isBakingMode: false,
        ingredients: [{ name: 'Flour', amount: 0.5, unit: 'cups' }],
      };

      const result = calculateRecipeScaler(inputs);

      expect(result.scaleFactor).toBe(100);
      expect(result.scaledIngredients[0].scaledAmount).toBe(50);
    });

    it('handles ingredient with zero amount', () => {
      const inputs: RecipeScalerInputs = {
        originalServings: 12,
        desiredServings: 24,
        isBakingMode: true,
        ingredients: [{ name: 'Optional garnish', amount: 0, unit: 'cups' }],
      };

      const result = calculateRecipeScaler(inputs);

      expect(result.scaledIngredients[0].scaledAmount).toBe(0);
    });

    it('rounds eggs to whole numbers even at fractional scale', () => {
      const inputs: RecipeScalerInputs = {
        originalServings: 4,
        desiredServings: 6,
        isBakingMode: true,
        ingredients: [{ name: 'Eggs', amount: 2, unit: 'whole' }],
      };

      const result = calculateRecipeScaler(inputs);

      // 2 * 1.5 = 3, should be exactly 3
      expect(result.scaledIngredients[0].scaledAmount).toBe(3);
      expect(Number.isInteger(result.scaledIngredients[0].scaledAmount)).toBe(true);
    });

    it('handles 1/3 scale for eggs (rounds down)', () => {
      const inputs: RecipeScalerInputs = {
        originalServings: 12,
        desiredServings: 4,
        isBakingMode: true,
        ingredients: [{ name: 'Eggs', amount: 3, unit: 'whole' }],
      };

      const result = calculateRecipeScaler(inputs);

      // 3 * (4/12) = 1, rounds to 1
      expect(result.scaledIngredients[0].scaledAmount).toBe(1);
    });
  });
});
