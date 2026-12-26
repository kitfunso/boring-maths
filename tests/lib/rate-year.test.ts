import { afterEach, describe, expect, it, vi } from 'vitest';
import { rateYear, ukTaxYear, ukTaxYearLabel } from '../../src/lib/rateYear';

describe('rate year by the clock of the user', () => {
  afterEach(() => vi.useRealTimers());

  it.each([
    ['2025-06-01', 2026, 2026, '2026/27'],
    ['2026-12-31', 2026, 2026, '2026/27'],
    ['2027-01-01', 2027, 2026, '2026/27'],
    ['2027-04-05', 2027, 2026, '2026/27'],
    ['2027-04-06', 2027, 2027, '2027/28'],
    ['2028-01-01', 2027, 2027, '2027/28'],
  ])('%s: calendar year %i, UK tax year from April %i (%s)', (day, calendar, uk, label) => {
    vi.setSystemTime(new Date(`${day}T12:00:00`));
    expect(rateYear()).toBe(calendar);
    expect(ukTaxYear()).toBe(uk);
    expect(ukTaxYearLabel(ukTaxYear())).toBe(label);
  });

  it('starts April wage rates on 1 April', () => {
    vi.setSystemTime(new Date('2027-03-31T23:59:00'));
    expect(rateYear('04-01')).toBe(2026);
    vi.setSystemTime(new Date('2027-04-01T00:01:00'));
    expect(rateYear('04-01')).toBe(2027);
  });
});
