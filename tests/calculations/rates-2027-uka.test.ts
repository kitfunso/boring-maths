/** Each UK income and savings tool moves to its 2027/28 table on 6 April 2027, not before. */

import { act, cleanup, fireEvent, render } from '@testing-library/preact';
import { h, type ComponentType } from 'preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import InheritanceTaxCalculator from '../../src/components/calculators/InheritanceTaxCalculator/InheritanceTaxCalculator';
import { IHT_RATES } from '../../src/components/calculators/InheritanceTaxCalculator/calculations';
import UK100kTaxTrapCalculator from '../../src/components/calculators/UK100kTaxTrapCalculator/UK100kTaxTrapCalculator';
import { calculateUK100kTax } from '../../src/components/calculators/UK100kTaxTrapCalculator/calculations';
import UKCapitalGainsTaxCalculator from '../../src/components/calculators/UKCapitalGainsTaxCalculator/UKCapitalGainsTaxCalculator';
import { CGT_RATES } from '../../src/components/calculators/UKCapitalGainsTaxCalculator/calculations';
import UKDividendTaxCalculator from '../../src/components/calculators/UKDividendTaxCalculator/UKDividendTaxCalculator';
import { calculateDividendTaxResult } from '../../src/components/calculators/UKDividendTaxCalculator/calculations';
import { DIVIDEND_RATES } from '../../src/components/calculators/UKDividendTaxCalculator/types';
import UKPensionCalculator from '../../src/components/calculators/UKPensionCalculator/UKPensionCalculator';
import { PENSION_CONSTANTS } from '../../src/components/calculators/UKPensionCalculator/types';
import UKSalarySacrificeCalculator from '../../src/components/calculators/UKSalarySacrificeCalculator/UKSalarySacrificeCalculator';
import { calculateSalarySacrifice } from '../../src/components/calculators/UKSalarySacrificeCalculator/calculations';
import { SACRIFICE_TYPES } from '../../src/components/calculators/UKSalarySacrificeCalculator/types';
import UKStudentLoanCalculator from '../../src/components/calculators/UKStudentLoanCalculator/UKStudentLoanCalculator';
import { calculateStudentLoan } from '../../src/components/calculators/UKStudentLoanCalculator/calculations';
import {
  getDefaultInputs as loanInputs,
  getLoanThreshold,
  type LoanPlan,
} from '../../src/components/calculators/UKStudentLoanCalculator/types';
import UKTaxCalculator from '../../src/components/calculators/UKTaxCalculator/UKTaxCalculator';
import { calculateUKTax } from '../../src/components/calculators/UKTaxCalculator/calculations';
import {
  getDefaultInputs as taxInputs,
  UK_TAX_RATES,
} from '../../src/components/calculators/UKTaxCalculator/types';
import { RATE_YEARS, type RateYear } from '../../src/lib/rateYear';

const setDay = (day: string) => vi.setSystemTime(new Date(`${day}T12:00:00`));

beforeEach(() => globalThis.localStorage.clear());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const DAYS: [string, RateYear][] = [
  ['2026-12-31', 2026],
  ['2027-01-01', 2026],
  ['2027-04-05', 2026],
  ['2027-04-06', 2027],
];

const scot = { ...taxInputs(), grossSalary: 30000, pensionRate: 0, taxRegion: 'scotland' as const };
const loan = (loanPlan: LoanPlan) => ({ ...loanInputs(), loanPlan, annualSalary: 35000 });

const trapInputs = (grossSalary: number, taxRegion: 'england' | 'scotland') => ({
  grossSalary,
  taxRegion,
  bonusIncome: 0,
  currentPensionPercent: 0,
  studentLoanPlan: 'none' as const,
});

// £30,000 in Scotland. 2026/27: 3,967 x 19% + 12,989 x 20% + 474 x 21% = 753.73 + 2,597.80 + 99.54
// 2027/28: 4,106 x 19% + 13,324 x 20% = 780.14 + 2,664.80
const SCOTTISH_TAX = { 2026: 3451.07, 2027: 3444.94 };

describe.each(DAYS)('on %s the default table is %i', (day, year) => {
  beforeEach(() => setDay(day));

  it('UK tax, 100k and dividend tools use that year of Scottish bands', () => {
    expect(calculateUKTax(scot).incomeTax).toBeCloseTo(SCOTTISH_TAX[year], 2);
    const trap = calculateUK100kTax(trapInputs(30000, 'scotland'));
    expect(trap.incomeTax).toBe(Math.round(SCOTTISH_TAX[year]));
    const dividend = { salaryIncome: 30000, dividendIncome: 0, taxRegion: 'scotland' as const };
    expect(calculateDividendTaxResult(dividend).incomeTaxOnSalary).toBeCloseTo(
      SCOTTISH_TAX[year],
      2
    );
  });

  it('salary sacrifice uses that year of Scottish bands', () => {
    const result = calculateSalarySacrifice({
      grossSalary: 30000,
      sacrificeAmount: 1000,
      sacrificeType: 'pension',
      taxRegion: 'scotland',
    });
    expect(result.incomeTaxBefore).toBeCloseTo(SCOTTISH_TAX[year], 2);
  });

  it('student loan uses that year of thresholds', () => {
    // Plan 1 on £35,000: 9% of 8,100, then 9% of 6,995
    const plan1 = { 2026: 729, 2027: 629.55 };
    expect(calculateStudentLoan(loan('plan1')).annualRepayment).toBeCloseTo(plan1[year], 2);
  });

  it.each<[string, ComponentType]>([
    ['UK tax', UKTaxCalculator],
    ['100k', UK100kTaxTrapCalculator],
    ['salary sacrifice', UKSalarySacrificeCalculator],
    ['dividend', UKDividendTaxCalculator],
    ['pension', UKPensionCalculator],
    ['student loan', UKStudentLoanCalculator],
    ['capital gains', UKCapitalGainsTaxCalculator],
    ['inheritance tax', InheritanceTaxCalculator],
  ])('%s shows that tax year and not the other', (_name, Tool) => {
    const { container } = render(h(Tool, {}));
    const [shown, other] = year === 2026 ? ['2026/27', '2027/28'] : ['2027/28', '2026/27'];
    expect(container.textContent).toContain(shown);
    expect(container.textContent).not.toContain(other);
  });
});

