/** Wrong or silent results that readers met on the savings, side hustle and Singapore pages. */

import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/preact';
import type { ComponentType } from 'preact';
import SavingsGoalCalculator from '../../src/components/calculators/SavingsGoal/SavingsGoalCalculator';
import SideHustleCalculator from '../../src/components/calculators/SideHustle/SideHustleCalculator';
import SingaporeAWSBonus from '../../src/components/calculators/SingaporeAWSBonus/SingaporeAWSBonus';
import SingaporeNoticePeriod from '../../src/components/calculators/SingaporeNoticePeriod/SingaporeNoticePeriod';
import { getDefaultInputs as dutyDefaults } from '../../src/components/calculators/SingaporeSellerStampDuty/calculations';
import SingaporeSellerStampDuty from '../../src/components/calculators/SingaporeSellerStampDuty/SingaporeSellerStampDuty';
import { formatSgd } from '../../src/lib/formatSgd';

const open = (Calculator: ComponentType) => {
  const page = render(<Calculator />);
  const type = (id: string, value: string) =>
    fireEvent.input(page.container.querySelector(`[id="${id}"]`)!, { target: { value } });
  return { ...page, type, text: () => page.container.textContent ?? '' };
};

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

it('a weekly saving of $3.32 is not rounded to $3', () => {
  const page = open(SavingsGoalCalculator);
  page.type('goalAmount', '2500');
  fireEvent.input(page.getByRole('slider'), { target: { value: '10' } });
  fireEvent.click(page.getByRole('radio', { name: 'Weekly' }));
  expect(page.text()).toContain('$3.32');
});

describe('a box that cannot be used gives a question, not a result', () => {
  it.each([
    ['hours', SideHustleCalculator, 'hoursPerWeek', '0', 'Enter your hours', 'vs main job'],
    ['tax rate', SideHustleCalculator, 'taxRate', '150', 'Enter your tax rate', 'Net Profit'],
    ['0 days', SingaporeNoticePeriod, 'workingDaysPerWeek', '0', 'Enter 1 to 7', 'Daily rate of'],
    ['10 days', SingaporeNoticePeriod, 'workingDaysPerWeek', '10', 'Enter 1 to 7', 'S$1'],
    [
      'bought',
      SingaporeSellerStampDuty,
      'purchaseDate',
      '',
      'Enter the purchase date',
      'only covers',
    ],
    ['sold', SingaporeSellerStampDuty, 'saleDate', '', 'Enter the date of sale', 'Holding period'],
  ])('%s', (_name, Calculator, id, value, question, nonsense) => {
    const page = open(Calculator);
    page.type(id, value);
    expect(page.text()).toContain(question);
    expect(page.text()).not.toContain(nonsense);
    expect(page.queryByRole('button', { name: /share/i })).toBeNull();
  });
});

it('AWS says that it counts 365 days at most', () => {
  const page = open(SingaporeAWSBonus);
  expect(page.text()).not.toContain('at most');
  page.type('daysWorked', '500');
  expect(page.text()).toContain('We count 365 days at most.');
});

it.each([
  [5000, 2, 'S$5,000.00'],
  [-2307.69, 2, '-S$2,307.69'],
  [228200, 0, 'S$228,200'],
])('Singapore dollars: %d with %d decimals is %s', (value, decimals, text) => {
  expect(formatSgd(value, decimals)).toBe(text);
});

it('the sale date starts as today at 07:30 in Singapore', () => {
  vi.stubEnv('TZ', 'Asia/Singapore');
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-24T23:30:00Z'));
  expect(dutyDefaults().saleDate).toBe('2026-12-25');
});
