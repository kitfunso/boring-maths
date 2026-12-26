import { fireEvent, render, screen } from '@testing-library/preact';
import { beforeEach, describe, expect, it } from 'vitest';
import PizzaDoughCalculator from '../../src/components/calculators/PizzaDoughCalculator/PizzaDoughCalculator';
import USMortgageCalculator from '../../src/components/calculators/USMortgageCalculator/USMortgageCalculator';
import SideHustleCalculator from '../../src/components/calculators/SideHustle/SideHustleCalculator';
import { CandleWaxCalculator } from '../../src/components/calculators/CandleWaxCalculator/CandleWaxCalculator';

const native = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!;
/** What the visitor sees in the box; `value` gives the number that was read. */
const shown = (box: HTMLInputElement): string => native.get!.call(box);

function type(box: HTMLInputElement, ...texts: string[]): string[] {
  box.focus();
  return texts.map((text) => {
    native.set!.call(box, text);
    fireEvent.input(box);
    return shown(box);
  });
}

describe('typing in a number box', () => {
  beforeEach(() => localStorage.clear());

  const rateBox = () => {
    render(<USMortgageCalculator />);
    return screen.getByLabelText(/interest rate/i) as HTMLInputElement;
  };

  it('keeps "4.0" on the way to 4.05 instead of putting the cursor in front of a 4', () => {
    expect(type(rateBox(), '4', '4.0', '4.05')).toEqual(['4', '4.0', '4.05']);
  });

  it('keeps a comma while the user types and shows the number it read afterwards', () => {
    const rate = rateBox();
    expect(type(rate, '6', '6,', '6,5')).toEqual(['6', '6,', '6,5']);
    expect(rate.value).toBe('6.5');
    rate.blur();
    expect(shown(rate)).toBe('6.5');
  });

  it('leaves a cleared box empty, and shows the number in the sum when the user leaves', () => {
    render(<CandleWaxCalculator />);
    const jars = document.querySelector('#number-of-containers') as HTMLInputElement;
    // The jar count is a whole number of 1 or more: 3.75 read 135 before
    expect(type(jars, '', '3', '3.', '3.7', '3.75')).toEqual(['', '3', '3.', '3.7', '3.75']);
    jars.blur();
    expect(shown(jars)).toBe('3');
    type(jars, '');
    jars.blur();
    expect(shown(jars)).toBe('1');
  });

  it('shows the 12.5 percent tax that the sum uses, not a rounded 13', () => {
    render(<SideHustleCalculator />);
    const tax = document.querySelector('#taxRate') as HTMLInputElement;
    type(tax, '12.5');
    tax.blur();
    expect(shown(tax)).toBe('12.5');
  });

  it('leaves a cleared box clear until the user leaves it: a forced 1 turned 4 into 14', () => {
    render(<PizzaDoughCalculator />);
    const pizzas = screen.getByLabelText(/number of pizzas/i) as HTMLInputElement;
    const type = (text: string) => {
      native.set!.call(pizzas, text);
      fireEvent.input(pizzas);
    };
    pizzas.focus();
    type('');
    expect(pizzas.value).toBe('');
    fireEvent.keyDown(pizzas, { key: 'ArrowUp' });
    expect(pizzas.value).toBe('1');
    type('');
    pizzas.blur();
    expect(pizzas.value).toBe('1');
  });

  it('reads 5 after a cleared count box, not the least value 1 in front of the 5', () => {
    render(<CandleWaxCalculator />);
    const count = screen.getByLabelText(/number of containers/i) as HTMLInputElement;
    const type = (text: string) => {
      native.set!.call(count, text);
      fireEvent.input(count);
    };
    count.focus();
    type('6');
    type('');
    expect(count.value).toBe('');
    type('5');
    expect(count.value).toBe('5');
    type('');
    count.blur();
    expect(count.value).toBe('1'); // the number that the sum uses
  });
});
