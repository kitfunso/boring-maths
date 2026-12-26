/** US tools switch to the 2027 tables on 1 January 2027. Sums by hand from Rev. Proc. 2026-35 and Notice 2026-66. */

import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  employeeFica,
  federalIncomeTax,
  priorYearLastPayment,
  qbiDeduction,
  selfEmploymentTax,
} from '../../src/lib/us-tax';
import { calculatePaycheck } from '../../src/components/calculators/USPaycheckCalculator/calculations';
import { getDefaultInputs as paycheckDefaults } from '../../src/components/calculators/USPaycheckCalculator/types';
import { STATE_TAX } from '../../src/components/calculators/USPaycheckCalculator/stateTaxByYear';
import { calculateHSA } from '../../src/components/calculators/HSACalculator/calculations';
import { getDefaultInputs as hsaDefaults } from '../../src/components/calculators/HSACalculator/types';
import {
  calculate401k,
  employeeLimit,
} from '../../src/components/calculators/401kCalculator/calculations';
import { getDefaultInputs as defaults401k } from '../../src/components/calculators/401kCalculator/types';
import { calculateQuarterlyTax } from '../../src/components/calculators/USQuarterlyTaxCalculator/calculations';
import { getDefaultInputs as quarterlyDefaults } from '../../src/components/calculators/USQuarterlyTaxCalculator/types';
import { calculateSelfEmploymentTax } from '../../src/components/calculators/USSelfEmploymentTaxCalculator/calculations';
import { getDefaultInputs as seDefaults } from '../../src/components/calculators/USSelfEmploymentTaxCalculator/types';
import { calculateCapitalGainsTax } from '../../src/components/calculators/USCapitalGainsTaxCalculator/calculations';
import { getDefaultInputs as gainsDefaults } from '../../src/components/calculators/USCapitalGainsTaxCalculator/types';
import { calculateUSTaxBracket } from '../../src/components/calculators/USTaxBracketCalculator/calculations';
import { getDefaultInputs as bracketDefaults } from '../../src/components/calculators/USTaxBracketCalculator/types';
import { calculateW2To1099 } from '../../src/components/calculators/W2To1099Calculator/calculations';
import { getDefaultInputs as w2Defaults } from '../../src/components/calculators/W2To1099Calculator/types';
import { calculateOvertime } from '../../src/components/calculators/OvertimeCalculator/calculations';
import { getDefaultInputs as overtimeDefaults } from '../../src/components/calculators/OvertimeCalculator/types';
import {
  calculateRentAffordability,
  taxAssumption,
} from '../../src/components/calculators/RentAffordabilityCalculator/calculations';
import { getDefaultInputs as rentDefaults } from '../../src/components/calculators/RentAffordabilityCalculator/types';
import { calculateEmployeeCost } from '../../src/components/calculators/EmployeeCost/calculations';
import { getDefaultInputs as employeeCostDefaults } from '../../src/components/calculators/EmployeeCost/types';
import { calculateComparison_main } from '../../src/components/calculators/ContractorVsEmployeeCalculator/calculations';
import { getDefaultInputs as contractorDefaults } from '../../src/components/calculators/ContractorVsEmployeeCalculator/types';

afterEach(() => vi.useRealTimers());
const clock = (day: string) => vi.setSystemTime(new Date(`${day}T12:00:00`));

const DAYS = [
  ['2026-12-31', 2026],
  ['2027-01-01', 2027],
  ['2027-04-05', 2027],
  ['2027-04-06', 2027],
] as const;

