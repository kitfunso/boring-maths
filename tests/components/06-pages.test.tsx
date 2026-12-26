/** Wrong numbers and nonsense results that readers met on the home, money, dinner and brewing pages. */

import { describe, expect, it } from 'vitest';
import { fireEvent, render } from '@testing-library/preact';
import type { ComponentType } from 'preact';
import HolidayDinnerCalculator from '../../src/components/calculators/HolidayDinnerCalculator/HolidayDinnerCalculator';
import HomeAffordabilityCalculator from '../../src/components/calculators/HomeAffordabilityCalculator/HomeAffordabilityCalculator';
import HouseFlipCalculator from '../../src/components/calculators/HouseFlipCalculator/HouseFlipCalculator';
import HSACalculator from '../../src/components/calculators/HSACalculator/HSACalculator';
import { IBUCalculator } from '../../src/components/calculators/IBUCalculator/IBUCalculator';
import IdealGasLawCalculator from '../../src/components/calculators/IdealGasLawCalculator/IdealGasLawCalculator';
import InflationCalculator from '../../src/components/calculators/InflationCalculator/InflationCalculator';
import InheritanceTaxCalculator from '../../src/components/calculators/InheritanceTaxCalculator/InheritanceTaxCalculator';
import JobOfferComparison from '../../src/components/calculators/JobOfferComparison/JobOfferComparison';

const open = (Calculator: ComponentType) => {
  const page = render(<Calculator />);
  const field = (id: string) => page.container.querySelector<HTMLInputElement>(`[id="${id}"]`)!;
  return {
    ...page,
    field,
    type: (id: string, value: string) => fireEvent.input(field(id), { target: { value } }),
    slide: (label: string, value: string) =>
      fireEvent.input(page.getByLabelText(new RegExp(`^${label}:`)), { target: { value } }),
    click: (name: string) => fireEvent.click(page.getByRole('radio', { name })),
    text: () => page.container.textContent ?? '',
  };
};

describe('holiday dinner', () => {
  it('has no more gluten-free guests than guests', () => {
    const page = open(HolidayDinnerCalculator);
    page.slide('Gluten-Free', '10');
    page.slide('Total Guests', '4');
    expect(page.text()).toContain('Gluten-Free: 4');
    // 3 guests x 2 rolls x 1.25 for leftovers = 7.5
    page.slide('Gluten-Free', '3');
    expect(page.text()).toContain('Include 8 GF rolls');
  });

  it('gives no turkey advice to a vegetarian table', () => {
    const page = open(HolidayDinnerCalculator);
    page.slide('Total Guests', '4');
    page.slide('Vegetarians', '4');
    expect(page.text()).toContain('No turkey needed');
    expect(page.text()).toContain('Make from vegetable stock');
    expect(page.text()).not.toContain('Let the turkey rest');
  });
});

describe('home affordability', () => {
  it('the monthly rows add up to the total', () => {
    const page = open(HomeAffordabilityCalculator);
    // 345,394 at 6.5% over 30 years; 1.4% tax and cover on 405,394; 0.5% PMI: 2,183 + 473 + 144
    for (const amount of ['$2,183', '$473', '$144', '$2,800']) {
      expect(page.text()).toContain(amount);
    }
  });

  it('with no income, debts are not called the limit', () => {
    const page = open(HomeAffordabilityCalculator);
    page.type('annualIncome', '0');
    expect(page.text()).toContain('Front-end rule');
  });
});

it('a flip that no price can save does not show a negative maximum price', () => {
  const page = open(HouseFlipCalculator);
  page.type('afterRepairValue', '100000');
  page.type('renovationBudget', '80000');
  expect(page.text()).toContain('No purchase price passes the 70% rule');
  expect(page.text()).not.toContain('-$10,000');
});

describe('hsa', () => {
  it('counts the part above the limit as paid in but not deductible', () => {
    const page = open(HSACalculator);
    page.type('annualContribution', '10000');
    // 3,900 x 34.65% = 1,351, and 1,351 / 10,000 = 13.5%
    expect(page.text()).toContain('Of $10,000, $3,900 is deductible and saves you $1,351');
    expect(page.text()).toContain('13.5% effective discount');
  });

  it('shows the medical bills that the balance has paid', () => {
    const page = open(HSACalculator);
    // 110,000 + 226,444 - 15,000 = 321,444
    for (const amount of ['$110,000', '$226,444', 'Less $15,000 spent', '$321,444']) {
      expect(page.text()).toContain(amount);
    }
    expect(page.text()).toMatch(/medical spending and the 20\d\d limits/);
  });
});

it('a unit switch keeps the same beer', () => {
  const page = open(IBUCalculator);
  const weight = page.container.querySelector('[id^="hop-weight-"]')!.id;
  expect(page.text()).toContain('Total Bitterness20IBU');

  page.click('Liters');
  page.click('grams');
  expect([page.field('batch-size').value, page.field(weight).value]).toEqual(['18.927', '28.3495']);
  expect(page.text()).toContain('Total Bitterness20IBU');

  page.click('Gallons');
  page.click('oz');
  expect([page.field('batch-size').value, page.field(weight).value]).toEqual(['5', '1']);
});

it('gifts that use the nil-rate band come off the inheritance tax allowance', () => {
  const page = open(InheritanceTaxCalculator);
  page.type('giftsInLast7Years', '400000');
  expect(page.text()).toContain('Used by gifts-£325,000');
  expect(page.text()).toContain('Total Tax-Free Allowance£175,000');
});

it('a signing bonus has its own row in the job offer breakdown', () => {
  const page = open(JobOfferComparison);
  expect(page.text()).not.toContain('Signing BonusOffer 1');
  page.type('Offer 1-signing', '10000');
  expect(page.text()).toContain('Signing BonusOffer 1$10,000');
});

// [page, calculator, box to clear, message, result that must go]
const CLEARED: [string, ComponentType, string, string, string][] = [
  ['loan term', HomeAffordabilityCalculator, 'termYears', 'Enter a loan term', 'could afford'],
  ['age', HSACalculator, 'age', 'Enter your age', 'Projected Balance'],
  ['molar mass', IdealGasLawCalculator, 'molarMass', 'Enter a molar mass', '0.000 kg'],
  ['from year', InflationCalculator, 'startYear', 'Enter a year', 'equals'],
  ['to year', InflationCalculator, 'endYear', 'Enter a year', 'was worth'],
  ['commute speed', JobOfferComparison, 'Offer 1-speed', 'Enter a commute speed', 'Wins'],
];

it.each(CLEARED)('a cleared %s asks for it', (_name, Calculator, id, message, result) => {
  const page = open(Calculator);
  expect(page.text()).not.toContain(message);
  page.type(id, '');
  expect(page.text()).toContain(message);
  expect(page.text()).not.toContain(result);
});
