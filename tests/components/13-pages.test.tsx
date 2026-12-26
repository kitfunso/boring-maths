/** Wrong or silent results that readers met on the UK pay, UK tax, US tax and unit pages. */

import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render } from '@testing-library/preact';
import type { ComponentType } from 'preact';
import UKPensionCalculator from '../../src/components/calculators/UKPensionCalculator/UKPensionCalculator';
import UKRedundancyPayCalculator from '../../src/components/calculators/UKRedundancyPayCalculator/UKRedundancyPayCalculator';
import { calculateSalarySacrifice } from '../../src/components/calculators/UKSalarySacrificeCalculator/calculations';
import { calculateStudentLoan } from '../../src/components/calculators/UKStudentLoanCalculator/calculations';
import UKStudentLoanCalculator from '../../src/components/calculators/UKStudentLoanCalculator/UKStudentLoanCalculator';
import { getDefaultInputs as loanDefaults } from '../../src/components/calculators/UKStudentLoanCalculator/types';
import { calculateUKTax } from '../../src/components/calculators/UKTaxCalculator/calculations';
import UKTaxCalculator from '../../src/components/calculators/UKTaxCalculator/UKTaxCalculator';
import { getDefaultInputs as ukTaxDefaults } from '../../src/components/calculators/UKTaxCalculator/types';
import UKStatutorySickPayCalculator from '../../src/components/calculators/UKStatutorySickPayCalculator/UKStatutorySickPayCalculator';
import USAutoLoanCalculator from '../../src/components/calculators/USAutoLoanCalculator/USAutoLoanCalculator';
import {
  calculateAutoLoan,
  getDefaultInputs,
} from '../../src/components/calculators/USAutoLoanCalculator/calculations';
import USMortgageCalculator from '../../src/components/calculators/USMortgageCalculator/USMortgageCalculator';
import USCapitalGainsTaxCalculator from '../../src/components/calculators/USCapitalGainsTaxCalculator/USCapitalGainsTaxCalculator';
import USPaycheckCalculator from '../../src/components/calculators/USPaycheckCalculator/USPaycheckCalculator';
import UKStampDutyCalculator from '../../src/components/calculators/UKStampDutyCalculator/UKStampDutyCalculator';
import UnitConverter from '../../src/components/calculators/UnitConverter/UnitConverter';
import UKSalarySacrificeCalculator from '../../src/components/calculators/UKSalarySacrificeCalculator/UKSalarySacrificeCalculator';

beforeEach(() => localStorage.clear());

const open = (Calculator: ComponentType) => {
  const page = render(<Calculator />);
  const type = (id: string, value: string) =>
    fireEvent.input(page.container.querySelector(`[id="${id}"]`)!, { target: { value } });
  return { ...page, type, text: () => page.container.textContent ?? '' };
};

describe('a box that cannot be used gives a question, not a result', () => {
  it.each([
    ['no age', UKPensionCalculator, 'currentAge', '', 'Enter your ages', 'Projected Pension'],
    ['retired', UKPensionCalculator, 'currentAge', '68', 'Enter your ages', 'Projected Pension'],
    ['at 200', UKPensionCalculator, 'retirementAge', '200', 'Enter your ages', '4% Rule'],
    ['no age', UKRedundancyPayCalculator, 'age', '', 'Enter your age', 'counted year'],
    ['no year', UKStudentLoanCalculator, 'firstDueYear', '', 'Enter the year', 'Total You'],
    ['year 3039', UKStudentLoanCalculator, 'firstDueYear', '3039', 'Enter the year', 'Total You'],
    [
      'no days',
      UKStatutorySickPayCalculator,
      'workingDaysPerWeek',
      '',
      'Enter your earn',
      'per day',
    ],
    [
      'car, no term',
      USAutoLoanCalculator,
      'termMonths',
      '',
      'Enter the loan term',
      'Total interest',
    ],
    [
      'no car price',
      USAutoLoanCalculator,
      'vehiclePrice',
      '',
      'Enter the vehicle',
      'Total interest',
    ],
    [
      'home, no term',
      USMortgageCalculator,
      'termYears',
      '',
      'Enter the loan term',
      'Total monthly',
    ],
    [
      'no home price',
      USMortgageCalculator,
      'homePrice',
      '',
      'Enter the home price',
      'Total monthly',
    ],
    [
      'no sale price',
      USCapitalGainsTaxCalculator,
      'salePrice',
      '',
      'Enter the sale',
      '2026 Long-Term',
    ],
    [
      'more off than paid',
      USPaycheckCalculator,
      'additionalWithholding',
      '3000',
      'more than your pay',
      'Take-Home Pay',
    ],
    ['no price', UKStampDutyCalculator, 'propertyPrice', '', 'Enter the property', 'Tax Band'],
    [
      'sacrifice above pay',
      UKSalarySacrificeCalculator,
      'sacrificeAmount',
      '60000',
      'below your salary',
      'True Cost',
    ],
    ['no salary', UKSalarySacrificeCalculator, 'grossSalary', '', 'Enter your salary', 'True Cost'],
  ])('%s', (_name, Calculator, id, value, question, nonsense) => {
    const page = open(Calculator);
    expect(page.text()).toContain(nonsense);
    page.type(id, value);
    expect(page.text()).toContain(question);
    expect(page.text()).not.toContain(nonsense);
    expect(page.queryByRole('button', { name: /share/i })).toBeNull();
  });
});

