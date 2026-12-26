/**
 * BbqCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculateBBQ } from '../../src/components/calculators/BBQCalculator/calculations';
import { getDefaultInputs } from '../../src/components/calculators/BBQCalculator/types';

describe('BbqCalculator', () => {
  describe('calculateBBQ', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateBBQ(inputs);

      expect(result.totalMeatPounds).toBe(8);
      expect(calculateBBQ({ ...inputs, includeVegetarian: false }).totalMeatPounds).toBe(9.7);
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.guestCount = 0;

      const result = calculateBBQ(inputs);

      expect(result.totalMeatPounds).toBe(0);
      expect(result.guests).toEqual({ adults: 0, children: 0 });
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.guestCount = 2000;

      const result = calculateBBQ(inputs);

      expect(result).toBeDefined();
      expect(typeof result.totalMeatPounds).toBe('number');
      expect(isFinite(result.totalMeatPounds)).toBe(true);
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateBBQ(inputs);
      const result2 = calculateBBQ(inputs);

      expect(result1).toEqual(result2);
    });

    it.each([
      [10, ['2 lbs', '3 lbs', '3 lbs']],
      [11, ['2.5 lbs', '4 lbs', '4 lbs']],
    ])('weighs the sides once for %i adults', (guestCount, amounts) => {
      const { sideQuantities } = calculateBBQ({
        ...getDefaultInputs(),
        guestCount,
        childrenCount: 0,
      });

      expect(sideQuantities.map((s) => s.amount)).toEqual(amounts);
    });

    it.each([
      ['chicken', []],
      ['mixed', ['Hamburger Buns: 2 packs (8ct)', 'Hot Dog Buns: 2 packs (8ct)']],
      ['beef', ['Hamburger Buns: 3 packs (8ct)', 'Hot Dog Buns: 2 packs (8ct)']],
    ] as const)('lists buns for the meat in the %s menu', (meatPreference, buns) => {
      const { supplies } = calculateBBQ({
        ...getDefaultInputs(),
        meatPreference,
        includeVegetarian: false,
      });

      expect(
        supplies.filter((s) => s.item.includes('Buns')).map((s) => `${s.item}: ${s.quantity}`)
      ).toEqual(buns);
    });

    it.each(['mixed', 'pork'] as const)(
      'warns that ribs and pulled pork take longer in the %s menu',
      (meatPreference) => {
        const { grillTime } = calculateBBQ({
          ...getDefaultInputs(),
          meatPreference,
        }).grillingInfo;

        expect(grillTime).toContain('pulled pork 8-10 hours');
      }
    );

    it('counts no more children than guests', () => {
      const result = calculateBBQ({
        ...getDefaultInputs(),
        guestCount: 10,
        childrenCount: 12,
        includeVegetarian: false,
      });

      expect(result.guests).toEqual({ adults: 0, children: 10 });
      expect(result.totalMeatPounds).toBe(2.8);
    });
  });

  it('counts a quarter-pound burger as one serving, not half of one', () => {
    const { meatBreakdown } = calculateBBQ({ ...getDefaultInputs(), meatPreference: 'beef' });
    const [burgers, steaks, hotDogs] = meatBreakdown;

    expect(burgers.servings).toBe(Math.round(burgers.pounds * 4));
    expect(steaks.servings).toBe(Math.round(steaks.pounds * 2));
    expect(hotDogs.servings).toBe(Math.round(hotDogs.pounds * 8));
  });
});
