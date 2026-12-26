/**
 * US Quarterly Estimated Tax Calculator Types
 *
 * Calculate quarterly estimated tax payments with safe harbor rules.
 */

export type FilingStatus =
  | 'single'
  | 'married_jointly'
  | 'married_separately'
  | 'head_of_household';
export type IncomeType = 'self_employed' | 'mixed' | 'investment';

export interface USQuarterlyTaxInputs {
  filingStatus: FilingStatus;
  selfEmploymentIncome: number; // net profit; negative for a loss
  w2Wages: number; // the self-employed person's own
  spouseWages: number; // joint filers only
  otherIncome: number; // interest, rent, pension: no Social Security tax on it
  withholdingsFromW2: number;
  priorYearTax: number;
  priorYearAGI: number;
}

export interface QuarterPayment {
  quarter: number;
  dueDate: string;
  amount: number;
  cumulativeAmount: number;
}

export interface USQuarterlyTaxResult {
  expectedAnnualIncome: number;
  estimatedTotalTax: number;
  selfEmploymentTax: number;
  qbiDeduction: number;
  federalIncomeTax: number;
  alreadyWithheld: number;
  remainingTaxDue: number;
  quarterlyPayment: number;
  quarterPayments: QuarterPayment[];
  safeHarborAmount: number;
  currentYearSafeHarbor: number;
  priorYearSafeHarbor: number;
  safeHarborRule: string;
  priorYearKnown: boolean; // false when last year's tax is blank or 0
  meetsCurrentYearSafeHarbor: boolean;
  meetsPriorYearSafeHarbor: boolean;
  penaltyRisk: 'none' | 'low' | 'high';
  annualizedIncomeAdvice: string;
}

// Prior-year AGI above this raises the prior-year safe harbor from 100% to 110% (Pub. 505)
export const HIGH_INCOME_THRESHOLDS: Record<FilingStatus, number> = {
  single: 150000,
  married_jointly: 150000,
  married_separately: 75000,
  head_of_household: 150000,
};

export function getDefaultInputs(): USQuarterlyTaxInputs {
  return {
    filingStatus: 'single',
    selfEmploymentIncome: 60000,
    w2Wages: 40000,
    spouseWages: 0,
    otherIncome: 0,
    withholdingsFromW2: 5000,
    priorYearTax: 15000,
    priorYearAGI: 90000,
  };
}
