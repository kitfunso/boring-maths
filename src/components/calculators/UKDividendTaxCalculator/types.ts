/**
 * UK Dividend Tax Calculator Types
 * For salary vs dividend optimization
 */

import type { RateYear } from '../../../lib/rateYear';

export type TaxRegion = 'england' | 'scotland';

export interface UKDividendTaxInputs {
  salaryIncome: number;
  dividendIncome: number;
  taxRegion: TaxRegion;
}

export interface TaxBreakdown {
  band: string;
  amount: number;
  rate: number;
  tax: number;
}

export interface UKDividendTaxResult {
  dividendTax: number;
  effectiveDividendRate: number;
  allowanceUsed: number;
  allowanceRemaining: number;
  totalIncome: number;
  totalTax: number;
  incomeTaxOnSalary: number;
  /** The part of incomeTaxOnSalary that the dividends cause through the allowance taper */
  extraSalaryTax: number;
  niOnSalary: number;
  dividendBreakdown: TaxBreakdown[];
  salaryVsDividendSaving: number;
}

export function getDefaultInputs(): UKDividendTaxInputs {
  return {
    salaryIncome: 50000,
    dividendIncome: 10000,
    taxRegion: 'england',
  };
}

const Y2026 = {
  allowance: 500,
  basicRate: 0.1075,
  higherRate: 0.3575,
  additionalRate: 0.3935,
};

export const DIVIDEND_RATES: Record<RateYear, typeof Y2026> = { 2026: Y2026, 2027: Y2026 };

/** 0.1075 gives "10.75%" */
export const ratePercent = (rate: number): string => `${Math.round(rate * 10000) / 100}%`;
