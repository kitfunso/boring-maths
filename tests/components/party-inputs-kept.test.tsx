/** A change of currency used to put the whole party back to the defaults. */

import { describe, it, expect, beforeEach } from 'vitest';
import type { ComponentType } from 'preact';
import { render, fireEvent, act } from '@testing-library/preact';
import BirthdayPartyBudget from '../../src/components/calculators/BirthdayPartyBudget/BirthdayPartyBudget';
import GraduationPartyPlanner from '../../src/components/calculators/GraduationPartyPlanner/GraduationPartyPlanner';
import WeddingBudget from '../../src/components/calculators/WeddingBudget/WeddingBudget';

function pickCurrency(container: ParentNode, currency: string): void {
  const select = container.querySelector('select') as HTMLSelectElement;
  act(() => {
    select.value = currency;
    fireEvent(select, new Event('change', { bubbles: true }));
  });
}

function setFirst(container: ParentNode, selector: string, value: string): void {
  const input = container.querySelector(selector) as HTMLInputElement;
  act(() => {
    input.value = value;
    fireEvent(input, new Event('input', { bubbles: true }));
  });
}

beforeEach(() => localStorage.clear());

describe('party calculators keep the party when the currency changes', () => {
  it.each<[string, ComponentType, string, string]>([
    // 25 kids: 300 food, 32 x 3 cake, 60 + 28 decorations, 120, 200 bags, 20 invitations
    ['birthday', BirthdayPartyBudget, '25', '£824'],
    ['graduation', GraduationPartyPlanner, '120', '£1,920'],
    ['wedding budget', WeddingBudget, '150', '£133'],
  ])('%s', (_name, Calculator, guests, expected) => {
    const { container } = render(<Calculator />);
    setFirst(container, 'input[type="range"]', guests);
    pickCurrency(container, 'GBP');
    expect((container.querySelector('input[type="range"]') as HTMLInputElement).value).toBe(guests);
    expect(container.textContent).toContain(expected);
  });

  it('keeps a typed wedding budget', () => {
    const { container } = render(<WeddingBudget />);
    setFirst(container, '#totalBudget', '45000');
    pickCurrency(container, 'GBP');
    expect((container.querySelector('#totalBudget') as HTMLInputElement).value).toBe('45000');
  });
});
