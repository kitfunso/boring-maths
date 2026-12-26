/** A currency change must keep the sizes that the user typed; only the currency and its prices change. */

import { describe, expect, it } from 'vitest';
import { act, fireEvent, render } from '@testing-library/preact';
import type { ComponentType } from 'preact';
import FenceCalculator from '../../src/components/calculators/FenceCalculator/FenceCalculator';
import FlooringCalculator from '../../src/components/calculators/FlooringCalculator/FlooringCalculator';
import MulchCalculator from '../../src/components/calculators/MulchCalculator/MulchCalculator';
import PaintCalculator from '../../src/components/calculators/PaintCalculator/PaintCalculator';
import SquareFootageCalculator from '../../src/components/calculators/SquareFootageCalculator/SquareFootageCalculator';
import TileCalculator from '../../src/components/calculators/TileCalculator/TileCalculator';

// [name, calculator, id of a price field, its GBP default]
const CALCULATORS: [string, ComponentType, string | null, string][] = [
  ['Fence', FenceCalculator, '#pricePerPanel', '60'],
  ['Flooring', FlooringCalculator, '#pricePerSqft', '2.5'],
  ['Mulch', MulchCalculator, '#pricePerCubicYard', '25'],
  ['Paint', PaintCalculator, null, ''],
  ['SquareFootage', SquareFootageCalculator, '#pricePerUnit', '4'],
  ['Tile', TileCalculator, '#tilePrice', '4'],
];

// fireEvent.change is renamed to input once preact/compat is loaded, which a select ignores.
function send(el: HTMLInputElement | HTMLSelectElement, type: string, value: string): void {
  act(() => {
    el.value = value;
    fireEvent(el, new Event(type, { bubbles: true }));
  });
}

function chooseCurrency(container: ParentNode, currency: string): void {
  send(
    container.querySelector<HTMLSelectElement>('select[aria-label="Select currency"]')!,
    'change',
    currency
  );
}

const field = (container: ParentNode, selector: string): HTMLInputElement =>
  container.querySelector<HTMLInputElement>(selector)!;

describe.each(CALCULATORS)('%s currency change', (_name, Calculator, price, gbpPrice) => {
  it('keeps the size and sets the new prices', () => {
    const { container, queryByText } = render(<Calculator />);
    const costToggle = queryByText('Show cost estimate');
    if (costToggle) act(() => void fireEvent.click(costToggle));

    chooseCurrency(container, 'USD');
    send(field(container, 'input[inputmode="decimal"]'), 'input', '37');
    chooseCurrency(container, 'GBP');

    expect(field(container, 'input[inputmode="decimal"]').value).toBe('37');
    if (price) expect(field(container, price).value).toBe(gbpPrice);
  });
});

it('keeps the fence material and sets its prices in the new currency', () => {
  const { container, getByText } = render(<FenceCalculator />);

  chooseCurrency(container, 'USD');
  act(() => void fireEvent.click(getByText('Vinyl')));
  chooseCurrency(container, 'GBP');

  expect(field(container, '#pricePerPanel').value).toBe('120');
});

it('gives the default price per square metre when the sizes are in metres', () => {
  const { container, getByText } = render(<SquareFootageCalculator />);
  act(() => void fireEvent.click(getByText('Show cost estimate')));
  chooseCurrency(container, 'USD');
  act(() => void fireEvent.click(getByText('Metres')));

  chooseCurrency(container, 'GBP');

  // £4 per square foot
  expect(field(container, '#pricePerUnit').value).toBe('43.06');
});
