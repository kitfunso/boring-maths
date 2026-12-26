/**
 * UK Child Benefit Calculations
 * Including High Income Child Benefit Charge (HICBC)
 */

import type { UKChildBenefitInputs, UKChildBenefitResult } from './types';
import { CHILD_BENEFIT_RATES, HICBC_THRESHOLDS } from './types';
import { ukTaxYear, type RateYear } from '../../../lib/rateYear';

/**
 * Calculate weekly child benefit amount
 */
function calculateWeeklyBenefit(numberOfChildren: number, year: RateYear): number {
  if (numberOfChildren <= 0) return 0;

  const { firstChild, additionalChild } = CHILD_BENEFIT_RATES[year];

  return firstChild + Math.max(0, numberOfChildren - 1) * additionalChild;
}

/**
 * Calculate HICBC clawback percentage
 * 1% of benefit for every £200 over £60,000
 */
function calculateClawbackPercentage(income: number): number {
  if (income <= HICBC_THRESHOLDS.start) return 0;
  if (income >= HICBC_THRESHOLDS.end) return 100;

  const excessIncome = income - HICBC_THRESHOLDS.start;
  const percentage = Math.floor(excessIncome / 200);

  return Math.min(100, percentage);
}

/**
 * Calculate pension contribution needed to avoid HICBC entirely
 */
function calculatePensionToAvoid(income: number): number {
  if (income <= HICBC_THRESHOLDS.start) return 0;

  // Contribute enough to bring income to £60,000
  return income - HICBC_THRESHOLDS.start;
}

export function calculateChildBenefit(
  inputs: UKChildBenefitInputs,
  year: RateYear = ukTaxYear()
): UKChildBenefitResult {
  const { annualIncome, numberOfChildren, partnerIncome } = inputs;

  // Use higher earner's income for HICBC
  const relevantIncome = Math.max(annualIncome, partnerIncome);

  // Calculate benefit
  const weeklyBenefit = calculateWeeklyBenefit(numberOfChildren, year);
  const annualBenefit = weeklyBenefit * 52;

  // Calculate HICBC
  const clawbackPercentage = calculateClawbackPercentage(relevantIncome);
  // ITEPA 2003 s.681C(3): the benefit total and the charge are each rounded down to whole pounds
  const hicbcCharge = Math.floor((Math.floor(annualBenefit) * clawbackPercentage) / 100);
  const netBenefit = annualBenefit - hicbcCharge;

  // Calculate if worth claiming
  // Worth claiming if net benefit > hassle (generally yes unless 100% clawback)
  const isWorthClaiming = clawbackPercentage < 100;

  // Break-even income is where HICBC = full benefit (£80,000)
  const breakEvenIncome = HICBC_THRESHOLDS.end;

  // The charge follows the higher earner, so each person above the start has to come down to it
  const pensionToAvoid = calculatePensionToAvoid(annualIncome);
  const partnerPensionToAvoid = calculatePensionToAvoid(partnerIncome);

  return {
    weeklyBenefit: Math.round(weeklyBenefit * 100) / 100,
    annualBenefit: Math.round(annualBenefit * 100) / 100,
    hicbcCharge: Math.round(hicbcCharge * 100) / 100,
    netBenefit: Math.round(netBenefit * 100) / 100,
    clawbackPercentage,
    isWorthClaiming,
    breakEvenIncome,
    pensionToAvoid,
    partnerPensionToAvoid,
  };
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);
}
