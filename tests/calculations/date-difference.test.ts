import { describe, it, expect } from 'vitest';
import {
  calculateDateDifference,
  formatBreakdown,
} from '../../src/components/calculators/DateDifferenceCalculator/calculations';

const between = (startDate: string, endDate: string, includeEndDate = false) =>
  calculateDateDifference({ startDate, endDate, includeEndDate, showBusinessDays: true });

describe('calculateDateDifference', () => {
  it.each([
    ['2026-01-31', '2026-03-01', false, 29, '1 month, 1 day'],
    ['2026-01-31', '2026-03-02', false, 30, '1 month, 2 days'],
    ['2026-01-31', '2026-02-28', true, 29, '1 month, 1 day'],
    ['2026-01-01', '2027-02-05', false, 400, '1 year, 1 month, 4 days'],
    ['2026-12-24', '2026-12-24', false, 0, '0 days'],
    ['2026-12-24', '2026-12-24', true, 1, '1 day'],
  ])('%s to %s (end day counted: %s) is %i days, %s', (start, end, inclusive, days, text) => {
    const r = between(start, end, inclusive);
    expect(r.totalDays).toBe(days);
    expect(formatBreakdown(r.breakdown)).toBe(text);
  });

  it.each([
    ['2026-12-24', '2027-01-23', 22, 8],
    ['2026-12-26', '2026-12-28', 0, 2],
    ['2026-01-01', '2027-01-01', 261, 104],
  ])('%s to %s has %i business days and %i weekend days', (start, end, business, weekend) => {
    const r = between(start, end);
    expect([r.businessDays, r.weekendDays]).toEqual([business, weekend]);
  });

  it('gives the same size for reversed dates', () => {
    const r = between('2027-01-23', '2026-12-24');
    expect([r.totalDays, r.businessDays, r.isNegative]).toEqual([30, 22, true]);
  });

  it.each([
    ['', '2026-12-24'],
    ['2026-12-24', ''],
    ['0202-01-01', '2026-12-24'],
  ])('asks for a date and gives no NaN: "%s" to "%s"', (start, end) => {
    const r = between(start, end, true);
    expect(r.valid).toBe(false);
    expect([r.totalDays, r.businessDays, r.breakdown.days]).toEqual([0, 0, 0]);
  });
});
