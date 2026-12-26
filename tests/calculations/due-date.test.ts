/**
 * DueDateCalculator Calculator - Unit Tests
 */

import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import {
  calculateDueDate,
  describeTimeLeft,
} from '../../src/components/calculators/DueDateCalculator/calculations';
import {
  getDefaultInputs,
  type DueDateInputs,
} from '../../src/components/calculators/DueDateCalculator/types';

describe('DueDateCalculator', () => {
  describe('NaN-safety', () => {
    it('should yield finite outputs when numeric inputs are NaN (cleared/partial input)', () => {
      const inputs = {
        ...getDefaultInputs(),
        method: 'lmp' as const,
        cycleLength: NaN,
      };

      const result = calculateDueDate(inputs);

      expect(result.dueDateFormatted).not.toBe('Invalid Date');
      expect(Number.isFinite(result.percentComplete)).toBe(true);
      expect(Number.isFinite(result.daysUntilDue)).toBe(true);
      expect(Number.isFinite(result.daysPregnant)).toBe(true);
      expect(Number.isFinite(result.currentWeeks)).toBe(true);
      expect(Number.isFinite(result.currentDays)).toBe(true);
    });

    it('should yield a valid due date when ultrasound numeric inputs are NaN', () => {
      const inputs = {
        ...getDefaultInputs(),
        method: 'ultrasound' as const,
        ultrasoundDate: '2026-01-01',
        ultrasoundWeeks: NaN,
        ultrasoundDays: NaN,
      };

      const result = calculateDueDate(inputs);

      expect(result.dueDateFormatted).not.toBe('Invalid Date');
      expect(Number.isFinite(result.percentComplete)).toBe(true);
    });
  });

  describe('dates', () => {
    const originalTz = process.env.TZ;
    beforeEach(() => void vi.useFakeTimers());
    afterEach(() => {
      vi.useRealTimers();
      if (originalTz === undefined) delete process.env.TZ;
      else process.env.TZ = originalTz;
    });

    /** Runs the tool at noon on a day in a time zone. */
    function on(day: string, zone: string, inputs: Partial<DueDateInputs>) {
      process.env.TZ = zone;
      vi.setSystemTime(new Date(`${day}T12:00:00`));
      return calculateDueDate({ ...getDefaultInputs(), ...inputs });
    }

    it.each(['America/New_York', 'Europe/London', 'Asia/Kolkata'])(
      'gives the same calendar days in %s',
      (zone) => {
        const winter = on('2026-12-24', zone, { lmpDate: '2026-10-01' });
        expect(winter.dueDateFormatted).toBe('Thursday, July 8, 2027');
        expect(winter.conceptionDateEstimate).toBe('October 15, 2026');
        expect([winter.daysPregnant, winter.daysUntilDue]).toEqual([84, 196]);
        const summer = on('2026-06-24', zone, { lmpDate: '2026-04-29' });
        expect([summer.currentWeeks, summer.currentDays, summer.daysUntilDue]).toEqual([8, 0, 224]);
      }
    );

    it('counts the days past the due date', () => {
      const r = on('2026-12-24', 'Europe/London', { lmpDate: '2026-03-05' });
      expect(r.dueDateFormatted).toBe('Thursday, December 10, 2026');
      expect(r.daysUntilDue).toBe(-14);
    });

    it.each([
      [18, '18 days to go'],
      [1, '1 day to go'],
      [0, 'Due today!'],
      [-1, '1 day past your due date. Contact your midwife or doctor.'],
      [-18, '18 days past your due date. Contact your midwife or doctor.'],
    ])('tells an overdue mother to call: %s days left', (days, text) => {
      expect(describeTimeLeft(days)).toBe(text);
    });

    it.each([
      ['2024-01-01', 'This date gives a pregnancy of more than 44 weeks. Check the year.'],
      ['2026-03-01', null],
    ])('asks to check a date from too long ago: %s', (lmpDate, message) => {
      vi.setSystemTime(new Date(2026, 11, 24, 12));

      expect(calculateDueDate({ ...getDefaultInputs(), lmpDate }).message).toBe(message);
    });

    it('puts week 40 on the due date for a 35-day cycle', () => {
      const r = on('2026-12-24', 'Europe/London', { lmpDate: '2026-10-01', cycleLength: 35 });
      expect(r.dueDateFormatted).toBe('Thursday, July 15, 2027');
      expect(r.milestones.at(-1)?.date).toBe('Jul 15');
      expect([r.currentWeeks, r.currentDays]).toEqual([11, 0]);
    });

    it.each([
      ['5day', 'June 19, 2027', 'September 26, 2026'],
      ['3day', 'June 21, 2027', 'September 28, 2026'],
    ] as const)('dates conception before a %s embryo transfer', (ivfDayType, due, conception) => {
      const inputs = { method: 'ivf', ivfDate: '2026-10-01', ivfDayType } as const;
      const r = on('2026-12-24', 'Europe/London', inputs);
      expect(r.dueDateFormatted).toContain(due);
      expect(r.conceptionDateEstimate).toBe(conception);
    });

    it('agrees between the ultrasound and the last period', () => {
      const scan = { ultrasoundDate: '2026-11-26', ultrasoundWeeks: 8, ultrasoundDays: 0 };
      const r = on('2026-12-24', 'Europe/London', { method: 'ultrasound', ...scan });
      expect(r.dueDateFormatted).toBe('Thursday, July 8, 2027');
      expect(r.message).toBeNull();
    });

    it.each([
      ['2026-12-23', 'Second Trimester'],
      ['2026-12-24', 'Third Trimester'],
    ])('starts the third trimester at 28 weeks 0 days (%s)', (day, trimester) => {
      const r = on(day, 'Europe/London', { lmpDate: '2026-06-11' });
      expect(r.trimesterName).toBe(trimester);
      expect(r.milestones.find((m) => m.week === 28)?.isPast).toBe(trimester === 'Third Trimester');
    });

    it.each([0, 20, 46, -28, NaN])('uses 28 days for a cycle of %s', (cycleLength) => {
      const r = on('2026-12-24', 'Europe/London', { lmpDate: '2026-10-01', cycleLength });
      expect(r.dueDateFormatted).toBe('Thursday, July 8, 2027');
    });

    it.each(['lmp', 'conception', 'ivf', 'ultrasound'] as const)(
      'asks for the date when the %s date is empty',
      (method) => {
        const r = on('2026-12-24', 'Europe/London', { method, lmpDate: '' });
        expect(r.message).toMatch(/^Enter the/);
        expect(JSON.stringify(r)).not.toMatch(/NaN|Invalid|null,"dueDate/);
      }
    );

    it.each([
      ['a last period in the future', { lmpDate: '2027-05-01' }, /in the future/],
      ['a last period in the wrong year', { lmpDate: '2025-09-24' }, /more than 44 weeks/],
      ['a future transfer', { method: 'ivf', ivfDate: '2027-01-02' }, /in the future/],
      ['a last period 44 weeks ago', { lmpDate: '2026-02-19' }, null],
      ['a last period today', { lmpDate: '2026-12-24' }, null],
    ] as const)('says when the date cannot be right: %s', (_name, inputs, message) => {
      const r = on('2026-12-24', 'Europe/London', inputs);
      if (message) expect(r.message).toMatch(message);
      else expect(r.message).toBeNull();
    });

    it('starts from the day on the local calendar', () => {
      process.env.TZ = 'America/New_York';
      vi.setSystemTime(new Date('2026-12-24T21:00:00'));
      expect(getDefaultInputs().lmpDate).toBe('2026-10-29');
    });
  });
});
