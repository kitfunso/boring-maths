import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/preact';
import type { ComponentType } from 'preact';
import BTUCalculator from '../../src/components/calculators/BTUCalculator/BTUCalculator';
import BuyVsRent from '../../src/components/calculators/BuyVsRent/BuyVsRent';
import { CandleWaxCalculator } from '../../src/components/calculators/CandleWaxCalculator/CandleWaxCalculator';
import CalorieCalculator from '../../src/components/calculators/CalorieCalculator/CalorieCalculator';
import ClayShrinkageCalculator from '../../src/components/calculators/ClayShrinkageCalculator/ClayShrinkageCalculator';
import { CO2Calculator } from '../../src/components/calculators/CO2Calculator/CO2Calculator';
import CarBuyLease from '../../src/components/calculators/CarBuyLease/CarBuyLease';
import CollegeROI from '../../src/components/calculators/CollegeROI/CollegeROI';
import CompoundInterestCalculator from '../../src/components/calculators/CompoundInterest/CompoundInterestCalculator';

const type = (root: ParentNode, id: string, value: string) =>
  fireEvent.input(root.querySelector(`#${id}`)!, { target: { value } });

describe('an empty box asks for the value instead of giving a result', () => {
  it.each<[string, ComponentType, string, string]>([
    ['home price', BuyVsRent, 'homePrice', 'Buying Net Worth'],
    ['mortgage term', BuyVsRent, 'mortgageTerm', 'Buying Net Worth'],
    ['height in feet', CalorieCalculator, 'heightFeet', 'Daily Calories'],
    ['age', CalorieCalculator, 'age', 'Daily Calories'],
    ['candle jar height', CandleWaxCalculator, 'height', 'Suggested Wick'],
    ['pot size', ClayShrinkageCalculator, 'size', 'Size Change'],
    ['starting salary', CollegeROI, 'expectedStartingSalary', 'Payback Period'],
    ['vehicle price', CarBuyLease, 'vehiclePrice', 'Recommendation'],
    ['ceiling height', BTUCalculator, 'ceilingHeight', 'Cooling Capacity Needed'],
  ])('%s', (_name, Calculator, id, resultLabel) => {
    const { container } = render(<Calculator />);
    expect(container.textContent).toContain(resultLabel);
    type(container, id, '');
    expect(container.textContent).not.toContain(resultLabel);
    expect(container.textContent).toMatch(/Enter (the|your|a|an|both) /);
    expect(container.textContent).not.toContain('Share');
  });
});

describe('a unit button keeps the thing and changes the number', () => {
  it.each<[string, ComponentType, string[], string, string, string]>([
    ['candle jar', CandleWaxCalculator, ['Direct Volume'], 'container-volume', 'mL', '266.16'],
    ['pot size', ClayShrinkageCalculator, [], 'size', 'cm', '25.4'],
    ['fish tank', CO2Calculator, [], 'tank-volume', 'Liters', '75.708'],
  ])('%s', (_name, Calculator, before, id, button, converted) => {
    const { container, getByText } = render(<Calculator />);
    before.forEach((label) => fireEvent.click(getByText(label)));
    fireEvent.click(getByText(button));
    expect(container.querySelector<HTMLInputElement>(`#${id}`)!.value).toBe(converted);
  });
});

it('shows the exact inches beside the nearest eighth', () => {
  const { container } = render(<ClayShrinkageCalculator />);
  expect(container.textContent).toContain('8¾" (8.80")');
});

it('gives a 376% college return a slow payback, not a no', () => {
  const { container } = render(<CollegeROI />);
  expect(container.textContent).toContain('Pays off, but it takes 16 years');
  expect(container.textContent).not.toContain('Consider alternatives');
  expect(container.textContent).toContain('✓Excellent ROI');
  expect(container.textContent).toContain('⚠️Long payback');
});

it('shares the monthly deposits, and draws year 1 shorter than year 10', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
  const { container, getByText } = render(<CompoundInterestCalculator />);

  fireEvent.click(getByText('Share Result'));
  fireEvent.click(getByText('Copy Result'));
  expect(writeText.mock.lastCall?.join('')).toContain(
    '$10,000 plus $500 a month at 7% for 10 years = $107,144'
  );

  const length = (selector: string) =>
    Array.from(container.querySelectorAll<HTMLElement>(selector), (bar) =>
      parseFloat(bar.style.width)
    );
  const paidIn = length('[title^="Contributions:"]');
  const interest = length('[title^="Interest:"]');
  expect(paidIn[0] + interest[0]).toBeCloseTo(15.8, 1); // 16,955 of 107,144
  expect(paidIn.at(-1)! + interest.at(-1)!).toBeCloseTo(100, 1);
  vi.unstubAllGlobals();
});
