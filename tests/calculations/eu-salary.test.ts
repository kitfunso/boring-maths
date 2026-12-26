/**
 * EUSalary Calculator - Unit Tests
 */

import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';
import { calculateSalary } from '../../src/components/calculators/EUSalaryCalculator/calculations';
import {
  EU_TAX_DATA,
  type SalaryInputs,
} from '../../src/components/calculators/EUSalaryCalculator/types';
import { calculateFranceSalary } from '../../src/components/calculators/FranceSalaryCalculator/calculations';
import { calculateGermanySalary } from '../../src/components/calculators/GermanySalaryCalculator/calculations';

// These figures are the 2026 rates
beforeAll(() => vi.setSystemTime(new Date('2026-12-24T12:00:00')));
afterAll(() => vi.useRealTimers());

describe('EuSalaryCalculator', () => {
  describe('calculateSalary', () => {
    it('should calculate German salary correctly', () => {
      const inputs: SalaryInputs = {
        grossSalary: 50000,
        countryCode: 'DE',
      };

      const result = calculateSalary(inputs);

      expect(result.grossSalary).toBe(50000);
      expect(result.socialSecurity).toBeGreaterThan(0);
      expect(result.incomeTax).toBeGreaterThan(0);
      expect(result.netSalary).toBeGreaterThan(0);
      expect(result.netSalary).toBeLessThan(result.grossSalary);
    });

    it('should handle zero salary', () => {
      const inputs: SalaryInputs = {
        grossSalary: 0,
        countryCode: 'DE',
      };

      const result = calculateSalary(inputs);

      expect(result.grossSalary).toBe(0);
      expect(result.netSalary).toBe(0);
    });

    it('should handle different countries', () => {
      const inputsFR: SalaryInputs = {
        grossSalary: 60000,
        countryCode: 'FR',
      };

      const resultFR = calculateSalary(inputsFR);

      expect(resultFR.grossSalary).toBe(60000);
      expect(resultFR.netSalary).toBeGreaterThan(0);
      expect(resultFR.netSalary).toBeLessThan(60000);
    });

    it('should produce consistent results', () => {
      const inputs: SalaryInputs = {
        grossSalary: 75000,
        countryCode: 'NL',
      };

      const result1 = calculateSalary(inputs);
      const result2 = calculateSalary(inputs);

      expect(result1).toEqual(result2);
    });
  });

  describe('2026 golden values (hand-computed below each case)', () => {
    it('Germany 50,000 uses the Germany calculator: section 32a zone 3 on 38,659 taxable', () => {
      // social 4650 + 4375 + 650 + 1200 = 10875; z = 2.0860, (173.10z + 2397)z + 1034.87 = 6788.25, floored
      const r = calculateSalary({ grossSalary: 50000, countryCode: 'DE' });
      const de = calculateGermanySalary({
        grossAnnualSalary: 50000,
        churchTax: false,
        childless: true,
      });
      expect(r.socialSecurity).toBeCloseTo(10875, 2);
      expect(r.incomeTax).toBeCloseTo(6788, 2);
      expect(r.netSalary).toBeCloseTo(32337, 2);
      expect(r.netSalary).toBeCloseTo(de.netAnnual, 2);
    });

    it.each([
      // contributions 6535, no work bonus; special contribution 121.045 x 4 = 484.18
      // base 43465 - 6070 = 37395; tax 12844.25 - 2887.50 = 9956.75; x 1.07
      [50000, 7019.18, 10653.72],
      // 2,500 a month: work bonus A 1500.48 + B 1231.55 off 3921; special 164.86
      // base 28811.03 - 6070; tax 6588.41 - 2887.50; x 1.07 less 33.14% of A and 63% of B
      [30000, 1353.83, 2686.84],
      // the bonus covers all contributions; its tax side (1198.78) is more than the 655.38 tax and is paid out
      [20000, 0, -543.4],
      // special contribution stops at 731.28 a year
      [100000, 13801.28, 33175.89],
    ])('Belgium %d: work bonus and special contribution', (gross, social, tax) => {
      const r = calculateSalary({ grossSalary: gross, countryCode: 'BE' });
      expect(r.socialSecurity).toBeCloseTo(social, 1);
      expect(r.incomeTax).toBeCloseTo(tax, 1);
    });

    it.each([
      // regular 42857.14, SS 7744.29, less 132 work costs = 34980.86: 1690.60 + 3896.66 - 496
      // special 7142.86, SS 1219.29: (5923.57 - 620) x 6% = 318.21
      [50000, 8963.57, 5409.47],
      // 1,285.71 a month: no unemployment share, SS 2332.80 + 363.09; no tax, so 55% of 2332.80 back
      [18000, 1412.85, 0],
      // 2,142.86 a month: income 21694.29, tax 1631.06 - 496 - 655.94 (low income) = 479.12; special 183.63
      [30000, 4493.14, 662.75],
      // regular pay is over the 83,160 ceiling, special pay over 13,860
      [120000, 17392.91, 28266.52],
    ])('Austria %d: the 13th and 14th salary are taxed at 6%%', (gross, social, tax) => {
      const r = calculateSalary({ grossSalary: gross, countryCode: 'AT' });
      expect(r.socialSecurity).toBeCloseTo(social, 2);
      expect(r.incomeTax).toBeCloseTo(tax, 2);
    });

    it('Austria: tax on special pay just over 2,615 is at most 30% of the part over 2,490', () => {
      // 18,312: special pay 2616, base 2246.62 after contributions, so no tax yet
      const r = calculateSalary({ grossSalary: 18312, countryCode: 'AT' });
      expect(r.incomeTax).toBe(0);
    });

    it('Poland 120,000 PLN: 9% health on pay after social, 3,000 employee costs off the tax base', () => {
      // social 16452; health (120000 - 16452) x 0.09 = 9319.32; base 120000 - 16452 - 3000 = 100548
      // tax (100548 - 30000) x 0.12 = 8465.76
      const r = calculateSalary({ grossSalary: 120000, countryCode: 'PL' });
      expect(r.socialSecurity).toBeCloseTo(25771.32, 2);
      expect(r.incomeTax).toBeCloseTo(8465.76, 2);
    });

    it('Poland 400,000 PLN: pension and disability contributions stop at 282,600', () => {
      // 282600 x 11.26% + 400000 x 2.45% = 41620.76; health 9% x 358379.24 = 32254.13
      const r = calculateSalary({ grossSalary: 400000, countryCode: 'PL' });
      expect(r.socialSecurity).toBeCloseTo(73874.89, 2);
    });

    it('Poland 1,200,000 PLN: the 4% solidarity levy applies over 1,000,000 of income', () => {
      // social 282600 x 11.26% + 29400 = 61220.76; base 1200000 - 61220.76 - 3000 = 1135779.24
      // 10800 + 32% x 1015779.24 = 335849.36; plus 4% x 135779.24 = 5431.17
      const r = calculateSalary({ grossSalary: 1200000, countryCode: 'PL' });
      expect(r.incomeTax).toBeCloseTo(341280.53, 2);
    });

    it.each(EU_TAX_DATA.map((c) => c.code))(
      '%s at zero salary gives zero tax and a 0%% rate',
      (code) => {
        const r = calculateSalary({ grossSalary: 0, countryCode: code });
        expect(r.totalDeductions).toBe(0);
        expect(r.effectiveTaxRate).toBe(0);
      }
    );

    it('Netherlands 50,000: box 1 less the general and the labour tax credit', () => {
      // 35.75% x 38883 + 37.56% x 11117 = 18076.22
      // general 3115 - 6.398% x 20264 = 1818.51; labour 5685 - 6.510% x 4408 = 5398.04
      const r = calculateSalary({ grossSalary: 50000, countryCode: 'NL' });
      expect(r.totalDeductions).toBeCloseTo(10859.67, 2);
      expect(r.netSalary).toBeCloseTo(39140.33, 2);
      // 27.65 / 35.75 of each credit comes off the premiums, 8.10 / 35.75 off the tax
      expect(r.socialSecurity).toBeCloseTo(5169.68, 2);
      expect(r.incomeTax).toBeCloseTo(5689.99, 2);
    });

    it.each([
      [8000, 0], // credits 3115 + 665.92 are more than the 2860 due; they are not paid out
      [38883, 5816.66], // 13900.67 - 2529.77 - 5554.24
      [200000, 88932.15], // both credits are gone: 10751.15 + 78181.00
    ])('Netherlands %d: %d in tax and premiums after credits', (gross, due) => {
      const r = calculateSalary({ grossSalary: gross, countryCode: 'NL' });
      expect(r.totalDeductions).toBeCloseTo(due, 2);
    });

    it.each([
      // taxable pay 50000 - 10467.04 + 49125 x 2.9% = 40957.59; less 10% = 36861.83
      // 17979 x 0.11 + 7282.83 x 0.30 = 4162.54
      [50000, 4162.54],
      // tax 753.72 before relief; relief 897 - 45.25% x 753.72 = 555.94
      [25000, 197.78],
      // the 10% deduction stops at 14,555
      [200000, 45703.08],
      // income 278,694.92 after expenses: 80,927.82 plus 3% of the 28,694.92 over 250,000 = 860.85
      [300000, 81788.67],
    ])('France %d: contributions match the France calculator, tax is %d', (gross, tax) => {
      const r = calculateSalary({ grossSalary: gross, countryCode: 'FR' });
      const fr = calculateFranceSalary({ grossAnnualSalary: gross, status: 'non-cadre' });
      expect(r.socialSecurity).toBeCloseTo(fr.totalContributions, 2);
      expect(r.incomeTax).toBeCloseTo(tax, 2);
    });

    it('Ireland 50,000 uses the Ireland calculator: PAYE less 4,000 credits, plus USC and PRSI', () => {
      // PAYE 44000 x 0.20 + 6000 x 0.40 - 4000 = 7200; USC 60.06 + 333.76 + 639 = 1032.82
      // PRSI 50000 x 0.042375 = 2118.75
      const r = calculateSalary({ grossSalary: 50000, countryCode: 'IE' });
      expect(r.incomeTax).toBeCloseTo(8232.82, 2);
      expect(r.socialSecurity).toBeCloseTo(2118.75, 2);
      expect(r.netSalary).toBeCloseTo(39648.43, 2);
    });

    it.each([
      // SS 5500 beats 4587.09; taxable 44500; tax 11264.89 less 250 for household spending
      [50000, 5500, 11014.89],
      // 4587.09 beats SS 2200; taxable 15412.91 = 1017.72 + 645.24 + 2825.91 x 0.207, less 250
      [20000, 2200, 1997.93],
      // the minimum wage stays free of tax (article 70), one euro more pays 0.44
      [12880, 1416.8, 0],
      [12881, 1416.91, 0.44],
      // extra allowance 14628 - 8342 - 1.35 x 372 - 4587.09 = 1196.71; taxable 9216.20
      [15000, 1650, 900.6],
      // taxable 267000; solidarity 170000 x 2.5% + 17000 x 5% = 5100 on top of the bands, less 250
      [300000, 33000, 121451.35],
    ])(
      'Portugal %d: the higher of 4,587.09 and contributions is deducted',
      (gross, social, tax) => {
        const r = calculateSalary({ grossSalary: gross, countryCode: 'PT' });
        expect(r.socialSecurity).toBeCloseTo(social, 2);
        expect(r.incomeTax).toBeCloseTo(tax, 2);
      }
    );

    it.each([
      // taxable 45405: 6440 + 17405 x 0.33 = 12183.65; credit 1910 x 4595 / 22000 = 398.93
      // plus the basic regional 1.23% of 45405 = 558.48
      [50000, 4595, 12343.2],
      // taxable 27243: 6265.89; credit 1910 + 1190 x 757 / 13000 + 65 + 1000 = 3044.29; regional 335.09
      [30000, 2757, 3556.68],
      // 70000 x 9.19% + 13776 x 1% = 6570.76; no credit above 50,000; regional 780.18
      [70000, 6570.76, 20254.75],
      // income 13621.50: tax 3132.95 - 1955 + 167.54; paid out 1200 + 5.3% x 13621.50 = 1921.94
      [15000, 1378.5, -576.45],
      // income 18162: tax 4177.26 - 2810.55 + 223.39; bonus 4.8% x 18162 = 871.78
      [20000, 1838, 718.32],
      // income 7264.80 is free of tax: 1200 is not due (gross tax under 1880), 7.1% is
      [8000, 735.2, -515.8],
    ])(
      'Italy %d: the employee credit falls to zero at 50,000, low pay gets the bonus',
      (gross, social, tax) => {
        const r = calculateSalary({ grossSalary: gross, countryCode: 'IT' });
        expect(r.socialSecurity).toBeCloseTo(social, 2);
        expect(r.incomeTax).toBeCloseTo(tax, 2);
      }
    );

    it.each([
      // taxable 50000 - 3250 - 2000 = 44750: bands 12259; less 5550 x 19% = 1054.50
      [50000, 11204.5],
      // net 16830; reduction 7302 - 1.75 x 1978 = 3840.50; taxable 10989.50 x 19% - 1054.50 = 1033.51
      // less the low-pay deduction 590.89 - 20% x 906 = 409.69
      [18000, 623.82],
      // the minimum wage pays no income tax, one euro more pays 0.69
      [17094, 0],
      [17095, 0.69],
      // social 61214.40 x 6.5% + 6121.44 x 0.19% + 24485.76 x 0.21% + 8178.40 x 0.24% = 4061.61
      [100000, 32119.27],
    ])('Spain %d: the 5,550 minimum gives relief at 19%%', (gross, tax) => {
      const r = calculateSalary({ grossSalary: gross, countryCode: 'ES' });
      if (gross === 100000) expect(r.socialSecurity).toBeCloseTo(4061.61, 2);
      expect(r.incomeTax).toBeCloseTo(tax, 2);
    });

    it.each([
      // allowance 17400; municipal 482600 x 0.3238 = 156265.88; credits 35000 + 52390.32 + 1500
      [500000, 35000, 67375.56],
      // allowance 43400; municipal 34517.08; credits 10500 + 15449.14 + 499.50
      [150000, 10500, 8068.44],
      // fee stops at 673,038; state tax (882600 - 643000) x 20% = 47920
      [900000, 47112.66, 232702.9],
    ])('Sweden %d SEK: the 7%% pension fee is credited in full', (gross, social, tax) => {
      const r = calculateSalary({ grossSalary: gross, countryCode: 'SE' });
      expect(r.socialSecurity).toBeCloseTo(social, 2);
      expect(r.incomeTax).toBeCloseTo(tax, 2);
    });

    it.each([
      // (552000 - 54100) x 37.01% = 184272.79; allowances 63300 + 3100, relief at 25%
      [600000, 48000, 167672.79],
      // (276000 - 54100) x 37.01% = 82125.19; allowances 38250 + 2916
      [300000, 24000, 71833.69],
    ])('Denmark %d DKK: the employment allowance lowers municipal tax', (gross, social, tax) => {
      const r = calculateSalary({ grossSalary: gross, countryCode: 'DK' });
      expect(r.socialSecurity).toBeCloseTo(social, 2);
      expect(r.incomeTax).toBeCloseTo(tax, 2);
    });
  });
});
