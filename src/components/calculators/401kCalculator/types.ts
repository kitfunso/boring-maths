/**
 * 401k Calculator Types
 *
 * Calculate retirement savings with employer matching and compound growth.
 */

import type { RateYear } from '../../../lib/rateYear';

export interface Calculator401kInputs {
  currentAge: number;
  retirementAge: number;
  currentBalance: number;
  annualSalary: number;
  contributionPercent: number;
  employerMatchPercent: number;
  employerMatchLimit: number;
  annualReturn: number;
  salaryGrowth: number;
}

export interface Calculator401kResult {
  totalAtRetirement: number;
  totalContributions: number;
  employerContributions: number;
  investmentGrowth: number;
  yearlyBreakdown: YearlyData[];
  monthlyIncomeAt4Percent: number;
}

export interface YearlyData {
  age: number;
  salary: number;
  yourContribution: number;
  employerContribution: number;
  yearEndBalance: number;
}

interface Limits401k {
  employee: number;
  catchUp: number; // Age 50 and over
  catchUp60To63: number;
  compensation: number; // Pay above this does not count for the employer match
}

/** IRS Notice 2025-67 (2026) and Notice 2026-66 (2027); the projection holds one year's limits flat */
export const LIMITS_401K: Readonly<Record<RateYear, Limits401k>> = {
  2026: { employee: 24500, catchUp: 8000, catchUp60To63: 11250, compensation: 360000 },
  2027: { employee: 25500, catchUp: 8500, catchUp60To63: 11750, compensation: 375000 },
};

export function getDefaultInputs(): Calculator401kInputs {
  return {
    currentAge: 30,
    retirementAge: 65,
    currentBalance: 50000,
    annualSalary: 75000,
    contributionPercent: 10,
    employerMatchPercent: 50,
    employerMatchLimit: 6,
    annualReturn: 7,
    salaryGrowth: 2,
  };
}
