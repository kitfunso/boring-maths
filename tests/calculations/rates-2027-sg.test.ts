/** Singapore tools on both sides of 1 January 2027. Figures: CPF Board rate table from 1 January 2027, CPF retirement sums, MOH release of 15 December 2026. */

import { h, type ComponentType } from 'preact';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render } from '@testing-library/preact';
import {
  CPF_AGE_BANDS,
  calculateSingaporeTakeHome,
  type CpfAgeBandKey,
} from '../../src/components/calculators/SingaporeTakeHomePay/calculations';
import SingaporeTakeHomePay from '../../src/components/calculators/SingaporeTakeHomePay/SingaporeTakeHomePay';
import { calculateSingaporeEmployerCost } from '../../src/components/calculators/SingaporeEmployerCost/calculations';
import SingaporeEmployerCost from '../../src/components/calculators/SingaporeEmployerCost/SingaporeEmployerCost';
import {
  CPF_SUMS,
  calculateCPFRetirementSum,
} from '../../src/components/calculators/SingaporeCPFRetirementSum/calculations';
import SingaporeCPFRetirementSum from '../../src/components/calculators/SingaporeCPFRetirementSum/SingaporeCPFRetirementSum';
import SingaporeIncomeTax from '../../src/components/calculators/SingaporeIncomeTax/SingaporeIncomeTax';

const setDay = (day: string) => vi.setSystemTime(new Date(`${day}T12:00:00`));
afterEach(() => vi.useRealTimers());

describe('Singapore rates by the date of the user', () => {
  it.each([
    ['2026-12-31', 900, 800, 60200],
    ['2027-01-01', 950, 825, 64100],
    ['2027-04-05', 950, 825, 64100],
    ['2027-04-06', 950, 825, 64100],
  ])('%s: employee CPF %d, employer CPF %d, BRS gap %d', (day, employee, employer, gap) => {
    setDay(day);
    const wage = { monthlyGrossWage: 5000, ageBand: 'above55To60' as const };
    expect(calculateSingaporeTakeHome(wage).employeeCpf).toBe(employee);
    expect(calculateSingaporeEmployerCost(wage).employerCpf).toBe(employer);
    const sum = { currentBalance: 50000, currentAge: 40, annualContribution: 0 };
    expect(calculateCPFRetirementSum(sum).shortfallToBRS).toBe(gap);
  });

  it.each([
    ['2026-12-31', 2026, '(income earned in 2025)', 'S$220,400'],
    ['2027-01-01', 2027, '(income earned in 2026)', 'S$228,200'],
  ])('%s: the screens name %d', (day, year, earned, fullSum) => {
    setDay(day);
    const text = (component: ComponentType) => render(h(component, {})).container.textContent;
    expect(text(SingaporeTakeHomePay)).toContain(`rates effective 1 January ${year}`);
    expect(text(SingaporeEmployerCost)).toContain(`rates effective 1 January ${year}`);
    expect(text(SingaporeIncomeTax)).toContain(`Year of Assessment ${year} ${earned}`);
    const sums = text(SingaporeCPFRetirementSum);
    expect(sums).toContain(`${year} retirement sums`);
    expect(sums).toContain(`Full Retirement Sum (${fullSum})`);
  });
});

describe('Singapore 2027 tables', () => {
  // CPF Table 1 from 1 January 2027: most employee share, most total, and share on a 600 wage
  // (0.57 or 0.39 x 100; CPF drops the cents, so 0.225 x 100 is 22).
  it.each<[CpfAgeBandKey, number, number, number]>([
    ['upTo55', 1600, 2960, 60],
    ['above55To60', 1520, 2840, 57],
    ['above60To65', 1040, 2080, 39],
    ['above65To70', 600, 1320, 22],
    ['above70', 400, 1000, 15],
  ])('%s: at most %d of %d, and %d on a 600 wage', (ageBand, employee, total, phasedIn) => {
    const top = calculateSingaporeTakeHome({ monthlyGrossWage: 8000, ageBand }, 2027);
    const band = CPF_AGE_BANDS[2027][ageBand];
    expect(top.employeeCpf).toBe(employee);
    expect(top.employeeCpf + top.employerCpf).toBe(total);
    expect([band.maxEmployeeMonthly, band.totalRate * 8000]).toEqual([employee, total]);
    const low = calculateSingaporeTakeHome({ monthlyGrossWage: 600, ageBand }, 2027);
    expect(low.employeeCpf).toBe(phasedIn);
  });

  it('costs an employer 5,661.25 for a 5,000 wage above 60 to 65', () => {
    // 5,000 + 13% x 5,000 = 650 of CPF + 11.25 of SDL
    const wage = { monthlyGrossWage: 5000, ageBand: 'above60To65' as const };
    expect(calculateSingaporeEmployerCost(wage, 2027).totalMonthlyCost).toBe(5661.25);
  });

  it('holds the 2027 sums, with a full sum of 2 and an enhanced sum of 4 times the basic', () => {
    // 114,100 x 2 = 228,200 and x 4 = 456,400; healthcare 83,000
    expect(CPF_SUMS[2027]).toEqual({
      basic: 114100,
      full: 228200,
      enhanced: 456400,
      healthcare: 83000,
    });
    const at200k = { currentBalance: 200000, currentAge: 55, annualContribution: 0 };
    expect(calculateCPFRetirementSum(at200k, 2027)).toMatchObject({
      meetsBRS: true,
      shortfallToFRS: 28200,
      shortfallToERS: 256400,
    });
  });
});
