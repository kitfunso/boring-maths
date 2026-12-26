/** Wrong numbers and controls that readers met on the debt, workshop, kitchen, room and money pages. */

import { describe, expect, it } from 'vitest';
import { act, fireEvent, render } from '@testing-library/preact';
import type { ComponentType } from 'preact';
import ConcreteCalculator from '../../src/components/calculators/ConcreteCalculator/ConcreteCalculator';
import { calculateConferenceRoom } from '../../src/components/calculators/ConferenceRoomCalculator/calculations';
import { getDefaultInputs as roomDefaults } from '../../src/components/calculators/ConferenceRoomCalculator/types';
import CookingTimeCalculator from '../../src/components/calculators/CookingTimeCalculator/CookingTimeCalculator';
import { calculateCostPerWear } from '../../src/components/calculators/CostPerWearCalculator/calculations';
import { getDefaultInputs as wearDefaults } from '../../src/components/calculators/CostPerWearCalculator/types';
import CurrencyConverter from '../../src/components/calculators/CurrencyConverter/CurrencyConverter';
import { CuttingTimeCalculator } from '../../src/components/calculators/CuttingTimeCalculator/CuttingTimeCalculator';
import DebtPayoffCalculator from '../../src/components/calculators/DebtPayoff/DebtPayoffCalculator';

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

describe('debt payoff', () => {
  it('shows the avalanche plan when only the snowball never ends', () => {
    const page = open(DebtPayoffCalculator);
    fireEvent.click(page.getAllByText('Remove')[0]);
    const id = page.container.querySelector('[id^="balance-"]')!.id.replace('balance-', '');
    page.type(`balance-${id}`, '13000');
    page.type(`rate-${id}`, '25');
    page.type(`min-${id}`, '150');
    page.type('extraPayment', '50');

    expect(page.text()).toContain('16 years 2 months');
    expect(page.text()).toContain('Not in 30 years');
    expect(page.text()).not.toContain('Avalanche saves');

    page.click('Snowball (Lowest Balance)');
    expect(page.text()).toContain('These payments do not clear the debt');
    expect(page.text()).toContain('the avalanche method clears it in 16 years 2 months');
  });
});

describe('cutting time', () => {
  it.each(['quantity', 'number-of-passes'])('a cleared %s box does not put a 1 back', (id) => {
    const page = open(CuttingTimeCalculator);
    page.type(id, '');
    expect(page.field(id).value).not.toBe('1');
    expect(page.text()).toContain('Check your inputs');
    page.type(id, '5');
    expect(page.field(id).value).toBe('5');
    expect(page.text()).toContain('Total Job Time');
  });

  it('setup and machining add up to the job time', () => {
    const page = open(CuttingTimeCalculator);
    page.type('tool-path-length', '1');
    page.type('feed-rate', '30');
    page.type('rapid-distance', '0');
    page.type('tool-changes', '0');
    page.type('quantity', '1000');
    expect(page.text()).toContain('Total Machining33.3 min');
    expect(page.text()).toContain('Total Job Time48.3 min');
  });
});

// [page, calculator, button there, button back, field, value there, value back, result that stays]
const UNITS: [string, ComponentType, string, string, string, string, string, string][] = [
  ['path', CuttingTimeCalculator, 'mm', 'Inches', 'tool-path-length', '609.6', '24', '32.3 min'],
  ['feed', CuttingTimeCalculator, 'mm/min', 'in/min', 'feed-rate', '508', '20', '32.3 min'],
  ['slab', ConcreteCalculator, 'Feet', 'Metres', 'length', '13.1234', '4', '120 bags'],
  ['roast', CookingTimeCalculator, 'kg', 'lbs', 'weight', '2.268', '5', '2 hr'],
];

describe('a change of units keeps the thing', () => {
  it.each(UNITS)('%s', (_page, Calculator, there, back, field, valueThere, valueBack, result) => {
    const page = open(Calculator);
    expect(page.text()).toContain(result);
    page.click(there);
    expect(page.field(field).value).toBe(valueThere);
    expect(page.text()).toContain(result);
    page.click(back);
    expect(page.field(field).value).toBe(valueBack);
  });
});

it('a concrete column starts at its own size, not the 3 m width of the slab', () => {
  const page = open(ConcreteCalculator);
  page.pick('shape', 'column');
  expect([page.field('width').value, page.field('depth').value]).toEqual(['0.5', '2']);
  expect(page.text()).toContain('0.393 m3');
  page.pick('shape', 'slab');
  expect(page.text()).toContain('120 bags');
});

it('a medium-rare rack says that it can end below 145°F', () => {
  const page = open(CookingTimeCalculator);
  page.pick('meatType', 'lamb-rack');
  page.click('Grill');
  fireEvent.click(page.getByRole('button', { name: 'Medium Rare' }));
  expect(page.text()).toContain('Medium Rare ends near 140-145°F, which can be below this minimum');
  fireEvent.click(page.getByRole('button', { name: 'Medium' }));
  expect(page.text()).not.toContain('below this minimum');
});

it('a cocktail room has a place at a table for everyone', () => {
  const room = calculateConferenceRoom({ ...roomDefaults(), seatingStyle: 'cocktail' });
  expect(room.layoutInfo.tableCount).toBe(Math.ceil(room.primaryCapacity / 4));
});

it('small amounts of won are not worth £0.00', () => {
  const page = open(CurrencyConverter);
  page.pick('fromCurrency', 'KRW');
  page.type('amount', '5');
  expect(page.text()).toContain('₩5£0.0029');
  expect(page.text()).toContain('5 KRW£0.0029');
});

it('exactly $1 per wear is not called under $1', () => {
  const { costPerWear, verdict } = calculateCostPerWear({
    ...wearDefaults(),
    purchasePrice: 480,
    wearsPerMonth: 8,
    expectedLifespanMonths: 60,
    careCostPerMonth: 0,
    alternativePrice: 500,
  });
  expect(costPerWear).toBe(1);
  expect(verdict).not.toContain('Under');
});
