/**
 * US Paycheck Calculator Types
 */

import type { FederalFilingStatus } from '../../../lib/us-tax';

export interface PaycheckInputs {
  grossSalary: number;
  payFrequency: PayFrequency;
  filingStatus: FilingStatus;
  state: string;
  allowances: number;
  preTax401k: number;
  preTaxHSA: number;
  additionalWithholding: number;
}

export type PayFrequency = 'weekly' | 'biweekly' | 'semimonthly' | 'monthly' | 'annually';
export type FilingStatus = 'single' | 'married' | 'head';

export interface PaycheckResult {
  grossPay: number;
  federalTax: number;
  stateTax: number;
  statePayroll: number; // SDI, paid leave and similar employee contributions
  socialSecurity: number;
  medicare: number;
  preTaxDeductions: number;
  totalDeductions: number;
  netPay: number;
  effectiveTaxRate: number;
  annualGross: number;
  annualNet: number;
}

export const PAY_FREQUENCIES: {
  value: PayFrequency;
  label: string;
  per: string;
  periods: number;
}[] = [
  { value: 'weekly', label: 'Weekly', per: 'week', periods: 52 },
  { value: 'biweekly', label: 'Bi-weekly', per: 'paycheck', periods: 26 },
  { value: 'semimonthly', label: 'Semi-monthly', per: 'pay period', periods: 24 },
  { value: 'monthly', label: 'Monthly', per: 'month', periods: 12 },
  { value: 'annually', label: 'Annually', per: 'year', periods: 1 },
];

export const FILING_STATUSES: { value: FilingStatus; label: string }[] = [
  { value: 'single', label: 'Single' },
  { value: 'married', label: 'Married Filing Jointly' },
  { value: 'head', label: 'Head of Household' },
];

// The shared module keys statuses as married_jointly and head_of_household.
export const FEDERAL_STATUS: Record<FilingStatus, FederalFilingStatus> = {
  single: 'single',
  married: 'married_jointly',
  head: 'head_of_household',
};

export const MEDICARE_ADDITIONAL_RATE = 0.009;
// Employers withhold above $200,000 whatever the filing status (IRS Topic 560)
export const MEDICARE_ADDITIONAL_WITHHOLDING_THRESHOLD = 200000;

export function getDefaultInputs(): PaycheckInputs {
  return {
    grossSalary: 75000,
    payFrequency: 'biweekly',
    filingStatus: 'single',
    state: 'CA',
    allowances: 1,
    preTax401k: 0,
    preTaxHSA: 0,
    additionalWithholding: 0,
  };
}
