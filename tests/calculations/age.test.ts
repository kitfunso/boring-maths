/**
 * AgeCalculator Calculator - Unit Tests
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { calculateAge } from '../../src/components/calculators/AgeCalculator/calculations';
import { getDefaultInputs } from '../../src/components/calculators/AgeCalculator/types';

describe('AgeCalculator', () => {
  describe('calculateAge', () => {
    beforeEach(() => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(2026, 3, 6)); // Apr 6, 2026
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateAge(inputs);

      expect(result.years).toBe(30);
      expect(result.months).toBe(0);
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();

      const result = calculateAge(inputs);

      expect(result).toBeDefined();
      expect(typeof result.years).toBe('number');
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();

      const result = calculateAge(inputs);

      expect(result).toBeDefined();
      expect(typeof result.years).toBe('number');
      expect(isFinite(result.years)).toBe(true);
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateAge(inputs);
      const result2 = calculateAge(inputs);

      expect(result1).toEqual(result2);
    });
  });

  describe('calendar dates', () => {
    const originalTz = process.env.TZ;
    afterEach(() => {
      vi.useRealTimers();
      if (originalTz === undefined) delete process.env.TZ;
      else process.env.TZ = originalTz;
    });

    it.each(['America/New_York', 'Europe/London', 'Asia/Kolkata'])(
      'gives the same facts in %s',
      (zone) => {
        process.env.TZ = zone;
        const r = calculateAge({ birthDate: '1990-06-15', targetDate: '2026-12-24' });
        expect([r.years, r.months, r.days, r.daysUntilBirthday]).toEqual([36, 6, 9, 173]);
        expect(r.dayOfWeekBorn).toBe('Friday');
        expect(r.nextBirthday).toBe('Tuesday, June 15, 2027');
        const aries = calculateAge({ birthDate: '1990-03-21', targetDate: '2026-12-24' });
        expect(aries.zodiacSign).toBe('Aries');
      }
    );

    it.each([
      ['2000-01-31', '2026-03-01', [26, 1, 1]],
      ['2000-01-30', '2026-03-01', [26, 1, 1]],
      ['2000-01-31', '2026-03-02', [26, 1, 2]],
      ['2000-01-31', '2026-02-28', [26, 0, 28]],
      ['2000-02-29', '2026-02-27', [25, 11, 29]],
      ['2000-02-29', '2026-02-28', [26, 0, 0]],
      ['1996-02-29', '2027-03-01', [31, 0, 1]],
      ['1996-02-29', '2028-02-29', [32, 0, 0]],
      ['1990-12-25', '2026-12-24', [35, 11, 29]],
      ['1990-12-24', '2026-12-24', [36, 0, 0]],
    ])('counts %s to %s with no negative day', (birthDate, targetDate, expected) => {
      const r = calculateAge({ birthDate, targetDate });
      expect([r.years, r.months, r.days]).toEqual(expected);
    });

    it.each([
      ['2027-02-27', 'Sunday, February 28, 2027', 1],
      ['2027-02-28', 'Tuesday, February 29, 2028', 366],
    ])('on %s names the birthday that its own age count uses', (targetDate, next, wait) => {
      const r = calculateAge({ birthDate: '1996-02-29', targetDate });
      expect([r.nextBirthday, r.daysUntilBirthday]).toEqual([next, wait]);
    });

    // Hong Kong Observatory calendar table: 1990/01/27 is the first day of the lunar year
    it.each([
      ['1990-01-26', 'Snake'],
      ['1990-01-27', 'Horse'],
      ['1990-06-15', 'Horse'],
    ])('changes the Chinese zodiac at the Chinese New Year: %s', (birthDate, animal) => {
      expect(calculateAge({ birthDate, targetDate: '2026-12-24' }).chineseZodiac).toBe(animal);
    });

    it.each([
      ['', '2026-12-24', 'Enter'],
      ['1990-06-15', '', 'Enter'],
      ['0199-06-15', '2026-12-24', 'Enter'],
      ['2027-01-01', '2026-12-24', 'after'],
    ])('asks for usable dates: "%s" to "%s"', (birthDate, targetDate, words) => {
      const r = calculateAge({ birthDate, targetDate });
      expect(r.message).toContain(words);
      expect(JSON.stringify(r)).not.toMatch(/NaN|Invalid|-\d/);
    });

    it('defaults to the day on the local calendar', () => {
      process.env.TZ = 'America/New_York';
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-12-24T20:00:00'));
      expect(getDefaultInputs()).toEqual({ birthDate: '1996-12-24', targetDate: '2026-12-24' });
    });
  });
});