describe('2027/28 worked examples', () => {
  it("adds the Blind Person's Allowance of £3,370", () => {
    const inputs = {
      ...taxInputs(),
      grossSalary: 30000,
      pensionRate: 0,
      blindPersonsAllowance: true,
    };
    // 30,000 - 12,570 - 3,370 = 14,060 at 20%
    expect(calculateUKTax(inputs, 2027).incomeTax).toBeCloseTo(2812, 2);
    // 30,000 - 12,570 - 3,250 = 14,180 at 20%
    expect(calculateUKTax(inputs, 2026).incomeTax).toBeCloseTo(2836, 2);
  });

  it('takes Plan 5 from £26,025', () => {
    // 35,000 - 26,025 = 8,975 at 9%
    expect(calculateStudentLoan(loan('plan5'), 2027).annualRepayment).toBeCloseTo(807.75, 2);
  });

  it('pays a full State Pension of £250.70 x 52', () => {
    expect(PENSION_CONSTANTS[2027].statePensionFull).toBe(13036);
    expect(PENSION_CONSTANTS[2026].statePensionFull).toBe(12548);
  });

  it('sets the Lower Earnings Limit at 52 weeks of £129, then £133', () => {
    expect(UK_TAX_RATES[2026].nic.lowerEarningsLimit).toBe(129 * 52);
    expect(UK_TAX_RATES[2027].nic.lowerEarningsLimit).toBe(133 * 52);
  });

  it('taxes an electric company car at 4%, then 5%', () => {
    expect(SACRIFICE_TYPES[2026].ev.description).toContain('it is 4% of the list price in 2026/27');
    expect(SACRIFICE_TYPES[2027].ev.description).toContain('it is 5% of the list price in 2027/28');
  });

  it('keeps the dividend, capital gains and inheritance tax rates that Budget 2026 left alone', () => {
    expect(DIVIDEND_RATES[2027]).toEqual({
      allowance: 500,
      basicRate: 0.1075,
      higherRate: 0.3575,
      additionalRate: 0.3935,
    });
    expect(CGT_RATES[2027]).toEqual(CGT_RATES[2026]);
    expect(IHT_RATES[2027]).toEqual(IHT_RATES[2026]);
  });
});

describe('Plan 4, not published for 2027/28', () => {
  it('keeps £33,795', () => {
    expect(getLoanThreshold('plan4', 2026)).toEqual({ threshold: 33795, rate: 0.09 });
    expect(getLoanThreshold('plan4', 2027).threshold).toBe(33795);
  });

  it.each<[string, ComponentType]>([
    ['UK tax', UKTaxCalculator],
    ['100k', UK100kTaxTrapCalculator],
    ['student loan', UKStudentLoanCalculator],
  ])('%s says so on the screen from 6 April 2027 only', (_name, Tool) => {
    const textOn = (day: string) => {
      setDay(day);
      const { container, getByRole } = render(h(Tool, {}));
      const select = [...container.getElementsByTagName('select')].find((s) =>
        [...s.options].some((option) => option.value === 'plan4')
      );
      act(() => {
        if (!select) return void fireEvent.click(getByRole('radio', { name: /Plan 4/ }));
        select.value = 'plan4';
        fireEvent(select, new globalThis.Event('change', { bubbles: true }));
      });
      const text = container.textContent;
      cleanup();
      return text;
    };
    const note = 'Plan 4: 2026/27 threshold, the 2027/28 one is not in yet.';
    expect(textOn('2027-04-05')).not.toContain(note);
    expect(textOn('2027-04-06')).toContain(note);
  });
});

describe('the tools that share the bands give one income tax', () => {
  const salaries = [12570, 16600, 30000, 45000, 60000, 90000, 112000, 130000, 200000];
  const cases = RATE_YEARS.flatMap((year) =>
    (['england', 'scotland'] as const).flatMap((region) =>
      salaries.map((salary) => [year, region, salary] as const)
    )
  );

  it.each(cases)('%i %s £%i', (year, taxRegion, grossSalary) => {
    const tax = calculateUKTax({ ...scot, taxRegion, grossSalary }, year).incomeTax;
    const sacrifice = calculateSalarySacrifice(
      { grossSalary, sacrificeAmount: 0, sacrificeType: 'pension', taxRegion },
      year
    );
    const trap = calculateUK100kTax(trapInputs(grossSalary, taxRegion), year);
    expect(trap.incomeTax).toBe(Math.round(tax)); // this tool gives whole pounds
    expect(sacrifice.incomeTaxBefore).toBeCloseTo(tax, 2);
  });
});
