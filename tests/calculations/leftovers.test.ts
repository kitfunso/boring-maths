/**
 * LeftoversCalculator - Unit Tests
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  calculateLeftovers,
  describeStatus,
  formatDisplayDate,
  formatDaysRemaining,
} from '../../src/components/calculators/LeftoversCalculator/calculations';
import {
  getDefaultInputs,
  FOOD_SAFETY_DATA,
} from '../../src/components/calculators/LeftoversCalculator/types';
import type { LeftoversInputs } from '../../src/components/calculators/LeftoversCalculator/types';

describe('LeftoversCalculator', () => {
  describe('calculateLeftovers', () => {
    beforeEach(() => {
      // Fix "now" to 2025-01-10 for deterministic tests
      vi.useFakeTimers();
      vi.setSystemTime(new Date(2025, 0, 10)); // Jan 10, 2025
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('should calculate with default inputs', () => {
      const inputs: LeftoversInputs = {
        foodCategory: 'cooked-poultry',
        storageMethod: 'fridge',
        preparedDate: '2025-01-10',
      };

      const result = calculateLeftovers(inputs);

      expect(result.fridgeDays).toBe(4);
      expect(result.freezerMonths).toBe(4);
      expect(result.counterHours).toBe(2);
      expect(result.expiryDate).toBe('2025-01-14');
      expect(result.daysRemaining).toBe(4);
      expect(result.isSafe).toBe(true);
      expect(result.spoilageSigns.length).toBeGreaterThan(0);
      expect(result.freezingTips.length).toBeGreaterThan(0);
      expect(result.reheatingTemp).toContain('165');
    });

    it('gives food with a date in the future no more than its fridge days', () => {
      const result = calculateLeftovers({
        foodCategory: 'cooked-poultry',
        storageMethod: 'fridge',
        preparedDate: '2025-01-20',
      });

      expect(result.daysRemaining).toBe(4);
      expect(result.expiryDate).toBe('2025-01-14');
    });

    it.each([
      ['fridge', '2025-01-11', true],
      ['freezer', '2025-01-11', true],
      ['fridge', '2025-01-10', false],
      ['counter', '2025-01-11', false],
    ] as const)(
      'knows a date in the future: %s, %s',
      (storageMethod, preparedDate, isFutureDate) => {
        const inputs = { foodCategory: 'cooked-poultry', storageMethod, preparedDate } as const;

        expect(calculateLeftovers(inputs).isFutureDate).toBe(isFutureDate);
      }
    );

    // USDA FSIS "Kitchen Companion": "Hot food can be placed directly in the refrigerator" and
    // "Refrigerate (or freeze) leftovers within 2 hours in clean, shallow, covered containers"
    it('never tells the user to let food cool completely first', () => {
      const tips = Object.values(FOOD_SAFETY_DATA).flatMap((food) => food.freezingTips);

      expect(tips.filter((tip) => /cool completely/i.test(tip))).toEqual([]);
      for (const food of ['cooked-poultry', 'casserole'] as const) {
        expect(FOOD_SAFETY_DATA[food].freezingTips).toContain(
          'Divide into shallow containers and chill or freeze at once'
        );
      }
    });

    it('should mark expired food as unsafe (fridge)', () => {
      const inputs: LeftoversInputs = {
        foodCategory: 'cooked-poultry',
        storageMethod: 'fridge',
        preparedDate: '2025-01-01', // 9 days ago, well past 4-day limit
      };

      const result = calculateLeftovers(inputs);

      expect(result.isSafe).toBe(false);
      expect(result.daysRemaining).toBeLessThan(0);
    });

    it('should calculate freezer expiry in months', () => {
      const inputs: LeftoversInputs = {
        foodCategory: 'cooked-meat',
        storageMethod: 'freezer',
        preparedDate: '2025-01-10',
      };

      const result = calculateLeftovers(inputs);

      // cooked-meat freezer = 3 months, so expiry = April 10, 2025
      expect(result.expiryDate).toBe('2025-04-10');
      expect(result.isSafe).toBe(true);
      // Jan 10 to Apr 10 = 21 + 28 + 31 + 10
      expect(result.daysRemaining).toBe(90);
    });

    it('should handle counter storage with short time window', () => {
      const inputs: LeftoversInputs = {
        foodCategory: 'cooked-rice',
        storageMethod: 'counter',
        preparedDate: '2025-01-10',
        hoursOnCounter: 1,
      };

      const result = calculateLeftovers(inputs);

      // Rice counter = 1 hour, 1 hour elapsed, so still safe
      expect(result.counterHours).toBe(1);
      expect(result.isSafe).toBe(true);
    });

    it('should mark counter food as unsafe after time window', () => {
      const inputs: LeftoversInputs = {
        foodCategory: 'cooked-poultry',
        storageMethod: 'counter',
        preparedDate: '2025-01-10',
        hoursOnCounter: 3,
      };

      const result = calculateLeftovers(inputs);

      // Poultry counter = 2 hours, 3 hours elapsed
      expect(result.isSafe).toBe(false);
    });

    it('food frozen on the 31st ends on the last day of a shorter month', () => {
      vi.setSystemTime(new Date(2026, 11, 31));
      const result = calculateLeftovers({
        foodCategory: 'cooked-pasta',
        storageMethod: 'freezer',
        preparedDate: '2026-12-31',
        hoursOnCounter: 0,
      });
      expect(result.expiryDate).toBe('2027-02-28');
    });

    it('should handle salad (no freezer option)', () => {
      const inputs: LeftoversInputs = {
        foodCategory: 'salad',
        storageMethod: 'freezer',
        preparedDate: '2025-01-10',
      };

      const result = calculateLeftovers(inputs);

      // Salad freezerMonths = 0, so expiry = same date
      expect(result.freezerMonths).toBe(0);
      expect(result.expiryDate).toBe('2025-01-10');
      expect(result.daysRemaining).toBe(0);
    });

    it('should handle bread with longer counter time', () => {
      const inputs: LeftoversInputs = {
        foodCategory: 'bread',
        storageMethod: 'counter',
        preparedDate: '2025-01-10',
      };

      const result = calculateLeftovers(inputs);

      // Bread counter = 48 hours
      expect(result.counterHours).toBe(48);
      expect(result.isSafe).toBe(true);
    });

    it('should handle eggs with longer fridge life', () => {
      const inputs: LeftoversInputs = {
        foodCategory: 'eggs-hard-boiled',
        storageMethod: 'fridge',
        preparedDate: '2025-01-05',
      };

      const result = calculateLeftovers(inputs);

      // 7 days fridge, prepared 5 days ago -> 2 days remaining
      expect(result.fridgeDays).toBe(7);
      expect(result.expiryDate).toBe('2025-01-12');
      expect(result.daysRemaining).toBe(2);
      expect(result.isSafe).toBe(true);
    });

    it('should return correct data for all food categories', () => {
      const categories = Object.keys(FOOD_SAFETY_DATA) as Array<keyof typeof FOOD_SAFETY_DATA>;

      for (const category of categories) {
        const inputs: LeftoversInputs = {
          foodCategory: category,
          storageMethod: 'fridge',
          preparedDate: '2025-01-10',
        };

        const result = calculateLeftovers(inputs);

        expect(result.fridgeDays).toBeGreaterThan(0);
        expect(result.counterHours).toBeGreaterThan(0);
        expect(result.spoilageSigns.length).toBeGreaterThan(0);
        expect(result.freezingTips.length).toBeGreaterThan(0);
        expect(result.reheatingTemp).toBeTruthy();
      }
    });

    it('should produce consistent results', () => {
      const inputs: LeftoversInputs = {
        foodCategory: 'pizza',
        storageMethod: 'fridge',
        preparedDate: '2025-01-08',
      };

      const result1 = calculateLeftovers(inputs);
      const result2 = calculateLeftovers(inputs);

      expect(result1).toEqual(result2);
    });

    it('counts counter time from the hours given, whatever the time of day', () => {
      vi.setSystemTime(new Date(2025, 0, 10, 18, 30, 0));
      const onCounter = (hoursOnCounter: number) => {
        const result = calculateLeftovers({
          foodCategory: 'cooked-poultry',
          storageMethod: 'counter',
          preparedDate: '2025-01-10',
          hoursOnCounter,
        });
        return describeStatus('counter', result);
      };

      expect(onCounter(0.5).label).toBe('Safe to Eat');
      expect(onCounter(0.5).subtitle).toContain('1.5 hours left');
      expect(onCounter(2).label).toBe('Safe to Eat');
      expect(onCounter(2.5).label).toBe('Discard - Not Safe');
    });

    it('never calls old frozen food unsafe', () => {
      // USDA FSIS "Leftovers and Food Safety": "Although safe indefinitely, frozen leftovers can
      // lose moisture and flavor"
      const result = calculateLeftovers({
        foodCategory: 'cooked-poultry',
        storageMethod: 'freezer',
        preparedDate: '2024-08-10',
      });

      expect(result.isSafe).toBe(true);
      expect(describeStatus('freezer', result).label).toBe('Safe, Past Best Quality');
    });

    it('gives no date for food that does not freeze well', () => {
      const result = calculateLeftovers({
        foodCategory: 'eggs-hard-boiled',
        storageMethod: 'freezer',
        preparedDate: '2025-01-10',
      });

      expect(describeStatus('freezer', result).value).toBe('Not recommended');
    });

    it('reheats every hot leftover, fish too, to 165F', () => {
      // USDA FSIS: "When reheating leftovers, be sure they reach 165 F"
      expect(FOOD_SAFETY_DATA['cooked-fish'].reheatingTemp).toContain('165');
    });

    it('keeps the full count of days when the clocks go forward', () => {
      vi.stubEnv('TZ', 'Europe/London');
      vi.setSystemTime(new Date(2027, 2, 27, 12));
      const result = calculateLeftovers({
        foodCategory: 'cooked-poultry',
        storageMethod: 'fridge',
        preparedDate: '2027-03-27',
      });
      vi.unstubAllEnvs();

      expect(result.expiryDate).toBe('2027-03-31');
      expect(result.daysRemaining).toBe(4);
    });
  });

  describe('formatDisplayDate', () => {
    it('should format a date string for display', () => {
      const formatted = formatDisplayDate('2025-01-14');
      expect(formatted).toContain('Jan');
      expect(formatted).toContain('14');
      expect(formatted).toContain('2025');
    });
  });

  describe('formatDaysRemaining', () => {
    it('should format positive days', () => {
      expect(formatDaysRemaining(3)).toBe('3 days remaining');
    });

    it('should format single day', () => {
      expect(formatDaysRemaining(1)).toBe('1 day remaining');
    });

    it('should format zero days', () => {
      expect(formatDaysRemaining(0)).toBe('Expires today');
    });

    it('should format negative days (expired)', () => {
      expect(formatDaysRemaining(-2)).toBe('Expired 2 days ago');
    });

    it('should format single day expired', () => {
      expect(formatDaysRemaining(-1)).toBe('Expired 1 day ago');
    });
  });

  describe('getDefaultInputs', () => {
    it('should return valid default inputs', () => {
      const defaults = getDefaultInputs();

      expect(defaults.foodCategory).toBe('cooked-poultry');
      expect(defaults.storageMethod).toBe('fridge');
      expect(defaults.preparedDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });
  });
});
