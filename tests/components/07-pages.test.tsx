/** Wrong numbers and controls that readers met on the kiln, kitchen, home loan, shop and brewing pages. */

import { beforeEach, describe, expect, it } from 'vitest';
import { act, fireEvent, render } from '@testing-library/preact';
import type { ComponentType } from 'preact';
import { KilnCostCalculator } from '../../src/components/calculators/KilnCostCalculator/KilnCostCalculator';
import LeftoversCalculator from '../../src/components/calculators/LeftoversCalculator/LeftoversCalculator';
import LMTDCalculator from '../../src/components/calculators/LMTDCalculator/LMTDCalculator';
import LyeCalculator from '../../src/components/calculators/LyeCalculator/LyeCalculator';
import MacroCalculator from '../../src/components/calculators/MacroCalculator/MacroCalculator';
import MarketplaceFees from '../../src/components/calculators/MarketplaceFees/MarketplaceFees';
import MaterialsMarkupCalculator from '../../src/components/calculators/MaterialsMarkupCalculator/MaterialsMarkupCalculator';
import { MashWaterCalculator } from '../../src/components/calculators/MashWaterCalculator/MashWaterCalculator';
import MortgageCalculator from '../../src/components/calculators/MortgageCalculator/MortgageCalculator';
import MortgageOverpaymentCalculator from '../../src/components/calculators/MortgageOverpaymentCalculator/MortgageOverpaymentCalculator';
import MovingCost from '../../src/components/calculators/MovingCost/MovingCost';
import { addDays, localToday, toIsoDate } from '../../src/lib/calendarDate';

beforeEach(() => localStorage.clear());

const open = (Calculator: ComponentType) => {
  const page = render(<Calculator />);
  const field = (id: string) => page.container.querySelector<HTMLInputElement>(`[id="${id}"]`)!;
  return {
    ...page,
    field,
    type: (id: string, value: string) => fireEvent.input(field(id), { target: { value } }),
    // A select ignores fireEvent.change once preact/compat is loaded.
    pick: (id: string, value: string) =>
      act(() => {
        field(id).value = value;
        fireEvent(field(id), new Event('change', { bubbles: true }));
      }),
    click: (name: string) => fireEvent.click(page.getByRole('radio', { name })),
    text: () => page.container.textContent ?? '',
  };
};

it('a kiln does not use the price of a therm for a gallon of propane', () => {
  const page = open(KilnCostCalculator);
  page.click('Gas');
  expect(page.text()).toContain('$11.55');
  page.click('Gallons (Propane)');
  expect(page.text()).toContain('$23.52'); // 8.4 gal at the propane price of $2.80
  page.type('inputs-gasunit-therm-natural-gas-rate-pr', '');
  expect(page.text()).toContain('Enter your price per gallon');
  page.type('inputs-gasunit-therm-natural-gas-rate-pr', '3');
  expect(page.text()).toContain('$25.20');
  page.click('Therms (NG)');
  expect(page.text()).toContain('$11.55');
});

it('chicken cooked next month is not called safe to eat', () => {
  const page = open(LeftoversCalculator);
  page.type('preparedDate', toIsoDate(addDays(localToday(), 40)));
  expect(page.text()).toContain('This date is in the future');
  expect(page.text()).not.toContain('Safe to Eat');
});

it('a soap recipe in ounces is the same recipe in grams', () => {
  const page = open(LyeCalculator);
  const weights = () =>
    [...page.container.querySelectorAll<HTMLInputElement>('[aria-label^="Weight of"]')].map(
      (box) => box.value
    );
  expect(page.text()).toContain('3.88 oz');
  page.click('Grams');
  expect(weights()).toEqual(['453.59', '226.796', '113.398']);
  expect(page.text()).toContain('109.88 g');
  page.click('Ounces');
  expect(weights()).toEqual(['16', '8', '4']);
  expect(page.text()).toContain('3.88 oz');
});

it('a price that loses on every marketplace is not praised', () => {
  const page = open(MarketplaceFees);
  page.type('itemPrice', '8.99');
  expect(page.text()).toContain('You lose money on all three at this price');
  expect(page.text()).not.toContain('best option');
  expect(page.text()).not.toContain('Best Platform');
});

