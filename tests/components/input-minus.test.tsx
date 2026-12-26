/** min=0 only stopped the arrow keys: a typed -5 went into the sums, and the money box had a keypad without a decimal key. */

import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/preact';
import { Input } from '../../src/components/ui/primitives/Input';
import ElectricityCostCalculator from '../../src/components/calculators/ElectricityCost/ElectricityCostCalculator';
import HomeAffordabilityCalculator from '../../src/components/calculators/HomeAffordabilityCalculator/HomeAffordabilityCalculator';
import RecipeScalerCalculator from '../../src/components/calculators/RecipeScalerCalculator/RecipeScalerCalculator';
import UKHolidayEntitlementCalculator from '../../src/components/calculators/UKHolidayEntitlementCalculator/UKHolidayEntitlementCalculator';
import UKMortgageAffordabilityCalculator from '../../src/components/calculators/UKMortgageAffordabilityCalculator/UKMortgageAffordabilityCalculator';
import USAutoLoanCalculator from '../../src/components/calculators/USAutoLoanCalculator/USAutoLoanCalculator';
import USSalesTaxCalculator from '../../src/components/calculators/USSalesTaxCalculator/USSalesTaxCalculator';
import SideHustleCalculator from '../../src/components/calculators/SideHustle/SideHustleCalculator';

describe('Input', () => {
  it.each([
    [0, '-5', '5'],
    [1, '-12.5', '12.5'],
    [0, '12.5', '12.5'],
    [-50, '-5', '-5'],
    [undefined, '-5', '-5'],
  ])('with min %s turns %s into %s', (min, typed, kept) => {
    const seen = vi.fn();
    const { container } = render(
      <Input min={min} onChange={(e) => seen(e.currentTarget.value)} aria-label="amount" />
    );
    fireEvent.input(container.querySelector('input')!, { target: { value: typed } });
    expect(seen).toHaveBeenCalledWith(kept);
  });

  it('offers a decimal key for money', () => {
    const { container } = render(<Input variant="currency" aria-label="price" />);
    expect(container.querySelector('input')!.inputMode).toBe('decimal');
  });
});

// These boxes are plain inputs: the sums took -5 as 0, but the text and the bill still showed it
it.each([
  [HomeAffordabilityCalculator, null, '#downPayment', '-$5'],
  [HomeAffordabilityCalculator, null, '#termYears', '-5 years'],
  [UKMortgageAffordabilityCalculator, null, '#incomeMultiple', '-5x'],
  [USAutoLoanCalculator, null, '#termMonths', '-5 months'],
  [USSalesTaxCalculator, null, '#salesTaxRate', '-5%'],
  [UKHolidayEntitlementCalculator, 'Irregular hours', '#hoursWorked', '-5 hours'],
  [RecipeScalerCalculator, null, '[aria-label^="Amount of"]', '-5 cups'],
  [ElectricityCostCalculator, 'Space Heater', '[aria-label^="Hours per day"]', '-$'],
])('%o shows no negative after -5 in a box', (Calculator, button, box, wrong) => {
  const { container } = render(<Calculator />);
  if (button) {
    const found = [...container.querySelectorAll('button')].find((b) =>
      b.textContent?.includes(button)
    );
    fireEvent.click(found!);
  }
  fireEvent.input(container.querySelector(box)!, { target: { value: '-5' } });
  expect(container.textContent).not.toContain(wrong);
});

it('a day has no more than 24 hours for an appliance', () => {
  const { container, getByText } = render(<ElectricityCostCalculator />);
  fireEvent.click(getByText('Space Heater'));
  fireEvent.input(container.querySelector('[aria-label^="Hours per day"]')!, {
    target: { value: '37' },
  });
  expect(container.textContent).toContain('1080 kWh per month'); // 1.5 kW x 24 hours x 30 days
});

it('side hustle costs typed as negative do not add profit', () => {
  const { container } = render(<SideHustleCalculator />);
  const totalFor = (value: string) => {
    fireEvent.input(container.querySelector('#monthlyExpenses')!, { target: { value } });
    return container.textContent!.match(/Total expenses: [^/]+/)![0];
  };
  const paid = totalFor('100');
  expect(totalFor('-100')).toBe(paid);
});