// Each tool with no year given must equal the same tool told the year, and the two years must differ
const TOOLS: Record<string, (year?: 2026 | 2027) => unknown> = {
  paycheck: (y) => calculatePaycheck({ ...paycheckDefaults(), state: 'TX' }, y).federalTax,
  'paycheck state tax': (y) =>
    calculatePaycheck({ ...paycheckDefaults(), state: 'CO' }, y).stateTax,
  HSA: (y) => calculateHSA(hsaDefaults(), y).totalLimit,
  '401(k)': (y) =>
    calculate401k({ ...defaults401k(), annualSalary: 400000 }, y).yearlyBreakdown[0]
      .yourContribution,
  'quarterly tax': (y) => calculateQuarterlyTax(quarterlyDefaults(), y).quarterPayments,
  'self-employment tax': (y) => calculateSelfEmploymentTax(seDefaults(), y).federalIncomeTax,
  'capital gains': (y) =>
    calculateCapitalGainsTax(
      { ...gainsDefaults(), otherIncome: 60000, salePrice: 30000, holdingPeriodMonths: 24 },
      y
    ).capitalGainsTax,
  'W-2 to 1099': (y) =>
    calculateW2To1099({ ...w2Defaults(), inputMode: 'salary', w2AnnualSalary: 200000 }, y)
      .employerFicaLoss,
  overtime: (y) =>
    calculateOvertime({ ...overtimeDefaults(), currentAnnualIncome: 64000 }, y).totalOTTax,
  'rent affordability': (y) => calculateRentAffordability(rentDefaults(), y).effectiveIncome,
  'employee cost': (y) =>
    calculateEmployeeCost({ ...employeeCostDefaults(), annualSalary: 250000 }, y).totalAnnualCost,
  'contractor vs employee': (y) =>
    calculateComparison_main(contractorDefaults('USD'), y).employee.incomeTax,
  'contractor vs employee, Ireland': (y) =>
    calculateComparison_main({ ...contractorDefaults('EUR'), euCountry: 'IE' }, y).employee
      .incomeTax,
};

describe.each(DAYS)('on %s', (day, year) => {
  it.each(Object.entries(TOOLS))('%s uses the table of the year', (_name, run) => {
    clock(day);
    expect(run()).toEqual(run(year));
    expect(run(2026)).not.toEqual(run(2027));
  });

  it('the tax bracket tool opens on the year and still shows the others', () => {
    clock(day);
    expect(bracketDefaults().taxYear).toBe(year);
    const at = (taxYear: 2025 | 2026 | 2027) =>
      calculateUSTaxBracket({ ...bracketDefaults(), taxYear }).standardDeduction;
    expect([at(2025), at(2026), at(2027)]).toEqual([15750, 16100, 16600]);
  });

  it('the rent tool names the year of its tax estimate', () => {
    clock(day);
    expect(taxAssumption('GBP')).toContain(day === '2027-04-06' ? '2027/28' : '2026/27');
    expect(taxAssumption('USD')).toContain(`${year} standard deduction`);
  });
});

