/** UK work, family and property tools: which year of rates each one uses on the days around April 2027. */

import { cleanup, render } from '@testing-library/preact';
import { h, type ComponentType } from 'preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getDefaultInputs as babyInputs } from '../../src/components/calculators/BabyCost/types';
import CouncilTaxCalculator from '../../src/components/calculators/CouncilTaxCalculator/CouncilTaxCalculator';
import {
  calculateCouncilTax,
  COUNCIL_TAX_RATES,
} from '../../src/components/calculators/CouncilTaxCalculator/calculations';
import { getDefaultInputs as councilInputs } from '../../src/components/calculators/CouncilTaxCalculator/types';
import { calculateEmployeeCost } from '../../src/components/calculators/EmployeeCost/calculations';
import { getDefaultInputs as employeeInputs } from '../../src/components/calculators/EmployeeCost/types';
import NurseryCostCalculator from '../../src/components/calculators/NurseryCostCalculator/NurseryCostCalculator';
import {
  calculateNurseryCost,
  minIncomePerParent,
  UC_CHILDCARE_MAX,
} from '../../src/components/calculators/NurseryCostCalculator/calculations';
import type { NurseryCostInputs } from '../../src/components/calculators/NurseryCostCalculator/types';
import UKChildBenefitCalculator from '../../src/components/calculators/UKChildBenefitCalculator/UKChildBenefitCalculator';
import { calculateChildBenefit } from '../../src/components/calculators/UKChildBenefitCalculator/calculations';
import { getDefaultInputs as childInputs } from '../../src/components/calculators/UKChildBenefitCalculator/types';
import UKEmployerCostCalculator from '../../src/components/calculators/UKEmployerCostCalculator/UKEmployerCostCalculator';
import { calculateEmployerCost } from '../../src/components/calculators/UKEmployerCostCalculator/calculations';
import { EMPLOYER_RATES } from '../../src/components/calculators/UKEmployerCostCalculator/types';
import UKRedundancyPayCalculator from '../../src/components/calculators/UKRedundancyPayCalculator/UKRedundancyPayCalculator';
import {
  calculateRedundancyPay,
  maxStatutoryTotal,
  REDUNDANCY_LIMITS,
} from '../../src/components/calculators/UKRedundancyPayCalculator/calculations';
import UKStatutoryMaternityPayCalculator from '../../src/components/calculators/UKStatutoryMaternityPayCalculator/UKStatutoryMaternityPayCalculator';
import {
  calculateStatutoryMaternityPay,
  SMP_RATES,
} from '../../src/components/calculators/UKStatutoryMaternityPayCalculator/calculations';
import UKStatutorySickPayCalculator from '../../src/components/calculators/UKStatutorySickPayCalculator/UKStatutorySickPayCalculator';
import {
  calculateStatutorySickPay,
  SSP_WEEKLY_RATE,
} from '../../src/components/calculators/UKStatutorySickPayCalculator/calculations';
import { ukTaxYearLabel, type RateYear } from '../../src/lib/rateYear';

const setDay = (day: string) => vi.setSystemTime(new Date(`${day}T12:00:00`));

beforeEach(() => globalThis.localStorage.clear());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

/** [day, tax year, year of the wage and of council tax] */
const DAYS: [string, RateYear, RateYear][] = [
  ['2026-12-31', 2026, 2026],
  ['2027-01-01', 2026, 2026],
  ['2027-03-31', 2026, 2026],
  ['2027-04-01', 2026, 2027],
  ['2027-04-05', 2026, 2027],
  ['2027-04-06', 2027, 2027],
];

