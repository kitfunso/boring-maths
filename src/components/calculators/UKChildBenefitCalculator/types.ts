/**
 * UK Child Benefit Calculator Types
 * High Income Child Benefit Charge (HICBC)
 */

import type { RateYear } from '../../../lib/rateYear';

export interface UKChildBenefitInputs {
  annualIncome: number;
  numberOfChildren: number;
  partnerIncome: number;
}

export interface UKChildBenefitResult {
  weeklyBenefit: number;
  annualBenefit: number;
  hicbcCharge: number;
  netBenefit: number;
  clawbackPercentage: number;
  isWorthClaiming: boolean;
  breakEvenIncome: number;
  pensionToAvoid: number;
  partnerPensionToAvoid: number;
}

export function getDefaultInputs(): UKChildBenefitInputs {
  return {
    annualIncome: 55000,
    numberOfChildren: 2,
    partnerIncome: 0,
  };
}

/** Weekly rates by tax year. A new rate starts on the first Monday of the tax year. */
export const CHILD_BENEFIT_RATES: Record<
  RateYear,
  { firstChild: number; additionalChild: number }
> = {
  2026: { firstChild: 27.05, additionalChild: 17.9 },
  2027: { firstChild: 28, additionalChild: 18.55 }, // HMRC: "provisional"
};

// HICBC thresholds, the same since 6 April 2024 (ITEPA 2003 s.681B and s.681C)
export const HICBC_THRESHOLDS = {
  start: 60000, // HICBC starts
  end: 80000, // 100% clawback
};
