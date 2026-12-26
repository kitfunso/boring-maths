/** The shared currency choice must never put a new sign on an amount that belongs to another currency. */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render } from '@testing-library/preact';
import type { ComponentType } from 'preact';
import CompoundInterestCalculator from '../../src/components/calculators/CompoundInterest/CompoundInterestCalculator';
import ConcreteCalculator from '../../src/components/calculators/ConcreteCalculator/ConcreteCalculator';
import FuelCostCalculator from '../../src/components/calculators/FuelCostCalculator/FuelCostCalculator';
import GravelCalculator from '../../src/components/calculators/GravelCalculator/GravelCalculator';
import { getDefaultInputs as concreteDefaults } from '../../src/components/calculators/ConcreteCalculator/types';
import { getDefaultInputs as fuelDefaults } from '../../src/components/calculators/FuelCostCalculator/types';
import { getDefaultInputs as gravelDefaults } from '../../src/components/calculators/GravelCalculator/types';
import SquareFootageCalculator from '../../src/components/calculators/SquareFootageCalculator/SquareFootageCalculator';
import TippingGuideCalculator from '../../src/components/calculators/TippingGuideCalculator/TippingGuideCalculator';

const PREFERENCE = 'boring-math-currency';
let store: Map<string, string>;

beforeEach(() => {
  store = new Map();
  vi.mocked(localStorage.getItem).mockImplementation((key) => store.get(key) ?? null);
  vi.mocked(localStorage.setItem).mockImplementation((key, value) => void store.set(key, value));
});

function choose(select: Element | null, value: string): void {
  act(() => {
    (select as HTMLSelectElement).value = value;
    fireEvent(select as Element, new Event('change', { bubbles: true }));
  });
}

const currencySelect = (root: ParentNode) => root.querySelector('[aria-label="Select currency"]');
const field = (root: ParentNode, id: string) =>
  (root.querySelector(`#${id}`) as HTMLInputElement).value;

describe('first visit, no currency picked', () => {
  it.each<[string, ComponentType, string]>([
    // 50 miles at 40 mpg (UK) = 5.683 L, at 148p = 8.41
    ['fuel cost', FuelCostCalculator, '£8.41'],
    // 5 x 3 x 0.05 m x 1.5 t/m3 + 5% = 1.18125 t, at 40 a tonne = 47.25
    ['gravel', GravelCalculator, '£47.25'],
    // 1.32 m3 / 0.011 = 120 bags, at 5 a bag = 600
    ['concrete', ConcreteCalculator, '£600.00'],
  ])('%s shows its pound defaults with a pound sign', (_name, Calculator, cost) => {
    const { container } = render(<Calculator />);
    expect(container.textContent).toContain(cost);
    expect(container.textContent).not.toContain(cost.replace('£', '$'));
  });
});

describe('amounts saved by the old first visit, pounds marked as dollars', () => {
  it.each<[string, ComponentType, string, object, string]>([
    ['fuel cost', FuelCostCalculator, 'calc-fuel-cost-inputs', fuelDefaults('GBP'), '£8.41'],
    ['gravel', GravelCalculator, 'calc-gravel-calculator-inputs', gravelDefaults('GBP'), '£47.25'],
    [
      'concrete',
      ConcreteCalculator,
      'calc-concrete-calculator-inputs',
      concreteDefaults('GBP'),
      '£600.00',
    ],
  ])('%s does not load them', (_name, Calculator, key, amounts, cost) => {
    store.set(key, JSON.stringify({ ...amounts, currency: 'USD' }));
    const { container } = render(<Calculator />);
    expect(container.textContent).toContain(cost);
  });
});

describe('currency picked elsewhere on the site after amounts were saved', () => {
  it('compound interest loads the pound set, not the dollar amounts with a pound sign', () => {
    store.set(PREFERENCE, 'USD');
    render(<CompoundInterestCalculator />).unmount();

    store.set(PREFERENCE, 'GBP');
    const { container } = render(<CompoundInterestCalculator />);

    expect(field(container, 'principal')).toBe('8000');
    expect(field(container, 'monthlyContribution')).toBe('400');
  });
});

describe('currency picked inside the calculator', () => {
  it.each<[string, ComponentType, string, string, string]>([
    ['gravel', GravelCalculator, 'gravelPrice', '40', '45'],
    ['concrete', ConcreteCalculator, 'bagPrice', '5', '6'],
  ])('%s moves the price to the dollar default', (_name, Calculator, id, pounds, dollars) => {
    const { container } = render(<Calculator />);
    expect(field(container, id)).toBe(pounds);

    choose(currencySelect(container), 'USD');

    expect(field(container, id)).toBe(dollars);
  });

  it('square footage keeps the room and the cost panel', () => {
    const { container } = render(<SquareFootageCalculator />);
    act(() => void fireEvent.click(container.querySelector('[role="switch"]') as Element));
    const length = container.querySelector('input[inputmode="decimal"]') as HTMLInputElement;
    fireEvent.input(length, { target: { value: '20' } });

    choose(currencySelect(container), 'GBP');

    expect(length.value).toBe('20');
    // 20 x 10 ft = 200 sq ft at the pound default of 4
    expect(container.textContent).toContain('£800');
  });
});

describe('tipping guide', () => {
  it.each([[null], ['USD']])(
    'keeps United Kingdom and its £ after a reload (saved: %s)',
    (saved) => {
      if (saved) store.set(PREFERENCE, saved);
      const first = render(<TippingGuideCalculator />);
      choose(first.container.querySelector('#country'), 'UK');
      first.unmount();

      const { container } = render(<TippingGuideCalculator />);

      expect(field(container, 'country')).toBe('UK');
      // 50 + 10% = 55
      expect(container.textContent).toContain('£55.00');
    }
  );
});
