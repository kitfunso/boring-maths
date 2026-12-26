/** 2027 rates of the EU, Germany, France and Ireland salary tools: the switch day and one hand sum per table. */

import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  calculateAllCountries,
  calculateSalary,
} from '../../src/components/calculators/EUSalaryCalculator/calculations';
import { calculateFranceSalary } from '../../src/components/calculators/FranceSalaryCalculator/calculations';
import { calculateGermanySalary } from '../../src/components/calculators/GermanySalaryCalculator/calculations';
import {
  blendedPrsiRate,
  calculateIrelandSalary,
} from '../../src/components/calculators/IrelandSalaryCalculator/calculations';

const germany = (grossAnnualSalary: number, year?: 2026 | 2027) =>
  calculateGermanySalary({ grossAnnualSalary, churchTax: false, childless: true }, year);
const country = (countryCode: string, grossSalary: number) =>
  calculateSalary({ countryCode, grossSalary }, 2027);

describe('switch day', () => {
  beforeAll(() => vi.useFakeTimers({ toFake: ['Date'] }));
  afterAll(() => vi.useRealTimers());

  it.each([
    { day: '2026-12-31', de: 13050, fr: 12446.06, ie: 39648.43, nl: 39140.33, year: 2026 },
    { day: '2027-01-01', de: 13230, fr: 12456.06, ie: 40339.43, nl: 39447.98, year: 2027 },
    { day: '2027-04-05', de: 13230, fr: 12456.06, ie: 40339.43, nl: 39447.98, year: 2027 },
    { day: '2027-04-06', de: 13230, fr: 12456.06, ie: 40339.43, nl: 39447.98, year: 2027 },
  ])('on $day every tool uses the $year table', ({ day, de, fr, ie, nl, year }) => {
    vi.setSystemTime(new Date(`${day}T12:00:00`));
    expect(germany(60000).socialTotal).toBeCloseTo(de, 2);
    const france = calculateFranceSalary({ grossAnnualSalary: 60000, status: 'non-cadre' });
    expect(france.totalContributions).toBeCloseTo(fr, 2);
    expect(calculateIrelandSalary({ grossAnnualSalary: 50000 }).netAnnual).toBeCloseTo(ie, 2);
    const dutch = calculateSalary({ countryCode: 'NL', grossSalary: 50000 });
    expect(dutch.netSalary).toBeCloseTo(nl, 2);

    const held = calculateAllCountries(50000).filter((r) => r.rateYear !== year);
    expect(held.map((r) => r.country.code).sort()).toEqual(year === 2026 ? [] : ['BE', 'IT', 'PT']);
  });
});

describe('Germany 2027', () => {
  it('60,000: care costs a childless employee 2.7%', () => {
    // 5580 + 780 + 5250 + 60000 x 2.7% = 13230; off the taxable pay 5580 + 60000 x 11.15% = 12270
    // taxable 60000 - 12270 - 1266 = 46464, z = 2.8665: 9328 tax
    const r = germany(60000, 2027);
    expect(r.care).toBe(1620);
    expect(r.incomeTax).toBe(9328);
    expect(r.netAnnual).toBe(37442);
  });

  it('120,000: contributions stop at 106,200 and 76,500', () => {
    // 106200 x 10.6% + 76500 x 11.45% = 20016.45; off the taxable pay 9876.60 + 8529.75 = 18407
    // tax 0.42 x 100327 - 11135.63 = 31001; soli 1267.47
    const r = germany(120000, 2027);
    expect(r.socialTotal).toBeCloseTo(20016.45, 2);
    expect(r.incomeTax).toBe(31001);
    expect(r.netAnnual).toBeCloseTo(67715.08, 2);
  });

  it.each([
    // mini-job up to 633 a month: 3.6% pension top-up only
    [7596, 273.46],
    // 1,000 a month: employee base 536.94 x 21.15%, full base 892.71 (factor F 0.7683) x 0.9%
    [12000, 1459.17],
  ])('%d: the mini-job and midi-job limits of 2027', (gross, social) => {
    expect(germany(gross, 2027).socialTotal).toBeCloseTo(social, 2);
  });
});