describe('2027 tables, sums by hand', () => {
  it('federal income tax follows the printed sums', () => {
    // "$5,987.00 plus 22% of the excess over $52,025": 5,987 + 22% x 47,975
    expect(federalIncomeTax(100000, 'single', 2027)).toBeCloseTo(16541.5, 6);
    // head of household, over 208,300: "$40,480.00 plus 32% of the excess over $208,300"
    expect(federalIncomeTax(208300, 'head_of_household', 2027)).toBeCloseTo(40480, 6);
    // joint: 10% x 25,600 + 12% x 78,450
    expect(federalIncomeTax(104050, 'married_jointly', 2027)).toBeCloseTo(11974, 6);
  });

  it('Social Security stops at $192,300', () => {
    // 192,300 x 6.2% + 200,000 x 1.45%
    expect(employeeFica(200000, 'single', 0, 2027)).toBeCloseTo(14822.6, 6);
    // 250,000 x 0.9235 = 230,875; 12.4% on 192,300, 2.9% on all, 0.9% above 200,000
    expect(selfEmploymentTax(250000, 0, 'single', 0, 2027).total).toBeCloseTo(
      23845.2 + 6695.375 + 277.875,
      6
    );
  });

  it('the QBI deduction phases out from $208,300 to $283,300, with a $415 minimum', () => {
    // halfway: 245,800; 20% x 200,000 x 0.5
    expect(qbiDeduction(200000, 245800, 'single', 2027)).toBeCloseTo(20000, 6);
    expect(qbiDeduction(300000, 300000, 'single', 2027)).toBe(415);
    expect(qbiDeduction(1000, 50000, 'single', 2027)).toBeCloseTo(200, 6);
  });

  it('long-term gains are free up to $51,050 of taxable income', () => {
    // 60,000 - 16,600 = 43,400; 51,050 - 43,400 = 7,650 at 0%, 12,350 at 15%
    const r = calculateCapitalGainsTax(
      {
        ...gainsDefaults(),
        purchasePrice: 10000,
        salePrice: 30000,
        otherIncome: 60000,
        holdingPeriodMonths: 24,
      },
      2027
    );
    expect(r.capitalGainsTax).toBe(1853);
  });

  it('401(k), HSA and plan limits are the 2027 ones', () => {
    // 25,500; + 8,500; + 11,750
    expect([49, 50, 60, 64].map((age) => employeeLimit(age, 2027))).toEqual([
      25500, 34000, 37250, 34000,
    ]);
    expect(
      calculateHSA({ ...hsaDefaults(), coverageType: 'family', age: 55 }, 2027).totalLimit
    ).toBe(10000);
  });

  it('a $75,000 single paycheck', () => {
    // 75,000 - 16,600 = 58,400; 5,987 + 22% x 6,375
    const r = calculatePaycheck(
      { ...paycheckDefaults(), payFrequency: 'annually', state: 'TX' },
      2027
    );
    expect(r.federalTax).toBeCloseTo(7389.5, 6);
  });

  it('keeps the January payment for the year before in sight', () => {
    expect(priorYearLastPayment(2027)).toBe('January 15, 2027');
    expect(priorYearLastPayment(2026)).toBeUndefined();
  });
});

// $75,000, single, no 401(k) or HSA: [income tax, payroll], each sum by hand from the state's page
const STATE_SUMS: Record<string, [number, number]> = {
  AK: [0, 284.5], // 0.5% x 56,900
  AZ: [1472.5, 0], // 2.5% x 58,900
  CA: [2665.12, 1050], // 2026 schedule on 69,100, less 158; 1.4%
  CO: [2327.8, 322.5], // 925 + 4.2% x 33,400; 0.43%
  CT: [3475, 375], // 200 + 1,800 + 5.5% x 25,000 + 100 of 2% rate add-back; 0.5%
  DC: [3500, 0], // 400 + 1,800 + 6.5% x 20,000
  DE: [3609, 300], // 2,943.50 + 5.55% and 6.6% parts, less 110
  HI: [3431.23, 375], // 2,145.60 + 7.2% x 17,856; 0.5%
  ID: [2685.22, 0], // 5.3% x (58,400 - 4,811) - 155
  IL: [3562.76, 0], // 4.95% x 71,975
  IN: [2146, 0], // 2.9% x 74,000
  IA: [2179.2, 0], // 3.8% x 58,400 - 40
  KY: [2503.55, 0], // 3.5% x 71,530
  ME: [3305.75, 375], // 5.8% x 28,250 + 6.75% x 24,700; 0.5%
  MD: [3191.75, 337.5], // 90 + 4.75% x 65,300; 0.45%
  MA: [3430, 345], // 5% x 68,600; 0.46%
  MI: [2928.25, 0], // 4.25% x 68,900
  MN: [3526.95, 330], // 5.35% x 34,390 + 6.8% x 24,810; 0.44%
  MS: [2126.25, 0], // 3.75% x 56,700
  MO: [2506.18, 0], // 271.44 + 4.7% x 47,547.58, after 15% of the federal tax
  MT: [2744.8, 0], // 4.7% x 58,400
  NE: [2280.84, 0], // 1,476.31 + 3.99% x 24,700 - 181
  NJ: [2596, 557.2], // 74,000 x 5.525% - 1,492.50; 197.20 + 360
  NM: [2335.8, 0], // 82.50 + 352 + 731 + 4.7% x 24,900
  NY: [3386, 370.2], // 572 + 5.3% x 53,100, less rounding; 31.20 + 0.452%
  NC: [2172.53, 0], // 3.49% x 62,250
  ND: [172.09, 0], // 1.95% x (58,400 - 49,575)
  OR: [5052.42, 525], // 223.25 + 475.88 + 8.75% x 52,860.50 - 272; 0.7%
  RI: [2176.88, 900], // 3.75% x 58,050; 1.2%
  UT: [3073.45, 0], // 3,337.50 less a credit of 996 - 1.3% x 56,304
  VT: [2372.5, 82.5], // 1,755.40 + 6.6% x 9,350; 0.11%
  VA: [3472.53, 0], // 720 + 5.75% x 47,870
  WA: [0, 1071.3], // 0.8484% + 0.58%
};

