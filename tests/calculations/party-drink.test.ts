/**
 * PartyDrinkCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculatePartyDrinks } from '../../src/components/calculators/PartyDrinkCalculator/calculations';
import { getDefaultInputs } from '../../src/components/calculators/PartyDrinkCalculator/types';

describe('PartyDrinkCalculator', () => {
  describe('calculatePartyDrinks', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculatePartyDrinks(inputs);

      expect(result.currency).toBe('USD');
      expect(result.neededServings).toBe(104);
      expect(result.totalServings).toBe(154);
      expect(result.drinksPerPerson).toBeCloseTo(4.2, 1);
      expect(result.ice.bagsNeeded).toBe(4);
      expect(result.totalCost).toBe(69);
      expect(result.costPerPerson).toBeCloseTo(2.76, 2);
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.guestCount = 0;

      const result = calculatePartyDrinks(inputs);

      expect(result.totalServings).toBe(0);
      expect(result.totalCost).toBe(0);
      expect(result.drinksPerPerson).toBe(0);
      expect(result.costPerPerson).toBe(0);
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.guestCount = 2500;

      const result = calculatePartyDrinks(inputs);

      expect(result).toBeDefined();
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculatePartyDrinks(inputs);
      const result2 = calculatePartyDrinks(inputs);

      expect(result1).toEqual(result2);
    });

    it.each([
      ['mild', 30, 3],
      ['warm', 39, 4],
      ['hot', 54, 6],
    ] as const)('buys 1 to 2.2 lb of ice per guest in %s weather', (weather, pounds, bags) => {
      const { ice } = calculatePartyDrinks({ ...getDefaultInputs(), weather });

      expect(ice.poundsNeeded).toBe(pounds);
      expect(ice.bagsNeeded).toBe(bags);
    });

    it('matches the worked example on the page', () => {
      const result = calculatePartyDrinks({
        ...getDefaultInputs(),
        guestCount: 40,
        childrenCount: 10,
      });

      expect(result.neededServings).toBe(171);
      expect(result.totalServings).toBe(220);
      expect(result.ice.bagsNeeded).toBe(7);
      expect(result.totalCost).toBe(97.5);
      expect(result.costPerPerson).toBe(2.44);
    });

    it.each(['cold', 'mild', 'warm', 'hot'] as const)(
      'lists every ticked drink type in %s weather',
      (weather) => {
        for (const eventType of [
          'kids_party',
          'family_gathering',
          'adult_casual',
          'formal',
        ] as const) {
          const { drinks } = calculatePartyDrinks({
            ...getDefaultInputs(),
            weather,
            eventType,
            includeHotBeverages: true,
          });

          expect([...new Set(drinks.map((d) => d.category))].sort()).toEqual([
            'hot',
            'juice',
            'punch',
            'soft_drinks',
            'water',
          ]);
        }
      }
    );

    it('buys no ice for coffee and tea alone', () => {
      const { ice } = calculatePartyDrinks({
        ...getDefaultInputs(),
        weather: 'cold',
        includeSoftDrinks: false,
        includeJuice: false,
        includeWater: false,
        includePunch: false,
        includeHotBeverages: true,
      });

      expect(ice.poundsNeeded).toBe(0);
    });

    it('counts no more children than guests', () => {
      const result = calculatePartyDrinks({ ...getDefaultInputs(), guestCount: 5 });

      expect(result.neededServings).toBe(17);
      expect(result.summary.adultGuests).toBe(0);
    });

    it('treats a negative guest count as no guests', () => {
      expect(calculatePartyDrinks({ ...getDefaultInputs(), guestCount: -5 }).totalCost).toBe(0);
    });
  });
});
