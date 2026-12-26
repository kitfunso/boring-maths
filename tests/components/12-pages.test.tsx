/** Wrong or silent results that readers met on the tipping, tool, trades and UK money pages. */

import { expect, it } from 'vitest';
import { act, fireEvent, render } from '@testing-library/preact';
import type { ComponentType } from 'preact';
import TippingGuideCalculator from '../../src/components/calculators/TippingGuideCalculator/TippingGuideCalculator';
import { ToolDeflectionCalculator } from '../../src/components/calculators/ToolDeflectionCalculator/ToolDeflectionCalculator';
import UK100kTaxTrapCalculator from '../../src/components/calculators/UK100kTaxTrapCalculator/UK100kTaxTrapCalculator';
import UKCapitalGainsTaxCalculator from '../../src/components/calculators/UKCapitalGainsTaxCalculator/UKCapitalGainsTaxCalculator';
import UKChildBenefitCalculator from '../../src/components/calculators/UKChildBenefitCalculator/UKChildBenefitCalculator';

const open = (Calculator: ComponentType) => {
  const page = render(<Calculator />);
  const box = (id: string) => page.container.querySelector<HTMLInputElement>(`[id="${id}"]`)!;
  return {
    ...page,
    box,
    type: (id: string, value: string) => fireEvent.input(box(id), { target: { value } }),
    // A select ignores fireEvent.change once preact/compat is loaded.
    choose: (id: string, value: string) => {
      box(id).value = value;
      act(() => void box(id).dispatchEvent(new Event('change', { bubbles: true })));
    },
    pick: (name: string) => fireEvent.click(page.getByRole('radio', { name })),
    text: () => page.container.textContent ?? '',
  };
};

it('a cutting force of 10 lbs is the same force in newtons, and 10 lbs again on the way back', () => {
  const page = open(ToolDeflectionCalculator);
  page.pick('Direct Force');
  page.pick('N');
  expect(Number(page.box('cutting-force').value)).toBeCloseTo(44.482, 2);
  expect(page.text()).toContain('Over the 0.1% Limit');
  page.pick('lbs');
  expect(page.box('cutting-force').value).toBe('10');
});

it('a tool that bends 3 times as much shows a number 3 times as large, in one unit', () => {
  const page = open(ToolDeflectionCalculator);
  expect(page.text()).toContain('0.657 mil');
  page.choose('tool-material', 'hss');
  expect(page.text()).toContain('1.905 mil');
  page.pick('mm');
  expect(page.text()).toContain('48.39 μm');
  expect(page.text()).not.toContain('lbs/inch');
});

it.each([
  ['70000', '70000', 'You: £10,000. Your partner: £10,000.'],
  ['30000', '70000', 'entirely: Your partner: £10,000. This'],
  ['70000', '0', 'entirely: You: £10,000. This'],
])('child benefit: incomes of £%s and £%s name who pays into a pension', (you, partner, words) => {
  const page = open(UKChildBenefitCalculator);
  page.type('annualIncome', you);
  page.type('partnerIncome', partner);
  expect(page.text()).toContain(words);
});

it.each([
  ['165000', '60', 'allowance is £60,000 and this pension is £39,000 above it'],
  ['500000', '5', 'allowance is £10,000 and this pension is £15,000 above it'],
])(
  'a salary of £%s with %s percent pension warns about the allowance',
  (salary, percent, words) => {
    const page = open(UK100kTaxTrapCalculator);
    expect(page.text()).not.toContain('above the annual allowance');
    page.type('grossSalary', salary);
    page.type('currentPension', percent);
    expect(page.text()).toContain(words);
  }
);

it('a sale below the purchase price shows the loss, and no sale price shows a question', () => {
  const page = open(UKCapitalGainsTaxCalculator);
  page.type('salePrice', '150000');
  expect(page.text()).toContain('Loss: £55,000');
  page.type('salePrice', '');
  expect(page.text()).toContain('Enter the sale price');
  expect(page.text()).not.toContain('Loss:');
});

it('a tip in fixed amounts is not counted in the total, and Japan gets no word of an extra tip', () => {
  const page = open(TippingGuideCalculator);
  page.choose('serviceType', 'hotel');
  expect(page.text()).toContain('Bill Before Tip');
  expect(page.text()).not.toContain('Suggested Total');
  page.choose('country', 'Japan');
  expect(page.text()).toContain('Suggested Total');
  expect(page.text()).not.toContain('additional tip');
});
