/** Figures in the UK work and family pages and guides must match their calculator or the official page. */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const page = (name: string) =>
  readFileSync(`src/pages/${name}.astro`, 'utf8')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ');

/** [page, text that was wrong, text that is right] */
const FIGURES: [string, string, string][] = [
  // 60,000 / 232 working days = 258.62
  ['calculators/freelance-day-rate-calculator', '£350/day', '£259 a day'],
  // 75,000 / 260 = 288.46, times 1.5 and 2
  ['calculators/freelance-day-rate-calculator', '$300-400', '$430-580'],
  // 260 less 60 to 92 days off
  ['calculators/freelance-day-rate-calculator', '220 billable days', '170 to 200 billable days'],
  // The figures of the tables below are pinned in rates-2027-ukb.test.ts
  // GOV.UK, Universal Credit and childcare costs: £1,071.09 for one child, £1,836.16 for 2 or more
  ['calculators/uk-nursery-cost-calculator', '£1,031.88', 'gbp(oneChild)'],
  ['calculators/uk-nursery-cost-calculator', '£1,768.94', 'gbp(twoPlus)'],
  // GOV.UK, Free Childcare for Working Parents: £2,643.68 over 3 months, £10,574.72 a year
  ['calculators/uk-nursery-cost-calculator', '£2,539', 'gbp(minIncome / 4)'],
  ['calculators/uk-nursery-cost-calculator', '£10,000-100,000', 'gbp(minIncome)'],
  // GOV.UK, When to apply: 9 months old "Between 1 September and 31 December", hours from 1 January
  [
    'calculators/uk-nursery-cost-calculator',
    'months gets no free hours',
    '1 January, 1 April or 1',
  ],
  // GOV.UK, Check if you're eligible: "on sick leave", maternity leave; partner on Carer's Allowance
  ['calculators/uk-nursery-cost-calculator', 'must work at least 16 hours/week', 'count as work'],
  // £8 paid in and £2 added: 20% of the bill, 25% on top of what the parent pays
  ['calculators/uk-nursery-cost-calculator', '20% top-up', '20% of the bill'],
  // EYFS framework from September 2026, 3.49: one member of staff for every five children aged two
  ['calculators/uk-nursery-cost-calculator', '1:4 for 2-year-olds', '1:5 for 2-year-olds'],
  // 50 h x 52 weeks at the lowest and highest hourly rate in the tool, 5.50 and 9.50
  ['calculators/uk-nursery-cost-calculator', '£12,000', '£14,300'],
  // (50,000 - 6,240) x 3%
  ['calculators/uk-employer-cost-calculator', 'approximately £1,320.90 per year', '£1,312.80'],
  // GOV.UK, High Income Child Benefit Charge: "There are two ways to pay the tax charge", PAYE or
  // Self Assessment; to restart payments you use the online service or a form
  ['calculators/uk-child-benefit-calculator', 'must register for Self Assessment', 'through PAYE'],
  ['calculators/uk-child-benefit-calculator', 'automatically receive', 'ask HMRC to restart'],
  // 5 days x 5.6 weeks is exactly 28, so the note only shows above 5 days
  ['calculators/uk-holiday-entitlement-calculator', 'If you work 5 or more', 'If you work 6 or 7'],
  // GOV.UK, Holiday entitlement: term-time staff ("part-year") build up 12.07% of their hours
  ['calculators/uk-holiday-entitlement-calculator', '"Irregular hours" if', 'term-time only jobs'],
  // GOV.UK, Calculate leave entitlement: "28 days ÷ 12 = 2.33", "rounding up to the nearest half day"
  ['calculators/uk-holiday-entitlement-calculator', '14 days. On leaving', '2.33 days become 2.5'],
  // nidirect, Redundancy pay: "maximum weekly amount" £783, at most £23,490
  [
    'calculators/uk-redundancy-pay-calculator',
    'capped at ${cap} a week.`,',
    'limits.niWeeklyPayCap',
  ],
  // The day rate tool has no input for expenses, sick days or gaps
  ['guides/best-freelance-calculators-uk', 'charge 40-60% more', 'about 170 to 200 days'],
  ['guides/best-freelance-calculators-uk', 'accounting for unpaid holidays, sick', 'days off'],
  // The go full-time tool takes no tax off and sets the 75% against living costs
  [
    'guides/best-freelance-calculators-uk',
    '75% of your current take-home pay',
    '75% of your living',
  ],
  ['guides/best-freelance-calculators-uk', 'accounting for tax, loss', 'after-tax side income'],
  // GOV.UK, Free Childcare for Working Parents: 30 hours from 9 months, in England
  ['guides/best-baby-family-calculators', '£12,000 and £18,000', '£14,300 to £24,700'],
  ['guides/best-baby-family-calculators', 'entitlement for 3-4 year olds', 'from 9 months'],
  // PDSA, The cost of owning a dog: £69 a month (small) to £116 (large), £6,200 to £18,800 for life
  ['guides/best-baby-family-calculators', '£20,000 to £35,000', '£18,800'],
  // The dog age tool gives 36 for small, medium and large dogs at 5, and 40, 42 and 45 at 6
  ['guides/best-baby-family-calculators', 'equivalent to a 40-year-old', '45 for a large'],
];

describe('UK work and family page text', () => {
  it.each(FIGURES)('%s says neither "%s" nor leaves out "%s"', (name, wrong, right) => {
    expect(page(name)).not.toContain(wrong);
    expect(page(name)).toContain(right);
  });
});
