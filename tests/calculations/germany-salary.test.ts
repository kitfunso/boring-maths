import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';
import {
  calculateGermanySalary,
  calculateEinkommensteuer,
  calculateSoli,
  getDefaultInputs,
} from '../../src/components/calculators/GermanySalaryCalculator/calculations';

// These figures are the 2026 rates
beforeAll(() => vi.setSystemTime(new Date('2026-12-24T12:00:00')));
afterAll(() => vi.useRealTimers());

describe('calculateGermanySalary (tax class I, 2026)', () => {
  it('computes net for a 60,000 EUR gross, childless, no church tax', () => {
    // Social: min(60000,101400)*(0.093+0.013)=6360 ; min(60000,69750)*(0.0875+0.024)=6690 ; total 13050.
    // Tax-deductible Vorsorge: pension 5580 + health at the reduced 8.45% 5070 + care 1440 = 12090.
    // zvE = 60000 - 12090 - 1230 - 36 = 46644.
    // section 32a zone 3: z=(46644-17799)/10000=2.8845; est=(173.10*z+2397)*z+1034.87=9389 (floored).
    // soli: 9389 <= 20350 -> 0. net = 60000 - 9389 - 0 - 0 - 13050 = 37561.
    const r = calculateGermanySalary({
      grossAnnualSalary: 60000,
      churchTax: false,
      childless: true,
    });
    expect(r.socialTotal).toBe(13050);
    expect(r.taxableIncome).toBe(46644);
    expect(r.incomeTax).toBe(9389);
    expect(r.soli).toBe(0);
    expect(r.netAnnual).toBe(37561);
  });

  it('applies the solidarity surcharge Milderungszone for a 120,000 EUR gross', () => {
    // Social caps both branches: pension+unemployment on 101400, health+care on 69750.
    // RV+ALV = 101400*0.106 = 10748.40 ; KV+PV = 69750*0.1115 = 7777.125 ; total 18525.525.
    // Tax-deductible Vorsorge: pension 9430.20 + health 5893.875 + care 1674 = 16998.075 -> 16999.
    // zvE = 120000 - 16999 - 1230 - 36 = 101735 in zone 4.
    // est = 0.42*101735 - 11135.63 = 31593.07 -> floor 31593.
    // soli: full 0.055*31593 = 1737.62 ; milderung 0.119*(31593-20350)=0.119*11243=1337.92 -> min = 1337.92.
    const r = calculateGermanySalary({
      grossAnnualSalary: 120000,
      churchTax: false,
      childless: true,
    });
    expect(r.socialTotal).toBe(18525.53);
    expect(r.incomeTax).toBe(31593);
    expect(r.soli).toBe(1337.92);
    // net = 120000 - 31593 - 1337.917 - 0 - 18525.525 = 68543.558 -> 68543.56
    expect(r.netAnnual).toBe(68543.56);
  });

  it('adds 9% church tax on top of income tax', () => {
    const noChurch = calculateGermanySalary({
      grossAnnualSalary: 120000,
      churchTax: false,
      childless: true,
    });
    const withChurch = calculateGermanySalary({
      grossAnnualSalary: 120000,
      churchTax: true,
      childless: true,
    });
    // Church tax = 9% of income tax = 0.09 * 31593 = 2843.37.
    expect(withChurch.churchTax).toBe(2843.37);
    // church tax reduces net by ~its amount (tolerance absorbs separate-rounding fp noise).
    expect(withChurch.netAnnual).toBeCloseTo(noChurch.netAnnual - 2843.37, 1);
  });

  it('charges zero income tax below the Grundfreibetrag (edge case)', () => {
    // gross 10000 is a midi-job, 833.33 a month: employee base 2000/1397 * 230.33 * 12 = 3957.05.
    // social = 3957.05 * 21.15% + full base 7961.98 * 0.6% = 836.92 + 47.77 = 884.69 (rounded: 884.66).
    // Taxable pay is under 12348 -> est 0, soli 0. net = 10000 - 884.66 = 9115.34.
    const r = calculateGermanySalary({
      grossAnnualSalary: 10000,
      churchTax: false,
      childless: true,
    });
    expect(r.incomeTax).toBe(0);
    expect(r.soli).toBe(0);
    expect(r.netAnnual).toBe(9115.34);
  });

  it.each([
    // mini-job, 603 a month: 3.6% pension top-up only
    [7236, 260.5],
    // 1,000 a month: employee base 568.36, full base 854.06 (figures of a health insurer's leaflet)
    [12000, 1503.99],
    // 2,000 a month and more: the full 21.75%
    [24000, 5220],
    [24012, 5222.61],
  ])('charges the reduced mini-job and midi-job contributions on %d EUR', (gross, social) => {
    const r = calculateGermanySalary({
      grossAnnualSalary: gross,
      churchTax: false,
      childless: true,
    });
    expect(r.socialTotal).toBeCloseTo(social, 1);
  });

  it('returns all zeros for a zero gross (edge case)', () => {
    const r = calculateGermanySalary({
      grossAnnualSalary: 0,
      churchTax: false,
      childless: true,
    });
    expect(r.netAnnual).toBe(0);
    expect(r.socialTotal).toBe(0);
    expect(r.incomeTax).toBe(0);
    expect(r.effectiveRate).toBe(0);
  });

  it('exposes the default inputs used by the component', () => {
    const d = getDefaultInputs();
    expect(d.grossAnnualSalary).toBe(60000);
    expect(d.churchTax).toBe(false);
    expect(d.childless).toBe(true);
  });

  it('section 32a EStG boundaries: Grundfreibetrag and zone transition', () => {
    // At exactly the Grundfreibetrag (12348) tax is still zero.
    expect(calculateEinkommensteuer(12348)).toBe(0);
    // Cents of tax just above the allowance floor to 0 euros (statutory floor-to-euro):
    // at 12349, y=0.0001, raw tax ~= 0.14, floored to 0.
    expect(calculateEinkommensteuer(12349)).toBe(0);
    // Clearly inside zone 2 the floored tax is a positive whole euro.
    // At 13000: y=(13000-12348)/10000=0.0652, raw=(914.51*0.0652+1400)*0.0652=95.17 -> 95.
    expect(calculateEinkommensteuer(13000)).toBe(95);
  });

  it('soli is zero at the Freigrenze and positive just above it', () => {
    expect(calculateSoli(20350)).toBe(0);
    expect(calculateSoli(20351)).toBeGreaterThan(0);
  });
});
