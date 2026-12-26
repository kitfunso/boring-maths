/** CardPerksCalculator island - render smoke test plus the no-advice copy gate (RAO 2001 art. 36A). */

import { beforeEach, describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { render, fireEvent, within } from '@testing-library/preact';
import CardPerksCalculator from '../../src/components/calculators/CardPerksCalculator/CardPerksCalculator';
import { computeResults } from '../../src/components/calculators/CardPerksCalculator/calculations';
import { buildDefaultInputs } from '../../src/components/calculators/CardPerksCalculator/types';
import { DEFAULT_ASSUMPTIONS } from '../../src/components/calculators/CardPerksCalculator/data/pointValues';
import { CARDS } from '../../src/components/calculators/CardPerksCalculator/data/cards';

const FORBIDDEN_COPY = /best card|recommend|you should/i;

// The island keeps its state in localStorage and in the query string.
beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, '', '/');
});

describe('CardPerksCalculator', () => {
  it('mounts and shows a heading', () => {
    const { getByText } = render(<CardPerksCalculator />);
    expect(getByText('Card Rewards & Perks Calculator')).toBeTruthy();
  });

  it('says under the headline that an estimate has conditions, and Chase names its two', () => {
    const { getByText } = render(<CardPerksCalculator />);
    expect(getByText(/assumes that you meet the card's conditions/)).toBeTruthy();
    const chase = CARDS.find((c) => c.id === 'chase-debit')?.notes.join(' ');
    expect(chase).toMatch(/at least 15 payments/);
    expect(chase).toMatch(/at least GBP1,000 in Chase savers/);
  });

  it('shows one table row per ranked card', () => {
    const expected = computeResults(buildDefaultInputs(DEFAULT_ASSUMPTIONS), CARDS).ranked.length;
    const { container } = render(<CardPerksCalculator />);
    const rows = container.querySelectorAll('table tbody tr');
    expect(rows.length).toBe(expected);
  });

  it('says why a debit card shows no interest once a balance is carried', () => {
    const { container, getByLabelText } = render(<CardPerksCalculator />);
    expect(container.textContent).not.toContain('cannot carry a balance');
    fireEvent.click(getByLabelText('I clear my balance in full every month'));
    expect(container.textContent).toContain('cannot carry a balance');
  });

  it('leads with a shortlist and keeps the inputs and the full table collapsed', () => {
    const { container } = render(<CardPerksCalculator />);

    const tiles = container.querySelectorAll('button[aria-controls^="shortlist-breakdown-"]');
    expect(tiles.length).toBe(3);

    const summaries = Array.from(container.querySelectorAll('details > summary')).map(
      (s) => s.textContent ?? ''
    );
    expect(summaries.some((t) => t.startsWith('Edit your numbers'))).toBe(true);
    expect(summaries.some((t) => t.startsWith('Compare all cards'))).toBe(true);

    for (const details of container.querySelectorAll('details')) {
      expect((details as HTMLDetailsElement).open).toBe(false);
    }
  });

  it('reveals a shortlist breakdown only when asked', () => {
    const { container } = render(<CardPerksCalculator />);
    const tile = () =>
      container.querySelector<HTMLButtonElement>(
        'button[aria-controls^="shortlist-breakdown-"]'
      ) as HTMLButtonElement;

    const panelId = tile().getAttribute('aria-controls') as string;
    expect(tile().getAttribute('aria-expanded')).toBe('false');
    expect(document.getElementById(panelId)).toBeNull();

    fireEvent.click(tile());

    expect(tile().getAttribute('aria-expanded')).toBe('true');
    expect(document.getElementById(panelId)?.textContent).toContain('Welcome bonus');
  });

  it('changing a spend input changes a rendered net value', () => {
    const { container } = render(<CardPerksCalculator />);
    const before = container.querySelector('table tbody')?.textContent;
    const groceries = container.querySelector<HTMLInputElement>('#spend-groceries');
    expect(groceries).toBeTruthy();
    fireEvent.input(groceries as HTMLInputElement, { target: { value: '50000' } });
    const after = container.querySelector('table tbody')?.textContent;
    expect(after).not.toBe(before);
  });

  it('moves the voucher value with the airline point value until the user types one', () => {
    const { container } = render(<CardPerksCalculator />);
    const voucher = () => container.querySelector<HTMLInputElement>('#voucherValue')!;
    const slide = (value: string) =>
      fireEvent.change(container.querySelector('input[type="range"]')!, { target: { value } });
    expect(voucher().value).toBe('550');

    slide('0.5');
    expect(voucher().value).toBe('275'); // 55,000 Avios at 0.5p

    fireEvent.input(voucher(), { target: { value: '1760' } });
    slide('2');
    expect(voucher().value).toBe('1760');
  });

  it('colours the headline net value red once the top card loses money', () => {
    // Every credit card with a lounge charges a foreign fee, so heavy spend abroad sinks them all.
    const loungeCredit = {
      ...buildDefaultInputs(DEFAULT_ASSUMPTIONS),
      types: ['credit'] as const,
      loungeOnly: true,
      spendAbroad: 50000,
    };
    const topNet = Math.max(
      ...computeResults(loungeCredit, CARDS).ranked.map((r) => r.breakdown.net)
    );
    expect(topNet).toBeLessThan(0);

    const { container, getByRole, getByLabelText } = render(<CardPerksCalculator />);
    const headline = () =>
      getByRole('group', { name: 'Highest net value' }).querySelector('.tabular-nums');
    expect(headline()?.className).toContain('text-emerald-400');

    const chips = getByRole('group', { name: 'Filter by card type' });
    fireEvent.click(within(chips).getByRole('button', { name: 'Credit card' }));
    fireEvent.click(getByLabelText('Lounge access only'));
    fireEvent.input(container.querySelector('#spendAbroad')!, { target: { value: '50000' } });
    expect(headline()?.textContent).toMatch(/^-£/);
    expect(headline()?.className).toContain('text-rose-400');
    expect(headline()?.className).not.toContain('text-emerald-400');
  });
});

describe('CardPerksCalculator copy gate', () => {
  it('the page and island never suggest a specific card or mention AffiliateBox', () => {
    const islandSource = readFileSync(
      'src/components/calculators/CardPerksCalculator/CardPerksCalculator.tsx',
      'utf-8'
    );
    const pageSource = readFileSync('src/pages/calculators/card-rewards-calculator.astro', 'utf-8');
    for (const source of [islandSource, pageSource]) {
      expect(source).not.toMatch(FORBIDDEN_COPY);
      expect(source).not.toContain('AffiliateBox');
    }
  });
});
