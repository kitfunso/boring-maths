/**
 * UsPaycheckCalculator Calculator - Unit Tests
 */

import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { calculatePaycheck } from '../../src/components/calculators/USPaycheckCalculator/calculations';
import { STATE_TAX_2026 } from '../../src/components/calculators/USPaycheckCalculator/stateTax';
import { getDefaultInputs } from '../../src/components/calculators/USPaycheckCalculator/types';

// The figures below are the 2026 ones; rates-2027-*.test.ts covers the switch
beforeAll(() => {
  vi.setSystemTime(new Date('2026-12-24T12:00:00'));
});
afterAll(() => {
  vi.useRealTimers();
});

describe('UsPaycheckCalculator', () => {
  describe('calculatePaycheck', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculatePaycheck(inputs);

      expect(result.grossPay).toBeCloseTo(2884.6153846153848, 2);
      expect(result.federalTax).toBeCloseTo(295, 2);
      // California FTB 2026 schedule: 2,054.96 at 59,498 + 8% x 9,602 = 2,823.12, less the 158 credit
      // on 75,000 - 5,900; EDD: "The SDI withholding rate for 2026 is 1.3 percent"
      expect(result.stateTax).toBeCloseTo(2665.12 / 26, 2);
      expect(result.statePayroll).toBeCloseTo(975 / 26, 2);
      expect(result.socialSecurity).toBeCloseTo(178.84615384615384, 2);
      expect(result.medicare).toBeCloseTo(41.82692307692308, 2);
      expect(result.preTaxDeductions).toBe(0);
      expect(result.totalDeductions).toBeCloseTo(655.68, 2);
      expect(result.netPay).toBeCloseTo(2228.94, 2);
    });

    it('should use 2026 brackets, standard deduction and wage base for a high earner', () => {
      const inputs = getDefaultInputs();
      inputs.grossSalary = 250000;
      inputs.payFrequency = 'annually';
      inputs.filingStatus = 'married';
      inputs.state = 'TX';

      const result = calculatePaycheck(inputs);

      // Taxable 250,000 - 32,200 = 217,800; 35,932 + 24% x (217,800 - 211,400)
      expect(result.federalTax).toBeCloseTo(37468, 2);
      expect(result.socialSecurity).toBeCloseTo(11439, 2); // 184,500 x 6.2%
      // 250,000 x 1.45% + 0.9% x 50,000: withholding starts at 200,000 for every filing status
      expect(result.medicare).toBeCloseTo(4075, 2);
    });

    it('should map head of household to the 2026 head of household table', () => {
      const inputs = getDefaultInputs();
      inputs.grossSalary = 100000;
      inputs.payFrequency = 'annually';
      inputs.filingStatus = 'head';
      inputs.state = 'TX';

      // Taxable 100,000 - 24,150 = 75,850: 1,770 + 5,970 + 22% x 8,400 = 9,588
      expect(calculatePaycheck(inputs).federalTax).toBeCloseTo(9588, 2);
    });

    it.each([
      // Each state's own page, wages 75,000 single unless noted
      ['TX', 'single', 75000, 0],
      ['NY', 'single', 75000, 3453], // 67,000 taxable: 586 at 13,900 + 5.4%
      ['PA', 'single', 75000, 2302.5], // 3.07% flat
      ['GA', 'single', 75000, 2994], // 60,000 x 4.99%
      ['OR', 'single', 75000, 5054.75], // 7,670 of federal tax comes off
      ['AL', 'single', 75000, 3126.5], // all federal tax comes off
      ['MO', 'single', 75000, 2533.59], // 15% of federal tax comes off
      ['OH', 'single', 75000, 1619], // 332 + 2.75% above 26,050
      ['CT', 'single', 75000, 3475], // 3,375 + 100 of 2% rate add-back, TPG-211 table C
      ['UT', 'single', 75000, 3103.45], // credit falls from 18,696, TC-40 2026 draft
      ['WI', 'single', 75000, 2943.52],
      ['SC', 'single', 75000, 2657.32],
      ['MA', 'single', 75000, 3430], // (75,000 - 4,400 - 2,000) x 5%
      ['CA', 'married', 150000, 5330.24], // two of the single results
      // 348,301.37 from the rate schedule + 1% x 1,994,100 above 1,000,000 (FTB 540, line 62)
      ['CA', 'single', 3000000, 368242.37],
      // 327,602.74 + 1% x 1,988,200: the 1,000,000 line does not double for a couple
      ['CA', 'married', 3000000, 347484.74],
      ['WI', 'head', 100000, 4427.52], // 2,149.81 + 5.3% x 42,975.72; single deduction above 58,827
    ] as const)('works out %s state tax (%s, %i)', (state, filingStatus, grossSalary, tax) => {
      const result = calculatePaycheck({
        ...getDefaultInputs(),
        payFrequency: 'annually',
        state,
        filingStatus,
        grossSalary,
      });
      expect(result.stateTax).toBeCloseTo(tax, 1);
    });

    it.each([
      // Worked outside the code from each state's 2026 forms; printed base amounts are whole dollars
      ['NY', 'single', 107650, 5311],
      ['NY', 'single', 150000, 8291], // worksheet 7
      ['NY', 'single', 300000, 20002], // worksheet 8: 567 + 2,047 on top of the bands
      ['NY', 'single', 1200000, 115028],
      ['NY', 'married', 150000, 7182],
      ['NY', 'married', 300000, 16753],
      ['NY', 'head', 280500, 15889],
      ['NY', 'head', 1000000, 67733],
      ['CT', 'single', 50000, 1800], // 2,000 less the 10% personal credit
      ['CT', 'single', 300000, 19750], // 250 add-back and 2,050 recapture
      ['CT', 'married', 90000, 3195],
      ['CT', 'married', 1200000, 83780],
      ['CT', 'head', 75000, 2737],
      ['CO', 'single', 300000, 12492],
      ['CO', 'single', 1200000, 52756], // only 1,000 of the deduction stays
      ['CO', 'married', 1200000, 52712],
      ['MN', 'single', 300000, 22512], // Form M1 line 4 worksheet A
      ['MN', 'married', 1200000, 108101],
      ['MD', 'single', 150000, 7039.5], // standard deduction 3,400 (2026 withholding guide), exemption 800
      ['MD', 'married', 300000, 14695.75], // 6,850, no exemption
      ['RI', 'single', 300000, 14838], // no deduction
      ['OR', 'single', 150000, 12805], // no exemption credit
      ['OR', 'married', 300000, 25611],
      ['IL', 'single', 300000, 14850], // no exemption
      ['OH', 'married', 1200000, 32616], // no exemption
      ['ME', 'single', 1200000, 89280], // no deduction or exemption, 2% surcharge
      ['ME', 'married', 1200000, 84760],
      ['CA', 'single', 1200000, 128842], // 1% more above 1,000,000 of taxable income
      ['CA', 'married', 1200000, 111567],
      ['AZ', 'single', 75000, 1472.5], // Form 140A 2026: 16,100
      ['AZ', 'married', 75000, 1070],
      ['VT', 'single', 75000, 2426], // 7,850 + 5,400
      ['VT', 'married', 150000, 5398],
      ['UT', 'married', 75000, 1894], // credit starts to fall at 37,392
    ] as const)('follows the %s high-income and 2026 rules (%s, %i)', (state, status, pay, tax) => {
      const result = calculatePaycheck({
        ...getDefaultInputs(),
        payFrequency: 'annually',
        state,
        filingStatus: status,
        grossSalary: pay,
      });
      expect(Math.abs(result.stateTax - tax)).toBeLessThanOrEqual(2);
    });

    it.each(['MD', 'IN'])('%s names the range of its county income tax', (state) => {
      expect(STATE_TAX_2026[state].countyTax).toMatch(/^\d.*% to \d.*%$/);
    });

    it.each(Object.keys(STATE_TAX_2026))('%s: state tax never falls as pay rises', (state) => {
      for (const filingStatus of ['single', 'married', 'head'] as const) {
        const years = [0, 1, 12000, 30000, 60000, 125000, 125001, 250000, 1000000, 9e7].map((pay) =>
          calculatePaycheck({
            ...getDefaultInputs(),
            payFrequency: 'annually',
            state,
            filingStatus,
            grossSalary: pay,
          })
        );
        years.forEach((r, i) => {
          expect(Number.isFinite(r.stateTax + r.netPay)).toBe(true);
          expect(r.stateTax).toBeGreaterThanOrEqual(i ? years[i - 1].stateTax : 0);
          expect(r.stateTax).toBeLessThanOrEqual(r.grossPay * 0.133);
        });
      }
    });

    it('takes payroll HSA money out of Social Security and Medicare wages', () => {
      const inputs = { ...getDefaultInputs(), state: 'TX', preTaxHSA: 150 };
      const result = calculatePaycheck(inputs);
      // 71,100 x 7.65%; Pub. 15-B: exempt from "social security tax, Medicare tax"
      expect((result.socialSecurity + result.medicare) * 26).toBeCloseTo(5439.15, 2);
      expect(result.annualNet).toBeCloseTo(58848.85, 2);
    });

    it('keeps HSA money taxable in California and 401(k) money taxable in Pennsylvania', () => {
      const base = getDefaultInputs();
      const ca = calculatePaycheck({ ...base, preTaxHSA: 150 });
      expect(ca.stateTax).toBeCloseTo(calculatePaycheck(base).stateTax, 6);
      const pa = calculatePaycheck({ ...base, state: 'PA', preTax401k: 300 });
      expect(pa.stateTax * 26).toBeCloseTo(2302.5, 2);
    });

    it('leaves voluntary extra withholding out of the effective rate', () => {
      const base = calculatePaycheck(getDefaultInputs());
      const extra = calculatePaycheck({ ...getDefaultInputs(), additionalWithholding: 100 });
      expect(extra.effectiveTaxRate).toBeCloseTo(base.effectiveTaxRate, 6);
      expect(extra.netPay).toBeCloseTo(base.netPay - 100, 6);
    });

    it.each([NaN, -1000])('reads %s in any box as 0', (bad) => {
      const base = getDefaultInputs();
      const result = calculatePaycheck({
        ...base,
        preTax401k: bad,
        preTaxHSA: bad,
        additionalWithholding: bad,
      });
      expect(result).toEqual(calculatePaycheck(base));
      expect(calculatePaycheck({ ...base, grossSalary: bad }).netPay).toBe(0);
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.grossSalary = 0;

      const result = calculatePaycheck(inputs);

      expect(result).toBeDefined();
      expect(typeof result.grossPay).toBe('number');
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.grossSalary = 7500000;

      const result = calculatePaycheck(inputs);

      expect(result).toBeDefined();
      expect(typeof result.grossPay).toBe('number');
      expect(isFinite(result.grossPay)).toBe(true);
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculatePaycheck(inputs);
      const result2 = calculatePaycheck(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
