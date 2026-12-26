/**
 * UK Statutory Redundancy Pay Calculations
 *
 * Statutory entitlement requires at least 2 years continuous service.
 * For each full year of service, the number of week's pay depends on the
 * worker's age DURING that year of service:
 *   - under 22 during that year: 0.5 week's pay
 *   - age 22 to 40 (inclusive) during that year: 1.0 week's pay
 *   - age 41 and over during that year: 1.5 week's pay
 * A maximum of 20 years of service can be counted (most recent 20).
 * Weekly pay is capped for the statutory figure.
 */

import { ukTaxYear, type RateYear } from '../../../lib/rateYear';

/** `year` is the tax year the limits are for; the weekly cap counts for England, Scotland and Wales. */
const Y2026: { year: RateYear; weeklyPayCap: number; niWeeklyPayCap: number } = {
  year: 2026,
  weeklyPayCap: 751,
  niWeeklyPayCap: 783,
};

/** The 2027 Order was not out on 24 December 2026, so from 6 April 2027 the 2026/27 limits stay. */
export const REDUNDANCY_LIMITS: Record<RateYear, typeof Y2026> = { 2026: Y2026, 2027: Y2026 };
export const MAX_YEARS_COUNTED = 20;
export const MIN_YEARS_FOR_ELIGIBILITY = 2;

// Week's pay awarded per full year of service, by age during that year.
export const WEEKS_UNDER_22 = 0.5;
export const WEEKS_22_TO_40 = 1.0;
export const WEEKS_41_PLUS = 1.5;

/** Maximum statutory total: 20 years x 1.5 weeks x capped weekly pay. */
export const maxStatutoryTotal = (weeklyPayCap: number): number =>
  MAX_YEARS_COUNTED * WEEKS_41_PLUS * weeklyPayCap;

export interface UKRedundancyPayInputs {
  /** Worker's current age in whole years. */
  age: number;
  /** Full years of continuous service with the employer. */
  yearsOfService: number;
  /** Gross weekly pay before tax, in GBP. */
  weeklyPay: number;
}

export interface UKRedundancyPayResult {
  /** True if the worker meets the 2 year minimum continuous service rule. */
  isEligible: boolean;
  /** Years of service actually counted (capped at 20). */
  countedYears: number;
  /** Total number of week's pay awarded across all counted years. */
  totalWeeks: number;
  /** Weekly pay used for the statutory figure (capped at the statutory limit). */
  cappedWeeklyPay: number;
  /** True if the worker's weekly pay exceeds the statutory cap. */
  isCapApplied: boolean;
  /** Statutory redundancy pay using the capped weekly pay, in GBP. */
  statutoryPay: number;
  /** Estimate using uncapped weekly pay, for comparison, in GBP. */
  uncappedPay: number;
}

/**
 * Count the week's pay for each counted year by walking backward from the
 * worker's current age. The age during a given year of service is the worker's
 * age at the start of that year, i.e. (currentAge - 1) for the most recent
 * year, (currentAge - 2) for the year before, and so on.
 */
function countWeeks(age: number, countedYears: number): number {
  let weeks = 0;

  for (let yearBack = 1; yearBack <= countedYears; yearBack++) {
    const ageDuringYear = age - yearBack;

    if (ageDuringYear < 22) {
      weeks += WEEKS_UNDER_22;
    } else if (ageDuringYear <= 40) {
      weeks += WEEKS_22_TO_40;
    } else {
      weeks += WEEKS_41_PLUS;
    }
  }

  return weeks;
}

export function calculateRedundancyPay(
  inputs: UKRedundancyPayInputs,
  year: RateYear = ukTaxYear()
): UKRedundancyPayResult {
  const { weeklyPayCap } = REDUNDANCY_LIMITS[year];
  const age = Number.isFinite(inputs.age) ? Math.max(0, Math.floor(inputs.age)) : 0;
  const yearsOfService = Number.isFinite(inputs.yearsOfService)
    ? Math.max(0, Math.floor(inputs.yearsOfService))
    : 0;
  const weeklyPay = Number.isFinite(inputs.weeklyPay) ? Math.max(0, inputs.weeklyPay) : 0;

  const isEligible = yearsOfService >= MIN_YEARS_FOR_ELIGIBILITY;

  if (!isEligible) {
    return {
      isEligible: false,
      countedYears: 0,
      totalWeeks: 0,
      cappedWeeklyPay: Math.min(weeklyPay, weeklyPayCap),
      isCapApplied: weeklyPay > weeklyPayCap,
      statutoryPay: 0,
      uncappedPay: 0,
    };
  }

  const countedYears = Math.min(yearsOfService, MAX_YEARS_COUNTED);
  const totalWeeks = countWeeks(age, countedYears);

  const cappedWeeklyPay = Math.min(weeklyPay, weeklyPayCap);
  const isCapApplied = weeklyPay > weeklyPayCap;

  const statutoryPay = totalWeeks * cappedWeeklyPay;
  const uncappedPay = totalWeeks * weeklyPay;

  return {
    isEligible: true,
    countedYears,
    totalWeeks: Math.round(totalWeeks * 100) / 100,
    cappedWeeklyPay: Math.round(cappedWeeklyPay * 100) / 100,
    isCapApplied,
    statutoryPay: Math.round(statutoryPay * 100) / 100,
    uncappedPay: Math.round(uncappedPay * 100) / 100,
  };
}

export function getDefaultInputs(): UKRedundancyPayInputs {
  return {
    age: 45,
    yearsOfService: 10,
    weeklyPay: 600,
  };
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
    maximumFractionDigits: 0,
  }).format(value);
}
