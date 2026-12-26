/**
 * HSA Calculator - Type Definitions
 *
 * Health Savings Account calculator with triple tax advantage analysis.
 * Contribution limits by year and tax savings calculations.
 */

import type { RateYear } from '../../../lib/rateYear';

export type CoverageType = 'individual' | 'family';

export interface HSAInputs {
  /** Coverage type */
  coverageType: CoverageType;

  /** Annual contribution amount */
  annualContribution: number;

  /** Employer contribution (if any) */
  employerContribution: number;

  /** Current age */
  age: number;

  /** Federal tax bracket (%) */
  federalTaxRate: number;

  /** State tax rate (%) */
  stateTaxRate: number;

  /** Current HSA balance */
  currentBalance: number;

  /** Expected annual return (%) */
  expectedReturn: number;

  /** Annual medical expenses from HSA */
  annualMedicalExpenses: number;
}

export interface HSAResult {
  /** Maximum allowed contribution for coverage type */
  maxContribution: number;

  /** Catch-up contribution if 55+ */
  catchUpAmount: number;

  /** Total contribution limit (base + catch-up) */
  totalLimit: number;

  /** Your total contribution (employee + employer) */
  totalContribution: number;

  /** Amount over the limit (if any) */
  overContribution: number;

  /** Remaining contribution room */
  remainingRoom: number;

  /** Tax Savings Breakdown */
  federalTaxSavings: number;
  stateTaxSavings: number;
  ficaTaxSavings: number;
  totalAnnualTaxSavings: number;

  /** The part of your own contribution that fits under the limit */
  deductibleContribution: number;

  /** Effective "discount" on contributions */
  effectiveDiscount: number;

  /** Projected balance at retirement */
  projectedBalance: number;

  /** Total contributions over time */
  totalContributions: number;

  /** Medical bills paid from the account over time */
  totalWithdrawals: number;

  /** Total investment growth */
  totalGrowth: number;

  /** Tax-free growth amount */
  taxFreeGrowth: number;

  /** Year-by-year projection */
  projections: {
    year: number;
    age: number;
    contribution: number;
    balance: number;
    taxSavings: number;
  }[];
}

/** HSA limits: Rev. Proc. 2025-19 (2026) and Rev. Proc. 2026-24 (2027); the catch-up is fixed by statute */
export const HSA_LIMITS: Readonly<
  Record<RateYear, { individual: number; family: number; catchUp: number; catchUpAge: number }>
> = {
  2026: { individual: 4400, family: 8750, catchUp: 1000, catchUpAge: 55 },
  2027: { individual: 4500, family: 9000, catchUp: 1000, catchUpAge: 55 },
};

/** The projection stops here: after 65, any withdrawal is free of the 20% penalty */
export const PROJECTION_AGE = 65;

/** Taxable income in the 32% band and above means pay over the Social Security wage base */
export const MEDICARE_ONLY_FROM_BRACKET = 32;

/** Default federal tax brackets for quick selection */
export const FEDERAL_TAX_BRACKETS = [
  { rate: 10, label: '10%' },
  { rate: 12, label: '12%' },
  { rate: 22, label: '22%' },
  { rate: 24, label: '24%' },
  { rate: 32, label: '32%' },
  { rate: 35, label: '35%' },
  { rate: 37, label: '37%' },
];

export function getDefaultInputs(): HSAInputs {
  return {
    coverageType: 'individual',
    annualContribution: 3000,
    employerContribution: 500,
    age: 35,
    federalTaxRate: 22,
    stateTaxRate: 5,
    currentBalance: 5000,
    expectedReturn: 7,
    annualMedicalExpenses: 500,
  };
}
