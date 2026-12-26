/**
 * UK Pension Calculator Types
 * Retirement projection and tax relief calculations
 */

import type { RateYear } from '../../../lib/rateYear';

export interface UKPensionInputs {
  currentAge: number;
  retirementAge: number;
  currentPot: number;
  monthlyContribution: number;
  employerContribution: number;
  expectedGrowth: number;
  inflationRate: number;
}

export interface YearlyProjection {
  age: number;
  contributions: number;
  growth: number;
  potValue: number;
  potValueReal: number;
}

export interface UKPensionResult {
  projectedPot: number;
  projectedPotReal: number;
  totalContributions: number;
  totalGrowth: number;
  annualIncome4Percent: number;
  annualIncomeReal: number;
  monthlyIncome: number;
  monthlyIncomeReal: number;
  yearsToRetirement: number;
  taxReliefGained: number;
  overAnnualAllowance: boolean;
  beforeAccessAge: boolean;
  yearlyProjection: YearlyProjection[];
}

export function getDefaultInputs(): UKPensionInputs {
  return {
    currentAge: 30,
    retirementAge: 65,
    currentPot: 25000,
    monthlyContribution: 300,
    employerContribution: 150,
    expectedGrowth: 5,
    inflationRate: 2.5,
  };
}

/** Full new State Pension */
const statePension = (weekly: number) => ({
  statePensionWeekly: weekly,
  statePensionFull: Math.round(weekly * 52),
});

const Y2026 = {
  ...statePension(241.3),
  minimumAccessAge: 57, // Private pension access from 6 April 2028 (55 before)
  annualAllowance: 60000, // Annual pension contribution limit
  autoEnrolmentMin: 0.05, // 5% employee minimum
  autoEnrolmentEmployerMin: 0.03, // 3% employer minimum
  withdrawalRate: 0.04, // 4% safe withdrawal rule
};

export const PENSION_CONSTANTS: Record<RateYear, typeof Y2026> = {
  2026: Y2026,
  2027: { ...Y2026, ...statePension(250.7) },
};
