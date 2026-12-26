/** The ADS flag set by "Additional Property" must not stay on for the next buyer type. */

import { describe, it, expect, beforeEach } from 'vitest';
import { render, fireEvent, screen } from '@testing-library/preact';
import ADSCalculator from '../../src/components/calculators/ADSCalculator/ADSCalculator';

describe('ADS calculator buyer type', () => {
  beforeEach(() => localStorage.clear());

  it.each([
    ['Moving Home', '£2,100'],
    ['First-time Buyer', '£1,500'],
  ])('Additional Property then %s at £250,000 owes %s', (buyer, tax) => {
    render(<ADSCalculator />);
    fireEvent.click(screen.getByRole('button', { name: 'Additional Property' }));
    fireEvent.click(screen.getByRole('button', { name: buyer }));
    expect(screen.getByText('Total Tax Due').nextElementSibling?.textContent).toBe(tax);
  });

  it('keeps ADS on when the user switched it on before choosing Moving Home', () => {
    render(<ADSCalculator />);
    fireEvent.click(screen.getByRole('button', { name: 'First-time Buyer' }));
    fireEvent.click(screen.getByRole('switch'));
    fireEvent.click(screen.getByRole('button', { name: 'Moving Home' }));
    expect(screen.getByText('Total Tax Due').nextElementSibling?.textContent).toBe('£22,100');
  });

  it('does not say ADS applies below £40,000', () => {
    const { container } = render(<ADSCalculator />);
    fireEvent.click(screen.getByRole('button', { name: 'Additional Property' }));
    fireEvent.input(container.querySelector('#propertyPrice')!, { target: { value: '39999' } });
    expect(screen.queryByText('Additional Dwelling Supplement Applies')).toBeNull();
  });
});
