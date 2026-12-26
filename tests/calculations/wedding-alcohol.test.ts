/**
 * WeddingAlcohol Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculateWeddingAlcohol } from '../../src/components/calculators/WeddingAlcohol/calculations';
import {
  DEFAULT_INPUTS,
  type WeddingAlcoholInputs,
} from '../../src/components/calculators/WeddingAlcohol/types';

describe('WeddingAlcoholCalculator', () => {
  describe('calculateWeddingAlcohol', () => {
    it('should calculate alcohol for a 100-guest wedding', () => {
      const inputs: WeddingAlcoholInputs = {
        guestCount: 100,
        eventHours: 5,
        drinkersPercent: 80,
        drinkingLevel: 'moderate',
        winePercent: 40,
        beerPercent: 40,
        liquorPercent: 20,
      };

      const result = calculateWeddingAlcohol(inputs);

      expect(result.totalDrinks).toBeGreaterThan(0);
      expect(result.wineBottles).toBeGreaterThan(0);
      expect(result.beerBottles).toBeGreaterThan(0);
      expect(result.liquorBottles).toBeGreaterThan(0);
    });

    it('should scale with guest count', () => {
      const small: WeddingAlcoholInputs = {
        guestCount: 50,
        eventHours: 5,
        drinkersPercent: 80,
        drinkingLevel: 'moderate',
        winePercent: 40,
        beerPercent: 40,
        liquorPercent: 20,
      };

      const large: WeddingAlcoholInputs = { ...small, guestCount: 200 };

      const smallResult = calculateWeddingAlcohol(small);
      const largeResult = calculateWeddingAlcohol(large);

      expect(largeResult.totalDrinks).toBeGreaterThan(smallResult.totalDrinks);
    });

    it('should increase with heavier drinking level', () => {
      const light: WeddingAlcoholInputs = {
        guestCount: 100,
        eventHours: 5,
        drinkersPercent: 80,
        drinkingLevel: 'light',
        winePercent: 40,
        beerPercent: 40,
        liquorPercent: 20,
      };

      const heavy: WeddingAlcoholInputs = { ...light, drinkingLevel: 'heavy' };

      const lightResult = calculateWeddingAlcohol(light);
      const heavyResult = calculateWeddingAlcohol(heavy);

      expect(heavyResult.totalDrinks).toBeGreaterThan(lightResult.totalDrinks);
    });

    it('should produce consistent results', () => {
      const inputs: WeddingAlcoholInputs = {
        guestCount: 100,
        eventHours: 5,
        drinkersPercent: 80,
        drinkingLevel: 'moderate',
        winePercent: 40,
        beerPercent: 40,
        liquorPercent: 20,
      };

      const result1 = calculateWeddingAlcohol(inputs);
      const result2 = calculateWeddingAlcohol(inputs);

      expect(result1).toEqual(result2);
    });

    // One slider moved: the shares no longer add up to 100, the bottles must still cover all drinks
    it.each([
      ['no liquor', 40, 40, 0, 40, 200, 0],
      ['no beer', 40, 0, 20, 54, 0, 9],
      ['more wine', 80, 40, 20, 46, 114, 4],
      ['two sliders over 100', 80, 45.5, 0, 51, 145, 0],
    ])('keeps 400 drinks with %s', (_name, wine, beer, liquor, wineB, beerB, liquorB) => {
      const inputs = {
        ...DEFAULT_INPUTS,
        winePercent: wine,
        beerPercent: beer,
        liquorPercent: liquor,
      };
      const before = { ...inputs };
      const r = calculateWeddingAlcohol(inputs);
      expect([r.wineBottles, r.beerBottles, r.liquorBottles]).toEqual([wineB, beerB, liquorB]);
      expect(inputs).toEqual(before);
    });

    it.each([
      ['no guests', { guestCount: 0 }],
      ['negative guests', { guestCount: -5 }],
      ['no hours', { eventHours: 0 }],
      ['all sliders at zero', { winePercent: 0, beerPercent: 0, liquorPercent: 0 }],
    ])('asks for no bottles with %s', (_name, change) => {
      const r = calculateWeddingAlcohol({ ...DEFAULT_INPUTS, ...change });
      expect(r.wineBottles + r.beerBottles + r.liquorBottles).toBe(0);
    });
  });
});
