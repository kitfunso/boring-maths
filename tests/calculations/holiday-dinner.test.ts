/**
 * HolidayDinnerCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculateHolidayDinner } from '../../src/components/calculators/HolidayDinnerCalculator/calculations';
import { getDefaultInputs } from '../../src/components/calculators/HolidayDinnerCalculator/types';

describe('HolidayDinnerCalculator', () => {
  describe('calculateHolidayDinner', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateHolidayDinner(inputs);

      expect(result.totalSideServings).toBe(80);
      expect(result.vegetarianMains).toBe(0);
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.guestCount = 0;

      const result = calculateHolidayDinner(inputs);

      expect(result).toBeDefined();
      expect(typeof result.totalSideServings).toBe('number');
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.guestCount = 1000;

      const result = calculateHolidayDinner(inputs);

      expect(result).toBeDefined();
      expect(typeof result.totalSideServings).toBe('number');
      expect(isFinite(result.totalSideServings)).toBe(true);
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateHolidayDinner(inputs);
      const result2 = calculateHolidayDinner(inputs);

      expect(result1).toEqual(result2);
    });

    it.each([
      ['a family of 10', {}, 1, 16],
      ['30 guests', { guestCount: 30, adultCount: 28, childCount: 2 }, 2, 24],
      ['a fryer that takes 12 lbs', { cookingMethod: 'deep_fried' }, 2, 8],
      ['a smoker that takes 12 lbs', { cookingMethod: 'smoked' }, 2, 8],
      [
        'vegetarians only',
        { guestCount: 4, adultCount: 4, childCount: 0, vegetarianCount: 4 },
        0,
        0,
      ],
      [
        'more vegetarians than guests',
        { guestCount: 4, adultCount: 4, childCount: 0, vegetarianCount: 8 },
        0,
        0,
      ],
    ] as const)('buys enough birds for %s', (_name, change, birdCount, weightPounds) => {
      const { turkey } = calculateHolidayDinner({ ...getDefaultInputs(), ...change });

      expect(turkey).toMatchObject({ birdCount, weightPounds });
      expect(turkey.servings).toBeGreaterThanOrEqual(0);
    });

    // USDA timetable, unstuffed at 325°F: the longer time for each weight band
    it.each([
      [4, 180, '3h 30m'],
      [8, 225, '4h 15m'],
      [10, 255, '4h 45m'],
      [19, 300, '5h 30m'],
    ])('roasts for %i adults by the USDA timetable', (adultCount, minutes, start) => {
      const { turkey, timeline } = calculateHolidayDinner({
        ...getDefaultInputs(),
        guestCount: adultCount,
        adultCount,
        childCount: 0,
        leftoverPreference: adultCount === 19 ? 'none' : 'some',
      });

      expect(turkey.cookTimeMinutes).toBe(minutes);
      expect(timeline.find((t) => t.task.startsWith('Put turkey'))?.time).toBe(
        `${start} before dinner`
      );
    });

    it('takes a fried turkey out of the oil after its cook time', () => {
      const { turkey, timeline } = calculateHolidayDinner({
        ...getDefaultInputs(),
        guestCount: 8,
        childCount: 0,
        leftoverPreference: 'none',
        cookingMethod: 'deep_fried',
      });

      expect(turkey.cookTimeMinutes).toBe(35);
      expect(timeline.find((t) => t.task.startsWith('Put turkey'))?.time).toBe(
        '1h 5m before dinner'
      );
    });

    it('does not leave fried birds out while the others take their turn', () => {
      const { turkey, timeline } = calculateHolidayDinner({
        ...getDefaultInputs(),
        guestCount: 30,
        adultCount: 28,
        cookingMethod: 'deep_fried',
      });
      const notes = timeline.map((t) => t.notes).join(' ');

      expect(turkey.birdCount).toBe(4);
      expect(notes).toContain('1 hour before its turn');
      expect(notes).toContain('above 140°F');
    });

    it('gives every vegetarian a main and lists the same rolls twice', () => {
      const result = calculateHolidayDinner({ ...getDefaultInputs(), vegetarianCount: 4 });

      expect(result.vegetarianMains).toBe(4);
      expect(result.sides.find((s) => s.item === 'Dinner Rolls')?.quantity).toBe(25);
      expect(result.shoppingList.find((l) => l.category === 'Bakery')?.items).toContain(
        '25 dinner rolls'
      );
    });
  });
});