it('a markup without a selling price is not -100%', () => {
  const page = open(MaterialsMarkupCalculator);
  fireEvent.click(page.getByText('Find Markup %'));
  page.type('sellingPrice', '');
  expect(page.text()).toContain('Enter a selling price');
  expect(page.queryByText('Share Result')).toBeNull();
});

it('a mortgage takes the exact rate of the lender and gives the PMI on top', () => {
  const page = open(MortgageCalculator);
  page.type('interestRate', '6.49');
  expect(page.text()).toContain('30-year fixed at 6.490%');
  page.type('downPayment', '35000');
  expect(page.text()).toContain('It adds about $131 to $263 a month here');
});

it('an overpayment that saves no month does not say "No time saved early"', () => {
  const page = open(MortgageOverpaymentCalculator);
  page.type('monthlyOverpayment', '1');
  expect(page.text()).toContain('This is too little to clear the mortgage a month early');
  expect(page.text()).not.toContain('No time saved early');
});

it('a cross country move starts at 1,000 miles', () => {
  const page = open(MovingCost);
  page.click('Cross Country');
  expect(page.text()).toContain('1000 miles');
  expect(page.text()).toContain('$4,321');
});

it('the counter-flow picture puts the hot inlet over the cold outlet', () => {
  const page = open(LMTDCalculator);
  expect(page.text()).toMatch(/Hot In.*Hot Out.*Cold Out.*Cold In/);
});

// [button there, button back, field, value there, value back, strike water that must stay]
const MASH_UNITS = [
  ['°C', '°F', 'target-mash-temperature', '66.67', '152', '3.13 gal'],
  ['kg', 'Pounds', 'total-grain-weight', '4.536', '10', '3.13 gal'],
  ['Liters', 'Gallons', 'pre-boil-volume', '24.605', '6.5', '165.4°F'],
];

it.each(MASH_UNITS)('a mash in %s is the same mash', (there, back, id, metric, us, result) => {
  const page = open(MashWaterCalculator);
  page.click(there);
  expect(page.field(id).value).toBe(metric);
  expect(page.text()).toContain(result);
  page.click(back);
  expect(page.field(id).value).toBe(us);
  expect(page.text()).toContain('Heat 3.13 gal to 165.4°F');
});

it('a mash with more water than the kettle holds has no sparge step', () => {
  const page = open(MashWaterCalculator);
  page.type('total-grain-weight', '25');
  fireEvent.click(page.getByText('BIAB (2.0 qt/lb)'));
  expect(page.text()).toContain('Your mash gives 2.63 gal more than your pre-boil volume');
  expect(page.text()).not.toContain('Batch sparge 2x');
});

it('a target of 228°F does not ask for water above boiling point', () => {
  const page = open(MashWaterCalculator);
  page.type('target-mash-temperature', '228');
  expect(page.text()).toContain('This needs water above boiling point');
  expect(page.text()).not.toContain('253.6');
});

// [page, calculator, boxes to clear, message, words that must be gone]
const EMPTY: [string, ComponentType, string[], string, string][] = [
  ['kiln size', KilnCostCalculator, ['kiln-size'], 'Enter your kiln size', 'Cost Per Cu Ft'],
  ['heat exchanger', LMTDCalculator, ['hotInlet'], 'must be greater than', 'Effectiveness (ε)'],
  [
    'mash temperature',
    MashWaterCalculator,
    ['target-mash-temperature'],
    'Enter your target mash temperature',
    'heat water to this temperature',
  ],
  ['macro height', MacroCalculator, ['heightFeet'], 'Enter your height', 'calories per day'],
  ['macro weight', MacroCalculator, ['weight'], 'Enter your weight', 'calories per day'],
  ['macro age', MacroCalculator, ['age'], 'Enter your age', 'calories per day'],
  [
    'mortgage balance',
    MortgageOverpaymentCalculator,
    ['balance'],
    'Enter your mortgage details',
    'Interest saved',
  ],
  ['leftovers date', LeftoversCalculator, ['preparedDate'], 'Enter the date', 'Safe to Eat'],
];

describe('an empty box gives a question, not an answer', () => {
  it.each(EMPTY)('%s', (_page, Calculator, boxes, message, gone) => {
    const page = open(Calculator);
    expect(page.text()).toContain(gone);
    boxes.forEach((id) => page.type(id, ''));
    expect(page.text()).toContain(message);
    expect(page.text()).not.toContain(gone);
    expect(page.queryByText('Share Result')).toBeNull();
  });
});
