/**
 * W2 to 1099 Calculator Types
 *
 * Convert W2 employee compensation to equivalent 1099 contractor rate.
 * Accounts for self-employment tax, benefits, and business expenses.
 */

import type { Currency } from '../../../lib/regions';

export type InputMode = 'hourly' | 'salary';

export interface W2To1099CalculatorInputs {
  inputMode: InputMode;
  w2HourlyRate: number;
  w2AnnualSalary: number;
  healthInsuranceMonthly: number;
  retirement401kMatch: number;
  ptoDays: number;
  otherBenefitsAnnual: number;
  currency: Currency;
}

export interface CostBreakdown {
  label: string;
  w2Value: number;
  contractorCost: number;
  note?: string;
}

export interface W2To1099CalculatorResult {
  // Input values
  w2HourlyRate: number;
  w2AnnualSalary: number;

  // Equivalent rates
  equivalent1099Hourly: number;
  equivalent1099Annual: number;

  // Multiplier
  multiplier: number;

  // Breakdown
  selfEmploymentTax: number;
  employerFicaLoss: number;
  healthInsuranceCost: number;
  retirementMatchLoss: number;
  ptoValue: number;
  otherBenefitsLoss: number;
  businessExpenses: number;

  // Totals
  totalW2Value: number;
  totalAdditionalCosts: number;

  // Billable hours
  billableHoursRatio: number;
  annualBillableHours: number;

  // Breakdown for display
  breakdown: CostBreakdown[];
}

/**
 * Employer FICA rate (what employer pays for W2)
 * 7.65% (6.2% Social Security + 1.45% Medicare)
 */
export const EMPLOYER_FICA_RATE = 0.0765;

/**
 * Standard work assumptions
 */
export const HOURS_PER_WEEK = 40;
export const WEEKS_PER_YEAR = 52;
export const WORKING_DAYS_PER_YEAR = 260;
export const STANDARD_ANNUAL_HOURS = HOURS_PER_WEEK * WEEKS_PER_YEAR; // 2080

/**
 * Typical billable hours ratio for contractors
 * Accounts for admin, marketing, unbillable time
 */
export const BILLABLE_HOURS_RATIO = 0.85;

/**
 * Estimated monthly business expenses for contractors
 */
export const MONTHLY_BUSINESS_EXPENSES = 300;

export function getDefaultInputs(): W2To1099CalculatorInputs {
  return {
    inputMode: 'hourly',
    w2HourlyRate: 50,
    w2AnnualSalary: 104000,
    healthInsuranceMonthly: 600,
    retirement401kMatch: 4,
    ptoDays: 20,
    otherBenefitsAnnual: 2000,
    currency: 'USD',
  };
}
