/** What the EU and Singapore calculators print, for faults that sit in the component and not in calculations.ts. */

import { afterEach, describe, it, expect, vi } from 'vitest';
import { render, fireEvent, act } from '@testing-library/preact';
import EUVATCalculator from '../../src/components/calculators/EUVATCalculator/EUVATCalculator';
import EUSalaryCalculator from '../../src/components/calculators/EUSalaryCalculator/EUSalaryCalculator';
import SingaporeSellerStampDuty from '../../src/components/calculators/SingaporeSellerStampDuty/SingaporeSellerStampDuty';

function type(container: Element, selector: string, value: string): void {
  const input = container.querySelector<HTMLInputElement>(selector);
  if (!input) throw new Error(`no ${selector}`);
  fireEvent.input(input, { target: { value } });
}

// fireEvent.change is renamed to input once preact/compat is loaded, which a select ignores.
function choose(container: Element, selector: string, value: string): void {
  const select = container.querySelector<HTMLSelectElement>(selector);
  if (!select) throw new Error(`no ${selector}`);
  act(() => {
    select.value = value;
    fireEvent(select, new Event('change', { bubbles: true }));
  });
}

describe('EU salary calculator', () => {
  afterEach(() => vi.useRealTimers());

  it('shows 0%, not NaN, when the salary box is empty', () => {
    const { container } = render(<EUSalaryCalculator />);
    type(container, '#grossSalary', '');
    expect(container.textContent).not.toContain('NaN');
  });

  it('keeps each bar in its box when a Belgian wage bonus is more than the tax', () => {
    const { container } = render(<EUSalaryCalculator />);
    choose(container, '#country', 'BE');
    type(container, '#grossSalary', '20000');
    const widths = Array.from(container.querySelectorAll<HTMLElement>('[style*="width"]')).map(
      (bar) => bar.style.width
    );
    expect(widths).toEqual(['100%', '0%', '0%']);
  });

  it('compares euro countries only when the salary is in euro', () => {
    const { container } = render(<EUSalaryCalculator />);
    expect(container.querySelector('table')).not.toBeNull();
    choose(container, '#country', 'PL');
    expect(container.querySelector('table')).toBeNull();
  });

  it.each([
    ['DE', '€50,000'],
    // Another currency starts with its example salary
    ['DK', 'DKK 600,000'],
  ])('prints the gross salary of %s with English commas: %s', (country, gross) => {
    const { container } = render(<EUSalaryCalculator />);
    choose(container, '#country', country);
    expect(container.textContent?.replace(/\u00a0/g, ' ')).toContain(gross);
  });

  it('marks the countries that still use 2026 rates in 2027', () => {
    vi.setSystemTime(new Date('2027-01-01T12:00:00'));
    const { container } = render(<EUSalaryCalculator />);
    const marked = Array.from(container.querySelectorAll('tbody td:first-child'))
      .map((cell) => cell.textContent)
      .filter((text) => text?.includes('2026 rates'));
    expect(marked.sort()).toEqual(['Belgium2026 rates', 'Italy2026 rates', 'Portugal2026 rates']);
  });
});

describe('Singapore seller stamp duty calculator', () => {
  it.each([
    ['', 'Enter the purchase date'],
    ['2017-03-10', 'only covers properties purchased on or after 11 March 2017'],
  ])('with purchase date "%s" says "%s"', (date, message) => {
    const { container } = render(<SingaporeSellerStampDuty />);
    type(container, '#purchaseDate', date);
    expect(container.textContent).toContain(message);
  });
});

describe('EU VAT calculator', () => {
  it('uses the typed VAT amount as VAT in the country table too', () => {
    const { container, getByText } = render(<EUVATCalculator />);
    fireEvent.click(getByText('From VAT Amount'));
    type(container, '#amount', '25');
    const sweden = Array.from(container.querySelectorAll('tr')).find((row) =>
      row.textContent?.includes('Sweden')
    );
    // 25 of VAT at 25% belongs to a net price of 100
    expect(sweden?.textContent).toContain('100.00');
  });
});
