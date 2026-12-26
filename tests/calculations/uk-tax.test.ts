/**
 * UKTaxCalculator - Figure Pinning Tests
 *
 * These tests pin the numeric behavior of calculateUKTax() as of the
 * 2026/27 tax-year constants in src/components/calculators/UKTaxCalculator/types.ts.
 * They were recomputed against GOV.UK 2026/27 figures during the tax-year
 * refresh (Task D1-D5). If the constants change again, these pins will fail
 * and must be recomputed against the new GOV.UK figures, not blindly updated
 * to whatever the code returns.
 */

import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { calculateUKTax } from '../../src/components/calculators/UKTaxCalculator/calculations';
import { getDefaultInputs } from '../../src/components/calculators/UKTaxCalculator/types';

beforeAll(() => vi.setSystemTime(new Date('2026-12-24T12:00:00')));
afterAll(() => vi.useRealTimers());

describe('UKTaxCalculator', () => {
  describe('calculateUKTax', () => {
    it('below personal allowance: no tax, no NIC (pins PERSONAL_ALLOWANCE=12570 at types.ts, EMPLOYEE_NIC.primaryThreshold=12570 at types.ts)', () => {
      const result = calculateUKTax({
        grossSalary: 10000,
        taxRegion: 'england',
        payFrequency: 'annual',
        studentLoanPlan: 'none',
        pensionRate: 0,
        pensionType: 'relief_at_source',
        blindPersonsAllowance: false,
        taxCodeOverride: '1257L',
      });

      expect(result.personalAllowance).toBe(12570);
      expect(result.taxableIncome).toBe(0);
      expect(result.incomeTax).toBe(0);
      expect(result.nationalInsurance).toBe(0);
      expect(result.takeHomePay).toBe(10000);
      expect(result.effectiveTaxRate).toBe(0);
      expect(result.marginalRate).toBe(0);
      expect(result.taxBands).toEqual([]);
      expect(result.monthly).toBeCloseTo(833.33, 2);
      expect(result.weekly).toBeCloseTo(192.31, 2);
      expect(result.daily).toBeCloseTo(27.4, 2);
    });

    it('basic rate with relief-at-source pension: pins Basic Rate band 20% at types.ts and EMPLOYEE_NIC.mainRate=0.08 at types.ts', () => {
      const result = calculateUKTax({
        grossSalary: 35000,
        taxRegion: 'england',
        payFrequency: 'annual',
        studentLoanPlan: 'none',
        pensionRate: 5,
        pensionType: 'relief_at_source',
        blindPersonsAllowance: false,
        taxCodeOverride: '1257L',
      });

      expect(result.personalAllowance).toBe(12570);
      expect(result.taxableIncome).toBe(22430);
      expect(result.incomeTax).toBe(4486);
      expect(result.nationalInsurance).toBeCloseTo(1794.4, 2);
      // GOV.UK workplace pensions: "you put in £40, your employer puts in £30, you get £10 tax relief",
      // so the worker's 5% includes the relief: 1,750 goes in, 1,400 of it from pay
      expect(result.pensionContribution).toBe(1750);
      expect(result.pensionFromPay).toBe(1400);
      expect(result.pensionReliefToClaim).toBe(0);
      expect(result.totalDeductions).toBeCloseTo(7680.4, 2);
      expect(result.takeHomePay).toBeCloseTo(27319.6, 2);
      expect(result.effectiveTaxRate).toBe(21.9);
      expect(result.marginalRate).toBe(28);
      expect(result.taxBands).toEqual([
        { band: 'Basic Rate', rate: 20, from: 12571, to: 50270, taxableAmount: 22430, tax: 4486 },
      ]);
    });

    it('higher rate crossing into NIC upper rate: pins Higher Rate band 40% at types.ts, EMPLOYEE_NIC.upperEarningsLimit=50270 at types.ts and upperRate=0.02 at types.ts', () => {
      const result = calculateUKTax({
        grossSalary: 60000,
        taxRegion: 'england',
        payFrequency: 'annual',
        studentLoanPlan: 'none',
        pensionRate: 0,
        pensionType: 'relief_at_source',
        blindPersonsAllowance: false,
        taxCodeOverride: '1257L',
      });

      expect(result.taxableIncome).toBe(47430);
      expect(result.incomeTax).toBe(11432);
      expect(result.nationalInsurance).toBeCloseTo(3210.6, 2);
      expect(result.takeHomePay).toBeCloseTo(45357.4, 2);
      expect(result.effectiveTaxRate).toBe(24.4);
      expect(result.marginalRate).toBe(42);
      expect(result.taxBands).toEqual([
        { band: 'Basic Rate', rate: 20, from: 12571, to: 50270, taxableAmount: 37700, tax: 7540 },
        { band: 'Higher Rate', rate: 40, from: 50271, to: 125140, taxableAmount: 9730, tax: 3892 },
      ]);
    });

    it('boundary-exact: gross salary exactly at PA_TAPER_THRESHOLD (types.ts) leaves personal allowance untapered', () => {
      const result = calculateUKTax({
        grossSalary: 100000,
        taxRegion: 'england',
        payFrequency: 'annual',
        studentLoanPlan: 'none',
        pensionRate: 0,
        pensionType: 'relief_at_source',
        blindPersonsAllowance: false,
        taxCodeOverride: '1257L',
      });

      // calculatePersonalAllowance uses a strict `>` comparison against
      // PA_TAPER_THRESHOLD, so at exactly £100,000 no taper is applied.
      expect(result.personalAllowance).toBe(12570);
      expect(result.taxableIncome).toBe(87430);
      expect(result.incomeTax).toBe(27432);
      expect(result.nationalInsurance).toBeCloseTo(4010.6, 2);
      expect(result.takeHomePay).toBeCloseTo(68557.4, 2);
      expect(result.effectiveTaxRate).toBe(31.4);
      // The marginal rate is the rate on the next pound, which is in the taper zone.
      expect(result.marginalRate).toBe(62);
    });

    it('above the £125,140 threshold: personal allowance fully tapered to zero, Additional Rate band engaged (pins PA_FULLY_LOST and Additional Rate 45% at types.ts)', () => {
      const result = calculateUKTax({
        grossSalary: 130000,
        taxRegion: 'england',
        payFrequency: 'annual',
        studentLoanPlan: 'none',
        pensionRate: 0,
        pensionType: 'relief_at_source',
        blindPersonsAllowance: false,
        taxCodeOverride: '1257L',
      });

      expect(result.personalAllowance).toBe(0);
      expect(result.taxableIncome).toBe(130000);
      // GOV.UK 2026/27, income after allowances: basic rate "Up to £37,700", higher "£37,701 to £125,140"
      expect(result.incomeTax).toBe(44703);
      expect(result.nationalInsurance).toBeCloseTo(4610.6, 2);
      expect(result.takeHomePay).toBeCloseTo(80686.4, 2);
      expect(result.effectiveTaxRate).toBe(37.9);
      expect(result.marginalRate).toBe(47);
      expect(result.taxBands).toEqual([
        { band: 'Basic Rate', rate: 20, from: 1, to: 37700, taxableAmount: 37700, tax: 7540 },
        {
          band: 'Higher Rate',
          rate: 40,
          from: 37701,
          to: 125140,
          taxableAmount: 87440,
          tax: 34976,
        },
        {
          band: 'Additional Rate',
          rate: 45,
          from: 125141,
          to: 130000,
          taxableAmount: 4860,
          tax: 2187,
        },
      ]);
    });

    it('Scotland bands: pins SCOTLAND_TAX_BANDS Starter/Basic/Intermediate/Higher/Advanced rates at types.ts', () => {
      const result = calculateUKTax({
        grossSalary: 80000,
        taxRegion: 'scotland',
        payFrequency: 'annual',
        studentLoanPlan: 'none',
        pensionRate: 0,
        pensionType: 'relief_at_source',
        blindPersonsAllowance: false,
        taxCodeOverride: '1257L',
      });

      expect(result.taxableIncome).toBe(67430);
      expect(result.incomeTax).toBeCloseTo(21732.05, 2);
      expect(result.nationalInsurance).toBeCloseTo(3610.6, 2);
      expect(result.takeHomePay).toBeCloseTo(54657.35, 2);
      expect(result.effectiveTaxRate).toBe(31.7);
      expect(result.marginalRate).toBe(47);
      expect(result.taxBands).toEqual([
        {
          band: 'Starter Rate',
          rate: 19,
          from: 12571,
          to: 16537,
          taxableAmount: 3967,
          tax: 753.73,
        },
        { band: 'Basic Rate', rate: 20, from: 16538, to: 29526, taxableAmount: 12989, tax: 2597.8 },
        {
          band: 'Intermediate Rate',
          rate: 21,
          from: 29527,
          to: 43662,
          taxableAmount: 14136,
          tax: 2968.56,
        },
        {
          band: 'Higher Rate',
          rate: 42,
          from: 43663,
          to: 75000,
          taxableAmount: 31338,
          tax: 13161.96,
        },
        {
          band: 'Advanced Rate',
          rate: 45,
          from: 75001,
          to: 125140,
          taxableAmount: 5000,
          tax: 2250,
        },
      ]);
    });

    it('interior of the PA taper band: pins PA_TAPER_RATE=0.5 at types.ts (personal allowance loses £1 per £2 over the threshold)', () => {
      const result = calculateUKTax({
        grossSalary: 110000,
        taxRegion: 'england',
        payFrequency: 'annual',
        studentLoanPlan: 'none',
        pensionRate: 0,
        pensionType: 'relief_at_source',
        blindPersonsAllowance: false,
        taxCodeOverride: '1257L',
      });

      // reduction = floor((110000 - 100000) * 0.5) = 5000; pa = 12570 - 5000 = 7570
      expect(result.personalAllowance).toBe(7570);
      expect(result.taxableIncome).toBe(102430);
      expect(result.incomeTax).toBe(33432);
      expect(result.nationalInsurance).toBeCloseTo(4210.6, 2);
      expect(result.takeHomePay).toBeCloseTo(72357.4, 2);
      expect(result.effectiveTaxRate).toBe(34.2);
      expect(result.marginalRate).toBe(62);
      expect(result.taxBands).toEqual([
        { band: 'Basic Rate', rate: 20, from: 7571, to: 45270, taxableAmount: 37700, tax: 7540 },
        {
          band: 'Higher Rate',
          rate: 40,
          from: 45271,
          to: 125140,
          taxableAmount: 64730,
          tax: 25892,
        },
      ]);
    });

    it('Scotland Top Rate band: pins SCOTLAND_TAX_BANDS Top Rate 48% from 125141 at types.ts', () => {
      const result = calculateUKTax({
        grossSalary: 140000,
        taxRegion: 'scotland',
        payFrequency: 'annual',
        studentLoanPlan: 'none',
        pensionRate: 0,
        pensionType: 'relief_at_source',
        blindPersonsAllowance: false,
        taxCodeOverride: '1257L',
      });

      expect(result.personalAllowance).toBe(0);
      expect(result.incomeTax).toBeCloseTo(54834.35, 2);
      expect(result.nationalInsurance).toBeCloseTo(4810.6, 2);
      expect(result.takeHomePay).toBeCloseTo(80355.05, 2);
      expect(result.marginalRate).toBe(50);
      expect(result.taxBands).toEqual([
        { band: 'Starter Rate', rate: 19, from: 1, to: 3967, taxableAmount: 3967, tax: 753.73 },
        { band: 'Basic Rate', rate: 20, from: 3968, to: 16956, taxableAmount: 12989, tax: 2597.8 },
        {
          band: 'Intermediate Rate',
          rate: 21,
          from: 16957,
          to: 31092,
          taxableAmount: 14136,
          tax: 2968.56,
        },
        {
          band: 'Higher Rate',
          rate: 42,
          from: 31093,
          to: 62430,
          taxableAmount: 31338,
          tax: 13161.96,
        },
        {
          band: 'Advanced Rate',
          rate: 45,
          from: 62431,
          to: 125140,
          taxableAmount: 62710,
          tax: 28219.5,
        },
        { band: 'Top Rate', rate: 48, from: 125141, to: 140000, taxableAmount: 14860, tax: 7132.8 },
      ]);
    });

    it('blind persons allowance: pins BLIND_PERSONS_ALLOWANCE=3250 at types.ts, added on top of PERSONAL_ALLOWANCE', () => {
      const result = calculateUKTax({
        grossSalary: 35000,
        taxRegion: 'england',
        payFrequency: 'annual',
        studentLoanPlan: 'none',
        pensionRate: 0,
        pensionType: 'relief_at_source',
        blindPersonsAllowance: true,
        taxCodeOverride: '1257L',
      });

      // 12570 + 3250 = 15820
      expect(result.personalAllowance).toBe(15820);
      expect(result.taxableIncome).toBe(19180);
      expect(result.incomeTax).toBe(3836);
      expect(result.taxBands).toEqual([
        { band: 'Basic Rate', rate: 20, from: 15821, to: 53520, taxableAmount: 19180, tax: 3836 },
      ]);
    });

    it('student loan plan1: pins STUDENT_LOAN_THRESHOLDS.plan1 (threshold=26900, rate=0.09) at types.ts', () => {
      const result = calculateUKTax({
        grossSalary: 40000,
        taxRegion: 'england',
        payFrequency: 'annual',
        studentLoanPlan: 'plan1',
        pensionRate: 0,
        pensionType: 'relief_at_source',
        blindPersonsAllowance: false,
        taxCodeOverride: '1257L',
      });

      // (40000 - 26900) * 0.09 = 1179
      expect(result.studentLoanRepayment).toBeCloseTo(1179, 2);
      expect(result.postgraduateLoanRepayment).toBe(0);
      expect(result.marginalRate).toBe(37);
    });

    it('student loan plan2: pins STUDENT_LOAN_THRESHOLDS.plan2 (threshold=29385, rate=0.09) at types.ts', () => {
      const result = calculateUKTax({
        grossSalary: 40000,
        taxRegion: 'england',
        payFrequency: 'annual',
        studentLoanPlan: 'plan2',
        pensionRate: 0,
        pensionType: 'relief_at_source',
        blindPersonsAllowance: false,
        taxCodeOverride: '1257L',
      });

      // (40000 - 29385) * 0.09 = 955.35
      expect(result.studentLoanRepayment).toBeCloseTo(955.35, 2);
      expect(result.marginalRate).toBe(37);
    });

    it('student loan plan4: pins STUDENT_LOAN_THRESHOLDS.plan4 (threshold=33795, rate=0.09) at types.ts', () => {
      const result = calculateUKTax({
        grossSalary: 40000,
        taxRegion: 'england',
        payFrequency: 'annual',
        studentLoanPlan: 'plan4',
        pensionRate: 0,
        pensionType: 'relief_at_source',
        blindPersonsAllowance: false,
        taxCodeOverride: '1257L',
      });

      // (40000 - 33795) * 0.09 = 558.45
      expect(result.studentLoanRepayment).toBeCloseTo(558.45, 2);
      expect(result.marginalRate).toBe(37);
    });

    it('student loan plan5: pins STUDENT_LOAN_THRESHOLDS.plan5 (threshold=25000, rate=0.09) at types.ts', () => {
      const result = calculateUKTax({
        grossSalary: 40000,
        taxRegion: 'england',
        payFrequency: 'annual',
        studentLoanPlan: 'plan5',
        pensionRate: 0,
        pensionType: 'relief_at_source',
        blindPersonsAllowance: false,
        taxCodeOverride: '1257L',
      });

      // (40000 - 25000) * 0.09 = 1350
      expect(result.studentLoanRepayment).toBe(1350);
      expect(result.marginalRate).toBe(37);
    });

    it('postgraduate loan: pins STUDENT_LOAN_THRESHOLDS.postgraduate (threshold=21000, rate=0.06) at types.ts', () => {
      const result = calculateUKTax({
        grossSalary: 40000,
        taxRegion: 'england',
        payFrequency: 'annual',
        studentLoanPlan: 'postgraduate',
        pensionRate: 0,
        pensionType: 'relief_at_source',
        blindPersonsAllowance: false,
        taxCodeOverride: '1257L',
      });

      // studentLoanRepayment short-circuits to 0 for the postgraduate plan
      // (calculateStudentLoan), the actual repayment comes via
      // calculatePostgraduateLoan: (40000 - 21000) * 0.06 = 1140
      expect(result.studentLoanRepayment).toBe(0);
      expect(result.postgraduateLoanRepayment).toBe(1140);
      expect(result.marginalRate).toBe(34);
    });

    // GOV.UK "Income Tax rates and allowances": bands are "income after allowances", so they keep their width
    it.each([
      [110000, 'england', '1257L', false, 33432],
      [125140, 'england', '1257L', false, 42516],
      [125140, 'scotland', '1257L', false, 47701.55],
      [60000, 'england', '0T', false, 16460],
      [60000, 'england', '1257L', true, 10132],
      // Income Tax Act 2007 s.35 reduces the personal allowance only, never the blind person's allowance
      [130000, 'england', '1257L', true, 43240.5],
    ] as const)(
      'tax on %i in %s with code %s, blind %s, is %d',
      (gross, region, code, blind, tax) => {
        const result = calculateUKTax({
          ...getDefaultInputs(),
          grossSalary: gross,
          taxRegion: region,
          taxCodeOverride: code,
          blindPersonsAllowance: blind,
          pensionRate: 0,
        });
        expect(result.incomeTax).toBeCloseTo(tax, 2);
      }
    );

    // Relief above the provider's 20%: GOV.UK gives 20% more at 40%, and 1% / 22% more on Scottish 21% / 42%
    it.each([
      [60000, 'england', 5, 600],
      [110000, 'england', 10, 4200], // 11,000 x 20%, plus 5,000 of allowance back x 40%
      [50000, 'scotland', 5, 550],
      [44000, 'scotland', 5, 92.98], // 338 of the 2,200 at 42%, 1,862 at 21%
      [35000, 'england', 5, 0],
    ] as const)(
      'relief at source on %i in %s at %i percent leaves %d to claim',
      (gross, region, rate, claim) => {
        const result = calculateUKTax({
          ...getDefaultInputs(),
          grossSalary: gross,
          taxRegion: region,
          pensionRate: rate,
        });
        expect(result.pensionReliefToClaim).toBeCloseTo(claim, 2);
      }
    );

    // GOV.UK: £60,000, less £1 for every £2 of adjusted income over £260,000, but "will not be reduced if
    // your threshold income ... is £200,000 or less"; that income is after relief at source payments
    it.each([
      [150000, 'relief_at_source', 40, 60000],
      [300000, 'relief_at_source', 20, 40000],
      [300000, 'relief_at_source', 40, 60000], // threshold income 180,000
      [300000, 'salary_sacrifice', 40, 40000],
      [400000, 'salary_sacrifice', 5, 10000],
    ] as const)('salary %i with %s at %i percent has an annual allowance of %i', (gross, type, rate, allowance) => {
      const result = calculateUKTax({
        ...getDefaultInputs(),
        grossSalary: gross,
        pensionType: type,
        pensionRate: rate,
      });
      expect(result.pensionAnnualAllowance).toBe(allowance);
    });

    // GOV.UK: "6% of your income over the Postgraduate Loan threshold ... and 9% ... for any other plan types"
    it.each([
      ['salary_sacrifice', 'plan2', false, 595.35, 0], // 36,000 after sacrifice, less 29,385, x 9%
      ['salary_sacrifice', 'postgraduate', false, 0, 900], // 36,000 less 21,000, x 6%
      ['relief_at_source', 'plan2', false, 955.35, 0],
      ['relief_at_source', 'plan2', true, 955.35, 1140],
      ['relief_at_source', 'postgraduate', true, 0, 1140],
      ['relief_at_source', 'none', true, 0, 0],
    ] as const)(
      'loans on 40,000 with a 10 percent %s, %s, also postgraduate %s: %d and %d',
      (pensionType, plan, both, undergraduate, postgraduate) => {
        const result = calculateUKTax({
          ...getDefaultInputs(),
          grossSalary: 40000,
          pensionRate: 10,
          pensionType,
          studentLoanPlan: plan,
          alsoPostgraduateLoan: both,
        });
        expect(result.studentLoanRepayment).toBeCloseTo(undergraduate, 2);
        expect(result.postgraduateLoanRepayment).toBeCloseTo(postgraduate, 2);
      }
    );

    // GOV.UK "What your tax code means": S = Scotland, C = Wales, M1 / W1 / X = emergency,
    // SBR = basic rate in Scotland, SD0 to SD3 = intermediate, higher, advanced, top; K adds to taxable pay
    it.each([
      ['S1257L', 'scotland', 110000, 37482.05], // the taper applies, as with 1257L
      ['C1257L', 'england', 110000, 33432],
      // "S: Your income or pension is taxed using the rates in Scotland", so the letter wins over the button
      ['S1257L', 'england', 50000, 8982.05],
      ['C1257L', 'scotland', 50000, 7486],
      ['1257L M1', 'england', 110000, 33432],
      ['1257L X', 'england', 35000, 4486],
      ['BR W1', 'england', 15000, 3000],
      ['SBR', 'scotland', 15000, 3000],
      ['SD0', 'scotland', 10000, 2100],
      ['SD1', 'scotland', 10000, 4200],
      ['SD2', 'scotland', 10000, 4500],
      ['SD3', 'scotland', 10000, 4800],
      ['S0T', 'scotland', 3967, 753.73],
      ['K475', 'england', 35000, 8360], // 39,750 taxed: 7,540 + 2,050 x 40%
      ['SK100', 'scotland', 2000, 570], // 3,000 x 19%
      ['K2000', 'england', 5000, 2500], // "cannot take more than half of your pre-tax wages"
    ] as const)('code %s in %s on %i gives tax of %d', (code, region, gross, tax) => {
      const result = calculateUKTax({
        ...getDefaultInputs(),
        grossSalary: gross,
        taxRegion: region,
        taxCodeOverride: code,
        pensionRate: 0,
      });
      expect(result.incomeTax).toBeCloseTo(tax, 2);
      expect(result.taxCodeKnown).toBe(true);
    });

    it.each(['', 'HELLO', 'L1257', '-100L'])(
      'code "%s" is flagged and read as 1257L, taper included',
      (code) => {
        const result = calculateUKTax({
          ...getDefaultInputs(),
          grossSalary: 110000,
          taxCodeOverride: code,
          pensionRate: 0,
        });
        expect(result.taxCodeKnown).toBe(false);
        expect(result.incomeTax).toBe(33432);
      }
    );

    it.each([
      // The next pound at a limit is in the band above it
      [12570, {}, 28],
      [50270, {}, 42],
      [125140, {}, 47],
      [125139, {}, 62],
      [99999, {}, 42],
      [110000, { taxRegion: 'scotland' }, 69.5], // 45% x 1.5 + 2%
      [43662, { taxRegion: 'scotland' }, 50],
      // Taxed pay is what is left after salary sacrifice
      [105000, { pensionRate: 10, pensionType: 'salary_sacrifice' }, 42],
      [52000, { pensionRate: 5, pensionType: 'salary_sacrifice' }, 28],
      // Relief at source brings adjusted net income to 99,000
      [110000, { pensionRate: 10 }, 42],
      // Finance Act 2004 s.192(4): the band limits rise by the 2,600, 6,500 and 5,000 paid in
      [52000, { pensionRate: 5 }, 22],
      [130000, { pensionRate: 5 }, 62],
      [50000, { taxRegion: 'scotland', pensionRate: 10 }, 50],
      [48000, { taxRegion: 'scotland', pensionRate: 10 }, 29],
      [10000, { taxCodeOverride: 'BR' }, 20],
      [20000, { taxCodeOverride: 'D0' }, 48],
      [35000, { taxCodeOverride: 'NT' }, 8],
      [10000, { taxCodeOverride: '0T' }, 20],
      [14000, { blindPersonsAllowance: true }, 8],
      [29385, { studentLoanPlan: 'plan2', alsoPostgraduateLoan: true }, 43],
      [0, {}, 0],
    ] as const)('the next pound on %i with %o costs %d percent', (gross, options, rate) => {
      const result = calculateUKTax({
        ...getDefaultInputs(),
        pensionRate: 0,
        grossSalary: gross,
        ...options,
      });
      expect(result.marginalRate).toBe(rate);
    });

    it('a high rate from two loans above 125,140 is not called the allowance taper', () => {
      const result = calculateUKTax({
        ...getDefaultInputs(),
        pensionRate: 0,
        grossSalary: 130000,
        studentLoanPlan: 'plan2',
        alsoPostgraduateLoan: true,
      });
      expect(result.marginalRate).toBe(62);
      expect(result.inAllowanceTaper).toBe(false);
    });
  });

  describe('edge values', () => {
    it.each([
      ['empty salary', { grossSalary: NaN }, 0],
      ['zero salary', { grossSalary: 0 }, 0],
      ['negative salary', { grossSalary: -5000 }, 0],
      ['empty pension', { grossSalary: 12570, pensionRate: NaN }, 12570],
      ['negative pension', { grossSalary: 12570, pensionRate: -5 }, 12570],
      ['pension above the whole salary', { grossSalary: 12570, pensionRate: 150 }, 0],
      // 0.53 of each pound above 125,140 plus take-home of 78,111 there, by hand
      ['very large salary', { grossSalary: 1e9 }, 530011787],
    ])('%s gives a sane take-home', (_name, change, takeHome) => {
      const result = calculateUKTax({
        ...getDefaultInputs(),
        pensionRate: 0,
        pensionType: 'salary_sacrifice',
        ...change,
      });

      expect(result.takeHomePay).toBeCloseTo(takeHome, -1);
      const numbers = Object.values(result).filter((value) => typeof value === 'number');
      expect(numbers.every((value) => Number.isFinite(value) && value >= 0)).toBe(true);
    });
  });
});