it('counts a comma in the amount still owed on a trade in', () => {
  const page = open(USAutoLoanCalculator);
  page.type('tradeInOwed', '12,000');
  const expected = calculateAutoLoan({ ...getDefaultInputs(), tradeInOwed: 12000 }).principal;
  expect(page.text()).toContain(`Amount financed$${Math.round(expected).toLocaleString('en-US')}`);
});

it('childcare vouchers save tax and NI on £2,860 at most', () => {
  const result = calculateSalarySacrifice({
    grossSalary: 50000,
    sacrificeAmount: 5000,
    sacrificeType: 'childcare',
    taxRegion: 'england',
  });
  // 2,860 x 28%; the employer saves 2,860 x 15%
  expect(result.totalSavings).toBe(800.8);
  expect(result.niSavedEmployer).toBe(429);
  expect(result.netPayBefore - result.netPayAfter).toBeCloseTo(5000 - 800.8, 2);
});

it('a Plan 2 loan first due in 4 years takes 30 years of repayments, not 34', () => {
  const thisYear = new Date().getFullYear();
  const result = calculateStudentLoan({ ...loanDefaults(), firstDueYear: thisYear + 4 });
  expect(result.yearsToRepay).toBe(30);
  expect(result.writeOffDate).toBe(thisYear + 34);
  expect(result.yearlyBreakdown.slice(0, 4).map((row) => row.repayment)).toEqual([0, 0, 0, 0]);
  // 9% of 35,000 x 1.03^4 less 29,385 x 1.03: the threshold rises with pay from April 2030
  expect(result.annualRepayment).toBeCloseTo(821.36, 1);
  expect(result.monthlyRepayment).toBeCloseTo(821.36 / 12, 1);
});

it('a loan past its write-off date says so, and shows no empty table', () => {
  const page = open(UKStudentLoanCalculator);
  page.type('firstDueYear', '1995');
  expect(page.text()).toContain('The write-off date has passed');
  expect(page.text()).not.toContain('Repayment Projection');
});

// 40% + 20% for the lost allowance + 2% NI: the pension keeps this pay out of the 45% band
it.each([
  [130000, 5],
  [128000, 5],
  [150000, 20],
])('the next pound of £%d with a %d%% pension is taxed at 62%%', (grossSalary, pensionRate) => {
  const inputs = { ...ukTaxDefaults(), grossSalary, pensionRate };
  expect(calculateUKTax(inputs).marginalRate).toBe(62);
});

it('a home held for 20 months says why the exclusion is not used', () => {
  const page = open(USCapitalGainsTaxCalculator);
  fireEvent.click(page.getByRole('radio', { name: 'Real Estate' }));
  fireEvent.click(page.getByRole('checkbox'));
  page.type('holdingPeriodMonths', '20');
  expect(page.text()).toContain('Your holding period is 20 months, so it is not used.');
  page.type('holdingPeriodMonths', '24');
  expect(page.text()).not.toContain('Your holding period is');
});

it('the 401(k) tip gives the tax saved at this salary, not a fixed $100', () => {
  const page = open(USPaycheckCalculator);
  page.type('grossSalary', '40000');
  const state = page.container.querySelector<HTMLSelectElement>('#state')!;
  state.value = 'FL';
  // fireEvent.change is renamed to input once preact/compat is loaded, which a select ignores.
  fireEvent(state, new Event('change', { bubbles: true }));
  // 12% of $500
  expect(page.text()).toContain('about $60.00 a month');
});

it('a first-time buyer without relief is told why', () => {
  const page = open(UKStampDutyCalculator);
  expect(page.text()).not.toContain('No first-time buyer relief');
  page.type('propertyPrice', '510000');
  expect(page.text()).toContain('The relief stops above £500,000');
  fireEvent.click(page.getByRole('button', { name: 'Wales' }));
  expect(page.text()).toContain('Wales has no first-time buyer relief');
});

describe('unit converter', () => {
  it('Swap keeps the length, and the labels read as words', () => {
    const page = open(UnitConverter);
    const swap = () => fireEvent.click(page.getByRole('button', { name: 'Swap units' }));
    expect(page.text()).toContain('1 Meter =3.2808Feet');
    swap();
    expect(page.text()).toContain('3.2808 Feet =1Meter');
    swap();
    expect(page.text()).toContain('1 Meter =3.2808Feet');
  });

  it('gives no result below absolute zero, and one at absolute zero', () => {
    const page = open(UnitConverter);
    fireEvent.click(page.getByRole('radio', { name: 'Temperature' }));
    page.type('value', '-273.15');
    expect(page.text()).toContain('-459.67Fahrenheit');
    page.type('value', '-500');
    expect(page.text()).toContain('Below absolute zero');
    expect(page.queryByRole('button', { name: /share/i })).toBeNull();
  });
});
