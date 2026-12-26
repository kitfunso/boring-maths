/** Wrong numbers that readers met on the pages from pricing to salary to hourly. */

import { describe, expect, it } from 'vitest';
import { act, fireEvent, render } from '@testing-library/preact';
import type { ComponentType } from 'preact';
import RemoteWorkSavingsCalculator from '../../src/components/calculators/RemoteWorkSavingsCalculator/RemoteWorkSavingsCalculator';
import RentalPropertyROI from '../../src/components/calculators/RentalPropertyROI/RentalPropertyROI';
import ReynoldsNumberCalculator from '../../src/components/calculators/ReynoldsNumberCalculator/ReynoldsNumberCalculator';
import RoadTripCostCalculator from '../../src/components/calculators/RoadTripCostCalculator/RoadTripCostCalculator';
import ROICalculator from '../../src/components/calculators/ROICalculator/ROICalculator';
import RothIRACalculator from '../../src/components/calculators/RothIRACalculator/RothIRACalculator';
import SaaSMetrics from '../../src/components/calculators/SaaSMetrics/SaaSMetrics';
import SalaryToHourly from '../../src/components/calculators/SalaryToHourly/SalaryToHourly';
import RaiseCalculator from '../../src/components/calculators/RaiseCalculator/RaiseCalculator';
import { PrimingSugarCalculator } from '../../src/components/calculators/PrimingSugarCalculator/PrimingSugarCalculator';

const open = (Calculator: ComponentType) => {
  const page = render(<Calculator />);
  const field = (id: string) => page.container.querySelector<HTMLInputElement>(`[id="${id}"]`)!;
  return {
    ...page,
    field,
    type: (id: string, value: string) => fireEvent.input(field(id), { target: { value } }),
    click: (name: string) => fireEvent.click(page.getByRole('radio', { name })),
    text: () => page.container.textContent ?? '',
  };
};

describe('an empty box gives a question, not a result', () => {
  it.each([
    ['remote work', RemoteWorkSavingsCalculator, 'mpg', 'Enter your MPG', '$9,060'],
    ['rental', RentalPropertyROI, 'purchasePrice', 'Enter a purchase price', '1% rule'],
    [
      'road trip',
      RoadTripCostCalculator,
      'fuelEconomy',
      'Enter your fuel economy',
      'Driving saves',
    ],
    ['Reynolds', ReynoldsNumberCalculator, 'temperature', 'Enter a temperature', '57,043'],
  ])('%s', (_name, Calculator, id, question, nonsense) => {
    const page = open(Calculator);
    expect(page.queryByRole('button', { name: /share/i })).not.toBeNull();
    page.type(id, '');
    expect(page.text()).toContain(question);
    expect(page.text()).not.toContain(nonsense);
    expect(page.queryByRole('button', { name: /share/i })).toBeNull();
  });
});

describe('return on investment', () => {
  it('stays the same when the reader changes the box or the time unit', () => {
    const page = open(ROICalculator);
    page.type('finalValue', '22500');
    page.click('Gain Amount');
    expect(page.field('gainAmount').value).toBe('12500');
    page.click('Months');
    expect(page.field('timePeriod').value).toBe('36');
    for (const answer of ['125.00%', '31.04%', 'Over 36 months']) {
      expect(page.text()).toContain(answer); // 2.25 ^ (1 / 3) - 1
    }
    page.click('Final Value');
    page.click('Years');
    expect([page.field('finalValue').value, page.field('timePeriod').value]).toEqual([
      '22500',
      '3',
    ]);
  });

  it('is -100% for a final value of 0 and unknown for an empty box', () => {
    const page = open(ROICalculator);
    page.type('finalValue', '0');
    expect(page.text()).toContain('-100.00%');
    page.type('finalValue', '');
    expect(page.text()).not.toContain('You lost');
    expect(page.text()).toContain('enter a positive initial investment, a final value');
  });
});

it('asks for the age, and warns about growth taken out before 59 and a half', () => {
  const page = open(RothIRACalculator);
  expect(page.text()).not.toContain('can be taxed');
  page.type('retirementAge', '50');
  expect(page.text()).toContain('Growth taken out before 59 and a half can be taxed');
  page.type('currentAge', '');
  expect(page.text()).toContain('Enter your current age');
  expect(page.text()).not.toContain('Projected balance');
});

it('salary: days off for the whole year give no hourly rate', () => {
  const page = open(SalaryToHourly);
  page.type('ptoDays', '250');
  expect(page.text()).toContain('Your days off fill the whole year');
  expect(page.text()).not.toContain('$0.00/hr');
});

it.each([
  ['raise', RaiseCalculator],
  ['salary', SalaryToHourly],
  ['SaaS', SaaSMetrics],
  ['rental', RentalPropertyROI],
])(
  '%s: no amount stays in dollars or in another style when the reader chooses euros',
  (_name, Calculator) => {
    const page = open(Calculator);
    // A select ignores fireEvent.change once preact/compat is loaded.
    const select = page.container.querySelector<HTMLSelectElement>(
      '[aria-label="Select currency"]'
    )!;
    act(() => {
      select.value = 'EUR';
      fireEvent(select, new Event('change', { bubbles: true }));
    });
    expect(page.text()).toContain('€');
    expect(page.text()).not.toMatch(/\$\d|€\d{1,3},\d{3}/);
  }
);

describe('priming sugar', () => {
  it.each([
    ['°C', '°F', 'beer-temperature', '18.333', '65'],
    ['Liters', 'Gallons', 'batch-volume', '18.927', '5'],
  ])('is the same 116.2 g after a change to %s and back', (there, back, id, converted, typed) => {
    const page = open(PrimingSugarCalculator);
    expect(page.text()).toContain('116.2g');
    page.click(there);
    expect(page.field(id).value).toBe(converted);
    expect(page.text()).toContain('116.2g');
    page.click(back);
    expect(page.field(id).value).toBe(typed);
  });

  it.each(['', '20', '95'])('gives no sugar for a temperature of "%s" °F', (typed) => {
    const page = open(PrimingSugarCalculator);
    page.type('beer-temperature', typed);
    expect(page.text()).toContain('Enter a temperature from 32 to 80 °F');
    expect(page.text()).not.toContain('CO₂ to Add');
    expect(page.queryByRole('button', { name: /share/i })).toBeNull();
  });
});