const smpInputs = { averageWeeklyEarnings: 600, weeksOfLeaveTaken: 39 };
const sspInputs = { averageWeeklyEarnings: 600, workingDaysPerWeek: 5, sickDays: 10 };
const employerInputs = {
  grossSalary: 60000,
  taxRegion: 'england' as const,
  pensionRate: 3,
  includeApprenticeshipLevy: true,
  includeEmploymentAllowance: false,
  hasNICRelief: false,
};
const nursery = (parentIncome: number, children = 1): NurseryCostInputs => ({
  region: 'inner-london',
  children: Array.from({ length: children }, (_, i) => ({
    id: String(i),
    age: 'under-2' as const,
    hoursPerWeek: 50,
    hasDisability: false,
  })),
  employmentStatus: 'both-working',
  parentIncome,
  partnerIncome: 30000,
  benefitStatus: 'none',
  useTaxFreeChildcare: true,
  weeksPerYear: 52,
});
const onCredit = (children: number) => ({
  ...nursery(12000, children),
  benefitStatus: 'universal-credit' as const,
});

// £600 a week. 2026/27: 6 x 540 + 33 x 194.32 = 3,240 + 6,412.56. 2027/28: 3,240 + 33 x 201.11
const SMP_TOTAL = { 2026: 9652.56, 2027: 9876.63 };
// 10 days of a 5-day week is 2 weeks: 2 x 123.25 and 2 x 127.55
const SSP_TOTAL = { 2026: 246.5, 2027: 255.1 };
// Two children, 52 weeks: (27.05 + 17.90) x 52 and (28.00 + 18.55) x 52
const CHILD_BENEFIT = { 2026: 2337.4, 2027: 2420.6 };
// Share of a £35,000 salary over 39 weeks (£26,250). 90% for 6 weeks = 3,634.62; then
// (3,634.62 + 6,412.56) / 26,250 = 0.383 and (3,634.62 + 6,636.63) / 26,250 = 0.391
const PAID_LEAVE = { 2026: 0.38, 2027: 0.39 };
// The monthly maximum for two children x 12: 1,836.16 x 12 and 1,900.43 x 12
const UC_YEAR = { 2026: 22033.92, 2027: 22805.16 };

describe.each(DAYS)('on %s', (day, year, aprilYear) => {
  beforeEach(() => {
    setDay(day);
  });

  it(`maternity, sick and child benefit use ${year}`, () => {
    expect(calculateStatutoryMaternityPay(smpInputs).totalSMP).toBeCloseTo(SMP_TOTAL[year], 2);
    expect(calculateStatutorySickPay(sspInputs).totalSSP).toBeCloseTo(SSP_TOTAL[year], 2);
    expect(calculateChildBenefit(childInputs()).annualBenefit).toBeCloseTo(CHILD_BENEFIT[year], 2);
    expect(babyInputs('GBP').paidLeavePercent).toBe(PAID_LEAVE[year]);
  });

  it(`the Universal Credit childcare limit is the one of ${year}`, () => {
    expect(calculateNurseryCost(onCredit(2)).ucChildcareElement).toBeCloseTo(UC_YEAR[year], 0);
  });

  it(`the least a parent must earn follows the wage of ${aprilYear}`, () => {
    // £10,700 is above 16 x 52 x 12.71 = 10,574.72 and below 16 x 52 x 13.21 = 10,990.72
    const eligible = calculateNurseryCost(nursery(10700)).eligibleFor30Hours;
    expect(eligible).toBe(aprilYear === 2026);
  });

  it('redundancy and council tax name the year of the rates they hold', () => {
    expect(
      calculateRedundancyPay({ age: 45, yearsOfService: 10, weeklyPay: 800 }).statutoryPay
    ).toBe(12 * REDUNDANCY_LIMITS[year].weeklyPayCap);
    expect(calculateCouncilTax(councilInputs()).annualTax).toBe(
      COUNCIL_TAX_RATES[aprilYear].bandD.england_average
    );
  });
});

