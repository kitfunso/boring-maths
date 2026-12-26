/**
 * US Capital Gains Tax Calculator Types
 *
 * Calculate short-term and long-term capital gains tax with NIIT.
 */

import type { RateYear } from '../../../lib/rateYear';

export type FilingStatus =
  | 'single'
  | 'married_jointly'
  | 'married_separately'
  | 'head_of_household';
export type AssetType = 'stocks' | 'crypto' | 'real_estate' | 'other';

export interface USCapitalGainsInputs {
  filingStatus: FilingStatus;
  purchasePrice: number;
  salePrice: number;
  holdingPeriodMonths: number;
  otherIncome: number;
  assetType: AssetType;
  /** Real estate only: owned and lived in for at least 2 of the last 5 years */
  isMainHome?: boolean;
}

export interface USCapitalGainsResult {
  capitalGain: number;
  /** Part of the gain left out under the main home exclusion */
  homeExclusion: number;
  isLongTerm: boolean;
  holdingPeriodLabel: string;
  taxRate: number;
  capitalGainsTax: number;
  niitApplies: boolean;
  niitAmount: number;
  totalTax: number;
  effectiveRate: number;
  netProceeds: number;
  longTermComparison: {
    wouldBeLongTermTax: number;
    savings: number;
    monthsUntilLongTerm: number;
  } | null;
}

// Long-term gains bands: Rev. Proc. 2025-32 section 4.03 (2026), Rev. Proc. 2026-35 section 3.03 (2027)
export const LTCG_BRACKETS: Readonly<
  Record<RateYear, Record<FilingStatus, readonly { max: number; rate: number }[]>>
> = {
  2026: {
    single: [
      { max: 49450, rate: 0 },
      { max: 545500, rate: 15 },
      { max: Infinity, rate: 20 },
    ],
    married_jointly: [
      { max: 98900, rate: 0 },
      { max: 613700, rate: 15 },
      { max: Infinity, rate: 20 },
    ],
    married_separately: [
      { max: 49450, rate: 0 },
      { max: 306850, rate: 15 },
      { max: Infinity, rate: 20 },
    ],
    head_of_household: [
      { max: 66200, rate: 0 },
      { max: 579600, rate: 15 },
      { max: Infinity, rate: 20 },
    ],
  },
  2027: {
    single: [
      { max: 51050, rate: 0 },
      { max: 563200, rate: 15 },
      { max: Infinity, rate: 20 },
    ],
    married_jointly: [
      { max: 102100, rate: 0 },
      { max: 633600, rate: 15 },
      { max: Infinity, rate: 20 },
    ],
    married_separately: [
      { max: 51050, rate: 0 },
      { max: 316800, rate: 15 },
      { max: Infinity, rate: 20 },
    ],
    head_of_household: [
      { max: 68350, rate: 0 },
      { max: 598400, rate: 15 },
      { max: Infinity, rate: 20 },
    ],
  },
};

// NIIT (Net Investment Income Tax) Thresholds
export const NIIT_THRESHOLDS: Record<FilingStatus, number> = {
  single: 200000,
  married_jointly: 250000,
  married_separately: 125000,
  head_of_household: 200000,
};

export const NIIT_RATE = 0.038; // 3.8%

// Main home sale exclusion (26 USC 121), for a home owned and used for 2 of the last 5 years
export const HOME_EXCLUSION = 250000;
export const HOME_EXCLUSION_JOINT = 500000;
export const HOME_EXCLUSION_MIN_MONTHS = 24;

/** Net capital loss that can be set against other income in one year (IRS Topic 409) */
export const lossDeductionLimit = (status: FilingStatus): number =>
  status === 'married_separately' ? 1500 : 3000;

export const ASSET_TYPE_LABELS: Record<AssetType, string> = {
  stocks: 'Stocks/ETFs',
  crypto: 'Cryptocurrency',
  real_estate: 'Real Estate',
  other: 'Other Assets',
};

export function getDefaultInputs(): USCapitalGainsInputs {
  return {
    filingStatus: 'single',
    purchasePrice: 10000,
    salePrice: 15000,
    holdingPeriodMonths: 8,
    otherIncome: 75000,
    assetType: 'stocks',
  };
}
