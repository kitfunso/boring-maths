import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  estimateSystemCost,
  getDefaultInputs,
  withSystemSize,
} from '../../src/components/calculators/SolarCalculator/types';
import { evCarTax } from '../../src/lib/evCarTax';
import { ofgemPriceCap } from '../../src/lib/ofgemPriceCap';

describe('UK prices by the clock of the user', () => {
  afterEach(() => vi.useRealTimers());

  it.each([
    ['2026-12-31', 26.32, 'October to December 2026', 200, 17500],
    ['2027-01-01', 32.69, 'January to March 2027', 200, 17500],
    ['2027-03-31', 32.69, 'January to March 2027', 200, 17500],
    ['2027-04-01', 32.69, 'January to March 2027', 210, 18375],
    ['2027-04-05', 32.69, 'January to March 2027', 210, 18375],
    ['2027-04-06', 32.69, 'January to March 2027', 210, 18375],
  ])('%s: power %fp (%s), EV car tax %i, 7 kW solar %i', (day, pence, period, tax, solar) => {
    vi.setSystemTime(new Date(`${day}T12:00:00`));
    expect(ofgemPriceCap()).toMatchObject({ electricityPence: pence, period });
    expect(evCarTax()).toEqual({ firstYear: 10, standard: tax });
    expect(getDefaultInputs('GBP').systemCost).toBe(solar);
  });

  it('5% VAT is on the UK solar estimate only', () => {
    // 4 kW x 1,000 x 2.50 = 10,000; 5% VAT (Notice 708/6) = 500
    expect(estimateSystemCost(4, 'GBP', 2027)).toBe(10500);
    // 7 kW x 1,000 x 2.75, and x 2.60 for euros
    expect(estimateSystemCost(7, 'USD', 2027)).toBe(19250);
    expect(estimateSystemCost(7, 'EUR', 2027)).toBe(18200);
  });

  it('an estimate saved in March still follows the size in April', () => {
    vi.setSystemTime(new Date('2027-03-31T12:00:00'));
    const saved = getDefaultInputs('GBP');
    vi.setSystemTime(new Date('2027-04-01T12:00:00'));
    expect(withSystemSize(saved, 10).systemCost).toBe(26250);
    expect(withSystemSize({ ...saved, systemCost: 9000 }, 10).systemCost).toBe(9000);
  });
});
