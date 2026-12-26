/** Labels and table rows of the UK property calculators must match the figures beside them. */

import { describe, it, expect, beforeEach } from 'vitest';
import { render, fireEvent, screen } from '@testing-library/preact';
import type { ComponentType } from 'preact';
import SDLTCalculator from '../../src/components/calculators/SDLTCalculator/SDLTCalculator';
import LBTTCalculator from '../../src/components/calculators/LBTTCalculator/LBTTCalculator';
import UKStampDutyCalculator from '../../src/components/calculators/UKStampDutyCalculator/UKStampDutyCalculator';

const money = (text: string | null | undefined) => Number((text ?? '').replace(/[^\d-]/g, ''));

describe('UK property calculator labels', () => {
  beforeEach(() => localStorage.clear());

  it('SDLT names the 5% additional property rate', () => {
    render(<SDLTCalculator />);
    fireEvent.click(screen.getByRole('button', { name: /additional property/i }));
    expect(screen.getByText('Additional property (5%)')).toBeTruthy();
  });

  it.each<[string, ComponentType, string[]]>([
    ['LBTT', LBTTCalculator, ['Additional Property']],
    ['UK stamp duty, Scotland', UKStampDutyCalculator, ['Scotland', 'Additional Property']],
  ])('%s table rows add up to the total with ADS', (_name, Calculator, buttons) => {
    const { container } = render(<Calculator />);
    for (const name of buttons) {
      fireEvent.click(screen.getByRole('button', { name: new RegExp(name, 'i') }));
    }
    const amounts = Array.from(container.querySelectorAll('table tr'))
      .map((row) => row.querySelector('td:last-child'))
      .filter((cell) => cell !== null)
      .map((cell) => money(cell?.textContent));
    const total = amounts.pop();
    expect(total).toBeGreaterThan(0);
    expect(amounts.reduce((sum, amount) => sum + amount, 0)).toBe(total);
  });
});
