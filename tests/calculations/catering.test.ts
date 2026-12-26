/**
 * CateringCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculateCatering } from '../../src/components/calculators/CateringCalculator/calculations';
import { getDefaultInputs } from '../../src/components/calculators/CateringCalculator/types';

describe('CateringCalculator', () => {
  describe('calculateCatering', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateCatering(inputs);

      expect(result.currency).toBe('USD');
      expect(result.proteinPounds).toBe(19);
      expect(result.starchPounds).toBe(11);
      expect(result.vegetablePounds).toBe(12);
      expect(result.saladPounds).toBe(8);
      expect(result.breadUnits).toBe(87);
      expect(result.dessertServings).toBe(58);
      expect(result.appetizerServings).toBe(345);
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.guestCount = 0;

      const result = calculateCatering(inputs);

      expect(result).toBeDefined();
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.guestCount = 5000;

      const result = calculateCatering(inputs);

      expect(result).toBeDefined();
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateCatering(inputs);
      const result2 = calculateCatering(inputs);

      expect(result1).toEqual(result2);
    });

    it.each([
      [50, 10, 5, 4],
      [100, 0, 30, 13],
    ])(
      'gives vegan guests a protein: %i guests, %i in 100 vegetarian, %i in 100 vegan',
      (guestCount, vegetarianPercent, veganPercent, pounds) => {
        const { foodItems } = calculateCatering({
          ...getDefaultInputs(),
          guestCount,
          vegetarianPercent,
          veganPercent,
        });

        expect(foodItems.find((f) => f.item.startsWith('Meat-Free'))?.quantity).toBe(pounds);
      }
    );

    it('orders each listed food once, with the meat as raw weight', () => {
      const { foodItems, orderGuide, tips } = calculateCatering(getDefaultInputs());

      expect(orderGuide.map((o) => o.item)).toEqual(foodItems.map((f) => f.item));
      expect(orderGuide.some((o) => o.item === 'Mixed Green Salad')).toBe(true);
      expect(orderGuide[0].quantity).toBe('25 lbs raw');
      // One buffer only: no second "order extra" on top of the service style factor
      expect([...tips, ...orderGuide.map((o) => o.note)].join(' ')).not.toMatch(/Order 10/);
    });

    it('lists only pieces for an appetizers-only event', () => {
      const result = calculateCatering({ ...getDefaultInputs(), mealType: 'appetizers_only' });

      expect(result.appetizerServings).toBe(1035);
      expect(result.proteinPounds + result.starchPounds + result.saladPounds).toBe(0);
      expect(result.orderGuide.map((o) => o.item)).toEqual([
        'Assorted Appetizers',
        'Assorted Desserts',
      ]);
    });

    it('stops at 20 appetizers a person for a long event', () => {
      const result = calculateCatering({
        ...getDefaultInputs(),
        mealType: 'appetizers_only',
        eventDuration: 8,
      });

      expect(result.appetizerServings).toBe(1150);
    });

    it('lists the salad of a light meal', () => {
      const { foodItems, saladPounds } = calculateCatering({
        ...getDefaultInputs(),
        mealType: 'light_meal',
      });

      expect(foodItems.find((f) => f.category === 'Salad')?.quantity).toBe(saladPounds);
    });
  });
});