describe('employer cost, the same in both years', () => {
  it.each([2026, 2027] as const)('%i', (year) => {
    // NIC 55,000 x 15% = 8,250; pension (50,270 - 6,240) x 3% = 1,320.90; levy 60,000 x 0.5% = 300
    const result = calculateEmployerCost(employerInputs, year);
    expect(result.employerNIC).toBe(8250);
    expect(result.pensionContribution).toBeCloseTo(1320.9, 2);
    expect(result.apprenticeshipLevy).toBe(300);
    expect(EMPLOYER_RATES[year].employmentAllowance).toBe(10500);
  });

  it('the pound side of the employee tool follows the tax year, the dollar side the calendar year', () => {
    setDay('2027-01-01');
    const pounds = { ...employeeInputs('GBP'), annualSalary: 35000 };
    // (35,000 - 5,000) x 15%
    expect(calculateEmployeeCost(pounds).breakdown).toContainEqual(
      expect.objectContaining({ category: 'Payroll Taxes', annual: 4500 })
    );
    const dollars = { ...employeeInputs('USD'), annualSalary: 250000 };
    expect(calculateEmployeeCost(dollars)).toEqual(calculateEmployeeCost(dollars, 2027));
    expect(calculateEmployeeCost(dollars)).not.toEqual(calculateEmployeeCost(dollars, 2026));
  });
});

describe('figures the pages read from the tables', () => {
  it('pins the official figures', () => {
    expect(SMP_RATES).toEqual({
      2026: { standardWeeklyRate: 194.32, minWeeklyEarnings: 129 },
      2027: { standardWeeklyRate: 201.11, minWeeklyEarnings: 133 },
    });
    expect(SSP_WEEKLY_RATE).toEqual({ 2026: 123.25, 2027: 127.55 });
    expect(UC_CHILDCARE_MAX).toEqual({
      2026: { oneChild: 1071.09, twoPlus: 1836.16 },
      2027: { oneChild: 1108.58, twoPlus: 1900.43 },
    });
    // GOV.UK for 2026: £2,643.68 over 3 months. 2027: 13.21 x 16 hours x 13 weeks = 2,747.68
    expect(minIncomePerParent(2026) / 4).toBeCloseTo(2643.68, 2);
    expect(minIncomePerParent(2027) / 4).toBeCloseTo(2747.68, 2);
    // nidirect: £783 a week, at most £23,490
    expect(maxStatutoryTotal(REDUNDANCY_LIMITS[2026].niWeeklyPayCap)).toBe(23490);
    expect(maxStatutoryTotal(REDUNDANCY_LIMITS[2026].weeklyPayCap)).toBe(22530);
  });
});

describe('the screen names the year it uses', () => {
  const show = (Component: ComponentType, day: string) => {
    setDay(day);
    const { container } = render(h(Component, {}));
    return { container, text: () => (container.textContent ?? '').replace(/\s+/g, ' ') };
  };

  const SCREENS: [string, ComponentType][] = [
    ['maternity pay', UKStatutoryMaternityPayCalculator],
    ['sick pay', UKStatutorySickPayCalculator],
    ['child benefit', UKChildBenefitCalculator],
    ['employer cost', UKEmployerCostCalculator],
  ];

  it.each(SCREENS)('%s: 2026/27 on 5 April, 2027/28 on 6 April', (_, Component) => {
    expect(show(Component, '2027-04-05').text()).toContain('2026/27');
    cleanup();
    const after = show(Component, '2027-04-06').text();
    expect(after).toContain('2027/28');
    expect(after).not.toContain('2026/27');
  });

  it('redundancy and council tax say that the new figures are not in yet', () => {
    const missing = [
      [UKRedundancyPayCalculator, '2027-04-05', '2027-04-06', REDUNDANCY_LIMITS[2027].year],
      [CouncilTaxCalculator, '2027-03-31', '2027-04-01', COUNCIL_TAX_RATES[2027].year],
    ] as const;
    for (const [Component, before, after, heldYear] of missing) {
      expect(show(Component, before).text()).not.toContain('not in this calculator yet');
      cleanup();
      const text = show(Component, after).text();
      expect(text).toContain(ukTaxYearLabel(heldYear));
      expect(text.includes('not in this calculator yet')).toBe(heldYear !== 2027);
      cleanup();
    }
  });

  it('the nursery tool shows the least pay of the wage in force', () => {
    expect(show(NurseryCostCalculator, '2027-03-31').text()).toContain('at least £10,575 a year');
    cleanup();
    expect(show(NurseryCostCalculator, '2027-04-01').text()).toContain('at least £10,991 a year');
  });
});