describe('2027 state tables, $75,000 single', () => {
  it.each(Object.entries(STATE_SUMS))('%s', (state, [incomeTax, payroll]) => {
    const r = calculatePaycheck({ ...paycheckDefaults(), payFrequency: 'annually', state }, 2027);
    expect(Math.abs(r.stateTax - incomeTax)).toBeLessThan(0.02);
    expect(r.statePayroll).toBeCloseTo(payroll, 2);
  });

  // Deductions, exemptions and low bands taken back at high income, with the 2027 limits
  it.each([
    ['CO', 'single', 1200000, 76641], // 59,925 at 1,000,000 + 8.4% x 199,000; 1,000 of deduction left
    ['IL', 'married', 600000, 29700], // no exemption
    ['ME', 'single', 150000, 9318.46], // 6,728.53 of 16,600 left, plus 5,450
    ['ME', 'single', 400000, 27825.74], // 3,335.40 of the exemption left
    ['MN', 'single', 300000, 22254.76], // 15,800 less 3% x 47,650
    ['RI', 'single', 300000, 14532.32], // four steps of 7,700 begun: 3,390 left
    ['NY', 'single', 150000, 8149.06], // 7,667.75 + 84.7% of 568.25
    ['NY', 'married', 300000, 16469.85], // 15,328.85 + 333 + 808
    ['NY', 'head', 1000000, 67732.28], // 64,118.28 + 787 + 2,827
  ] as const)('%s, %s, %d', (state, filingStatus, grossSalary, tax) => {
    const pay = { ...paycheckDefaults(), payFrequency: 'annually' as const };
    const r = calculatePaycheck({ ...pay, state, filingStatus, grossSalary }, 2027);
    expect(r.stateTax).toBeCloseTo(tax, 1);
  });

  it('covers the same states in both years', () => {
    expect(Object.keys(STATE_TAX[2027]).sort()).toEqual(Object.keys(STATE_TAX[2026]).sort());
  });

  it.each(Object.keys(STATE_TAX[2027]))('%s: tax never falls as pay rises', (state) => {
    let last = 0;
    for (let grossSalary = 10000; grossSalary <= 1200000; grossSalary += 10000) {
      const { stateTax } = calculatePaycheck(
        { ...paycheckDefaults(), payFrequency: 'annually', state, grossSalary },
        2027
      );
      expect(stateTax).toBeGreaterThanOrEqual(last - 0.01);
      last = stateTax;
    }
  });
});

// 2026 rows that held an older or a federal amount; sums by hand from each state's 2026 page
describe('2026 state rows', () => {
  it.each([
    ['VT', 75000, 2426.13], // 1,700.13 + 6.6% x 11,000
    ['DC', 75000, 3500], // 400 + 1,800 + 6.5% x 20,000
    ['MD', 75000, 3196.5], // 90 + 4.75% x 65,400
    ['ME', 1600000, 125880.3], // no exemption left: 1,589.20 + 2,527.88 + 66,863.23 + 9.15% x 600,000
  ])('%s', (state, grossSalary, tax) => {
    const r = calculatePaycheck(
      { ...paycheckDefaults(), payFrequency: 'annually', state, grossSalary },
      2026
    );
    expect(r.stateTax).toBeCloseTo(tax, 1);
  });
});
