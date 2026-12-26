/** UK work and family calculators: what the screen says must match what the function returns. */

import { describe, it, expect, beforeEach, afterAll, beforeAll, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/preact';
import FreelanceDayRateCalculator from '../../src/components/calculators/FreelanceDayRate/FreelanceDayRateCalculator';
import NurseryCostCalculator from '../../src/components/calculators/NurseryCostCalculator/NurseryCostCalculator';
import GoFullTimeCalculator from '../../src/components/calculators/GoFullTimeCalculator/GoFullTimeCalculator';
import { UKChildBenefitCalculator } from '../../src/components/calculators/UKChildBenefitCalculator';
import { UKEmployerCostCalculator } from '../../src/components/calculators/UKEmployerCostCalculator';
import { UKRedundancyPayCalculator } from '../../src/components/calculators/UKRedundancyPayCalculator';
import { UKStatutoryMaternityPayCalculator } from '../../src/components/calculators/UKStatutoryMaternityPayCalculator';
import { UKStudentLoanCalculator } from '../../src/components/calculators/UKStudentLoanCalculator';
import { UKTaxCalculator } from '../../src/components/calculators/UKTaxCalculator';

beforeAll(() => vi.setSystemTime(new Date('2026-12-24T12:00:00')));
afterAll(() => vi.useRealTimers());

beforeEach(() => localStorage.clear());

const type = (container: Element, id: string, value: string) =>
  fireEvent.input(container.querySelector(`#${id}`)!, { target: { value } });

const textOf = (container: Element) => (container.textContent ?? '').replace(/\s+/g, ' ');

describe('FreelanceDayRateCalculator screen', () => {
  it('recommends the rate to invoice, not the rate left after tax', () => {
    const { container } = render(<FreelanceDayRateCalculator />);
    // US defaults: 75,000 / 235 days = 319.15 to invoice, 223.40 kept at 30% tax.
    expect(textOf(container)).toContain('Your Recommended Day Rate$319');
    expect(textOf(container)).toContain('You keep about $223');
  });

  it('never calls the money for self-funded benefits extra earnings', () => {
    const { container } = render(<FreelanceDayRateCalculator />);
    type(container, 'benefitsValue', '10000');
    expect(textOf(container)).not.toContain('more as a freelancer');
    expect(textOf(container)).toContain('benefits worth $10,000');
  });
});

describe('NurseryCostCalculator screen', () => {
  it('offers only what the England scheme covers: English regions and children from 9 months', () => {
    const { container } = render(<NurseryCostCalculator />);
    const text = textOf(container);
    expect(text).toContain('Rest of England');
    expect(text).not.toContain('Rest of UK');
    expect(text).toContain('9 months to 2 years');
    expect(text).toContain('Scotland, Wales and Northern Ireland have their own schemes');
  });

  // GOV.UK, Free Childcare for Working Parents: the minimum is "before tax" pay, the £100,000 limit
  // is adjusted net income. 16.5 h x £12.71 x 52 = £10,905, or £10,360 after a 5% pension.
  it('asks for pay before pension, because the lower limit counts it that way', () => {
    const { container } = render(<NurseryCostCalculator />);
    const text = textOf(container);
    expect(text).toContain('Enter pay before tax and before pension contributions');
    expect(text).toContain('counts income after pension contributions and Gift Aid');
  });

  it('says that the free hours start in the term after 9 months, not on the day', () => {
    const { container } = render(<NurseryCostCalculator />);
    expect(textOf(container)).toContain('1 January, 1 April or 1 September after your child turns');
  });

  it('does not offer tax credits, which ended on 5 April 2025', () => {
    const { container } = render(<NurseryCostCalculator />);
    expect(textOf(container)).not.toContain('Tax Credits');
  });
});

describe('UKEmployerCostCalculator screen', () => {
  // The description of a Toggle is for screen readers only
  it('shows the rule for each switch in visible text', () => {
    const { container } = render(<UKEmployerCostCalculator />);
    const visible = [...container.querySelectorAll('p')].map((p) => p.textContent).join(' ');
    expect(visible).toContain('no employer NIC on pay up to £50,270 a year');
    expect(visible).toContain('pay bill over £3 million');
    expect(visible).toContain('only if your other staff leave some of it unused');
  });

  it('says that the Employment Allowance is one per employer and not for a sole director', () => {
    const { container } = render(<UKEmployerCostCalculator />);
    const text = textOf(container);
    expect(text).toContain('one £10,500 allowance per employer');
    expect(text).toContain('only employee is its one director cannot claim');
    expect(text).not.toContain('Available to most small employers');
  });
});

describe('UKChildBenefitCalculator screen', () => {
  it('asks for income after pension payments and Gift Aid, which is what the charge uses', () => {
    const { container } = render(<UKChildBenefitCalculator />);
    expect(textOf(container)).toContain('less your pension payments and Gift Aid');
    // GOV.UK, Adjusted net income: "for every £1 of pension contribution you made, take £1.25"
    expect(textOf(container)).toContain('Take off £1.25 for each £1');
  });

  it.each([
    { income: '60100', shown: false },
    { income: '70000', shown: true },
    { income: '85000', shown: true },
  ])('shows the pension box only when it saves a charge: £$income', ({ income, shown }) => {
    const { container } = render(<UKChildBenefitCalculator />);
    type(container, 'annualIncome', income);
    expect(textOf(container).includes('Pension Sacrifice Strategy')).toBe(shown);
  });
});

describe('UKTaxCalculator screen', () => {
  // GOV.UK, What your tax code means, S: "taxed using the rates in Scotland"
  it('says that a Scottish tax code has the Scottish rates, until Scotland is chosen', () => {
    const { container, getByRole } = render(<UKTaxCalculator />);
    const note = 'starts with S has the Scottish rates, so the result uses them';
    expect(textOf(container)).not.toContain(note);
    type(container, 'taxCode', 'S1257L');
    expect(textOf(container)).toContain(note);
    fireEvent.click(getByRole('radio', { name: 'Scotland' }));
    expect(textOf(container)).not.toContain(note);
  });
});

describe('UKStudentLoanCalculator screen', () => {
  it('says how the threshold grows and when extra payments help', () => {
    const { container, getByRole } = render(<UKStudentLoanCalculator />);
    expect(textOf(container)).toContain('threshold stays at £29,385 until April 2030');
    expect(textOf(container)).toContain('Extra payments only save you money if you would clear');
    fireEvent.click(getByRole('radio', { name: 'Plan 5' }));
    expect(textOf(container)).toContain('We assume that the repayment threshold grows as fast');
  });

  // £50,000 owed on £60,000 pay clears in year 25 while the threshold grows as fast as the pay
  it('says that a higher threshold can end in a write-off, before it speaks of overpaying', () => {
    const { container } = render(<UKStudentLoanCalculator />);
    type(container, 'annualSalary', '60000');
    const text = textOf(container);
    expect(text).toContain("You'll Repay in Full");
    expect(text).toContain('part of the loan may be written off');
    expect(text).not.toContain('might save you money');
  });
});

describe('GoFullTimeCalculator screen', () => {
  // Default living costs are $4,000 a month; the text under the buttons says 3, 6 and 12 months
  it.each([
    { risk: 'Aggressive', needed: '$12,000' },
    { risk: 'Conservative', needed: '$48,000' },
  ])('sets the savings goal to the months that $risk names: $needed', ({ risk, needed }) => {
    const { container, getByRole } = render(<GoFullTimeCalculator />);
    fireEvent.click(getByRole('radio', { name: risk }));
    expect(textOf(container)).toContain(`Savings: $25,000 / ${needed}`);
  });
});

describe('GoFullTimeCalculator words', () => {
  it('asks for side income after tax and for costs that the employer pays now', () => {
    const text = textOf(render(<GoFullTimeCalculator />).container);
    expect(text).toContain('Current Monthly Side Income (After-Tax)');
    expect(text).toContain('Add what your employer pays for now');
    expect(text).toContain('80% of your side income');
    expect(text).not.toContain('15-30% higher effective rate');
  });

  it('does not blame the growth rate when there is no side income yet', () => {
    const { container } = render(<GoFullTimeCalculator />);
    type(container, 'monthlySideIncome', '0');
    expect(textOf(container)).not.toContain('Growth rate too low');
    expect(textOf(container)).toContain('Enter a side income first');
    expect(textOf(container)).not.toMatch(/NaN|Infinity/);
  });

  it('shows a growth rate of 7 as 7', () => {
    const { container } = render(<GoFullTimeCalculator />);
    type(container, 'monthlyGrowthRate', '7');
    expect(container.querySelector<HTMLInputElement>('#monthlyGrowthRate')?.value).toBe('7');
  });
});

describe('statutory pay hints', () => {
  it('asks for the average pay over about 8 weeks for maternity pay, not for one week', () => {
    const { container } = render(<UKStatutoryMaternityPayCalculator />);
    expect(textOf(container)).toContain('average weekly pay before tax over about 8 weeks');
  });

  it('says that Northern Ireland has its own redundancy limit', () => {
    const { container } = render(<UKRedundancyPayCalculator />);
    expect(textOf(container)).toContain('In Northern Ireland the limit is £783');
  });
});
