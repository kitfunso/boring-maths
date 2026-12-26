/**
 * VacationBudgetCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculateVacationBudget } from '../../src/components/calculators/VacationBudget/calculations';
import { getDefaultInputs } from '../../src/components/calculators/VacationBudget/types';

describe('VacationBudgetCalculator', () => {
  describe('calculateVacationBudget', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateVacationBudget(inputs);

      expect(result.currency).toBe('USD');
      expect(result.totalBudget).toBe(4617);
      expect(result.perPerson).toBe(2309);
      expect(result.perDay).toBe(577);
      expect(result.perPersonPerDay).toBe(289);
      expect(result.transportationTotal).toBe(1000);
      expect(result.accommodationTotal).toBe(1050);
      expect(result.foodTotal).toBe(960);
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.travelers = 0;

      const result = calculateVacationBudget(inputs);

      expect(result).toBeDefined();
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.travelers = 200;

      const result = calculateVacationBudget(inputs);

      expect(result).toBeDefined();
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateVacationBudget(inputs);
      const result2 = calculateVacationBudget(inputs);

      expect(result1).toEqual(result2);
    });

    it.each(['budget', 'moderate', 'luxury'] as const)(
      'counts the prices the user typed as they are for %s style',
      (travelStyle) => {
        const result = calculateVacationBudget({
          ...getDefaultInputs(),
          travelStyle,
          accommodationPerNight: 400,
          mealsPerDay: 100,
          activitiesPerDay: 80,
          carRentalPerDay: 80,
        });

        expect(result.accommodationTotal).toBe(2800); // 400 x 7 nights
        expect(result.foodTotal).toBe(1600); // 100 x 2 people x 8 days
        expect(result.activitiesTotal).toBe(1280);
        expect(result.transportationTotal).toBe(1240); // 600 flights + 640 car
      }
    );

    it('prices US travel insurance as a share of the trip, not as a flat fee', () => {
      // Iowa Insurance Division, read 2026-12-24: "a policy costs between 4-8% of the trip's price"
      const insurance = (accommodationPerNight: number) =>
        calculateVacationBudget({ ...getDefaultInputs(), accommodationPerNight }).categories.find(
          (c) => c.category === 'Travel Insurance'
        )!.amount;

      expect(insurance(150)).toBe(238); // 6% of 3,960
      expect(insurance(1150)).toBe(658); // 6% of 10,960
    });

    it('does not claim that the rental price holds fuel', () => {
      const car = calculateVacationBudget(getDefaultInputs()).categories.find(
        (c) => c.category === 'Car Rental'
      );
      expect(car?.notes).toBe('8 days, fuel not included');
    });
  });
});
