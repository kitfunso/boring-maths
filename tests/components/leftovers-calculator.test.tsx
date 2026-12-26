/** The page used to print the escape code of the degree sign, and to bin food cooked an hour ago. */

import { describe, it, expect, beforeEach } from 'vitest';
import { act, render, fireEvent, screen } from '@testing-library/preact';
import LeftoversCalculator from '../../src/components/calculators/LeftoversCalculator/LeftoversCalculator';

beforeEach(() => localStorage.clear());

describe('leftovers calculator on screen', () => {
  it('shows degrees as a sign, not as an escape code', () => {
    const { container } = render(<LeftoversCalculator />);
    expect(container.textContent).toContain('at 40°F / 4°C');
    expect(container.textContent).not.toContain('\\u00');
  });

  it('gives the shorter UK limits beside the US days', () => {
    const { container } = render(<LeftoversCalculator />);
    expect(container.textContent).toContain('cooked rice within 24 hours');
  });

  it('asks for hours on the counter and counts from them', () => {
    const { container } = render(<LeftoversCalculator />);
    fireEvent.click(screen.getByText('Counter (Room Temp)'));
    expect(container.textContent).toContain('1 hour left');

    fireEvent.input(container.querySelector('#hoursOnCounter') as HTMLInputElement, {
      target: { value: '3' },
    });
    expect(container.textContent).toContain('Discard - Not Safe');
  });

  // https://www.foodstandards.gov.scot/consumers/food-safety/at-home/rice
  it('gives the UK advice for cooked rice only', () => {
    const { container } = render(<LeftoversCalculator />);
    expect(container.textContent).not.toContain('UK advice: eat');

    const select = container.querySelector('#foodCategory') as HTMLSelectElement;
    act(() => {
      select.value = 'cooked-rice';
      fireEvent(select, new Event('change', { bubbles: true }));
    });

    expect(container.textContent).toContain('UK advice: eat within 24 hours.');
  });

  it('does not call food from the future safe', () => {
    const { container } = render(<LeftoversCalculator />);
    fireEvent.input(container.querySelector('#preparedDate') as HTMLInputElement, {
      target: { value: '2999-01-10' },
    });
    expect(container.textContent).toContain('Enter a date that is not after today.');
    expect(container.textContent).not.toContain('Safe to Eat');
  });
});