describe('Ireland 2027', () => {
  it('blends nine months at the January PRSI rate and three at the October rate', () => {
    // (9 x 4.2 + 3 x 4.35) / 12 = 4.2375 and (9 x 4.35 + 3 x 4.5) / 12 = 4.3875
    expect(blendedPrsiRate(2026)).toBeCloseTo(0.042375, 10);
    expect(blendedPrsiRate(2027)).toBeCloseTo(0.043875, 10);
  });

  it('50,000: band 46,500, credits 4,250, USC 2% band to 30,300', () => {
    // 9300 + 1400 - 4250 = 6450; USC 60.06 + 365.76 + 591 = 1016.82; PRSI 50000 x 4.3875% = 2193.75
    const r = calculateIrelandSalary({ grossAnnualSalary: 50000 }, 2027);
    expect(r.incomeTax).toBeCloseTo(6450, 2);
    expect(r.usc).toBeCloseTo(1016.82, 2);
    expect(r.prsi).toBeCloseTo(2193.75, 2);
  });
});

describe('EU salary tool 2027', () => {
  it('Netherlands 50,000: box 1 less the 2027 credits', () => {
    // 39337 x 35.84% + 10663 x 38.02% = 18152.45; general 1953.69; labour 5791 - 6.51% x 2216 = 5646.74
    expect(country('NL', 50000).totalDeductions).toBeCloseTo(10552.02, 2);
  });

  it.each([
    // ceiling 48,900: contributions 10477.04; base 36852.83: 18375 x 11% + 6622.83 x 30%
    [50000, 4008.1],
    // tax 725.67 before relief; relief 915 - 45.25% x 725.67 = 586.63
    [25000, 139.04],
  ])('France %d: the 2027 scale and relief', (gross, tax) => {
    expect(country('FR', gross).incomeTax).toBeCloseTo(tax, 2);
  });

  it('Spain 100,000: 6.52% up to 5,341.20 a month, then the solidarity share', () => {
    // 64094.40 x 6.52% + 6409.44 x 0.23% + 25637.76 x 0.25% + 3858.40 x 0.29% = 4268.98
    // taxable 93731.02: 33080.46 less 1054.50
    const r = country('ES', 100000);
    expect(r.socialSecurity).toBeCloseTo(4268.98, 2);
    expect(r.incomeTax).toBeCloseTo(32025.96, 2);
  });

  it.each([
    // regular 42857.14 less 7744.29 and 132: 1729 + 30% x 12489.86 - 508 = 4967.96; special pay 318.21
    [50000, 8963.57, 5286.17],
    // 1,321.43 a month pays 0.5% unemployment: SS 2476.89 + 386.39; no tax, so 55% of 2476.89 back
    // special pay 2642.86 is under the 2,675 limit (over the 2,615 of 2026)
    [18500, 1532.27, 0],
    // 2,142.86 a month: income 21565.71, tax 1543.94 - 508 - 719.00 (low income) = 316.95; special 182.34
    [30000, 4643.14, 499.29],
    // regular pay stops at 88,920 and special pay at 14,820; tax 26583.90 + 839.58
    [120000, 18597.62, 27423.49],
  ])('Austria %d: 2027 bands, ceilings and commuter credit', (gross, social, tax) => {
    const r = country('AT', gross);
    expect(r.socialSecurity).toBeCloseTo(social, 2);
    expect(r.incomeTax).toBeCloseTo(tax, 2);
  });

  it('Poland 400,000 PLN: pension and disability contributions stop at 300,990', () => {
    // 300990 x 11.26% + 400000 x 2.45% = 43691.47; health 9% x 356308.53 = 32067.77
    expect(country('PL', 400000).socialSecurity).toBeCloseTo(75759.24, 2);
  });

  it.each([
    // allowance 17500; 482500 x 32.40% = 156330; credits 35000 + 162909.20 x 32.40% + 1500
    [500000, 35000, 67047.42],
    // fee stops at 698,862; state tax (882500 - 660300) x 20% = 44440
    [900000, 48920.34, 227167.08],
  ])('Sweden %d SEK: 2027 amounts', (gross, social, tax) => {
    const r = country('SE', gross);
    expect(r.socialSecurity).toBeCloseTo(social, 2);
    expect(r.incomeTax).toBeCloseTo(tax, 2);
  });

  it.each([
    // (552000 - 55700) x 37.01% = 183680.63; less 25% of 65200 + 3200
    [600000, 166580.63],
    // 604200 x 37.01% + 140600 x 44.51% + 119500 x 52.01% = 348347.43, less 17100
    [1000000, 331247.43],
  ])('Denmark %d DKK: 2027 limits and allowances', (gross, tax) => {
    expect(country('DK', gross).incomeTax).toBeCloseTo(tax, 2);
  });
});
