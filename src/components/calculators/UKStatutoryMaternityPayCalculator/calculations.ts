/**
 * UK Statutory Maternity Pay (SMP) Calculations
 *
 * SMP rules (GOV.UK):
 *   - SMP is paid for up to 39 weeks in total.
 *   - The first 6 weeks are paid at 90% of average weekly earnings (AWE)
 *     before tax, with no cap.
 *   - The remaining 33 weeks are paid at the LOWER of the standard weekly
 *     rate and 90% of AWE.
 *   - Eligibility requires average earnings of at least the lower earnings limit, and
 *     continuous employment of at least 26 weeks continuing into the
 *     "qualifying week" (the 15th week before the expected week of
 *     childbirth).
 */

import { ukTaxYear, type RateYear } from '../../../lib/rateYear';

export const HIGHER_RATE_WEEKS = 6;
export const STANDARD_RATE_WEEKS = 33;
export const TOTAL_WEEKS = HIGHER_RATE_WEEKS + STANDARD_RATE_WEEKS;
export const HIGHER_RATE_FRACTION = 0.9;
export const MIN_CONTINUOUS_EMPLOYMENT_WEEKS = 26;

const Y2026 = { standardWeeklyRate: 194.32, minWeeklyEarnings: 129 };

/** The rate can start a day or two before the tax year: for 2026/27 it was Sunday 5 April. */
export const SMP_RATES: Record<RateYear, typeof Y2026> = {
  2026: Y2026,
  // The weekly rate is the one DWP proposed on 11 November 2026
  2027: { standardWeeklyRate: 201.11, minWeeklyEarnings: 133 },
};

/** AWE below this crossover gets 90%-of-earnings for weeks 7-39 instead of the capped rate. */
export const standardRateThreshold = (year: RateYear): number =>
  SMP_RATES[year].standardWeeklyRate / HIGHER_RATE_FRACTION;

export interface UKStatutoryMaternityPayInputs {
  /** Average gross weekly earnings before tax, in GBP. */
  averageWeeklyEarnings: number;
  /** Weeks of SMP leave taken (defaults to the full 39-week entitlement). */
  weeksOfLeaveTaken: number;
}

export interface UKStatutoryMaternityPayResult {
  /** Weekly SMP for the first 6 weeks: 90% of AWE, uncapped. */
  higherRateWeeklyAmount: number;
  /** Weekly SMP for weeks 7-39: the lower of the standard rate and 90% of AWE. */
  standardRateWeeklyAmount: number;
  /** Weeks paid at the higher (90%) rate, limited by leave taken. */
  higherRateWeeksPaid: number;
  /** Weeks paid at the standard rate, limited by leave taken. */
  standardRateWeeksPaid: number;
  /** Total weeks paid (higher-rate weeks plus standard-rate weeks). */
  totalWeeksPaid: number;
  /** Total SMP due over the weeks of leave taken. */
  totalSMP: number;
  /** True when the standard rate (not 90% of earnings) sets the pay of weeks 7-39. */
  isCapApplied: boolean;
  /** True when weeksOfLeaveTaken exceeds the 39-week maximum. */
  cappedAtMaxWeeks: boolean;
  /** True when average weekly earnings meet the lower earnings limit. */
  meetsEarningsThreshold: boolean;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/** SMP General Regulations 1986, reg 28: round up to a penny. The inner step drops float noise. */
function roundUpToPenny(value: number): number {
  return Math.ceil(Number((value * 100).toFixed(4))) / 100;
}

export function calculateStatutoryMaternityPay(
  inputs: UKStatutoryMaternityPayInputs,
  year: RateYear = ukTaxYear()
): UKStatutoryMaternityPayResult {
  const { standardWeeklyRate, minWeeklyEarnings } = SMP_RATES[year];
  const awe = Number.isFinite(inputs.averageWeeklyEarnings)
    ? Math.max(0, inputs.averageWeeklyEarnings)
    : 0;
  const weeksOfLeaveTaken = Number.isFinite(inputs.weeksOfLeaveTaken)
    ? Math.max(0, Math.floor(inputs.weeksOfLeaveTaken))
    : 0;

  // Below the earnings threshold there is no SMP entitlement at all (GOV.UK eligibility:
  // average weekly earnings must be at least the lower earnings limit), so every payment
  // output is zero rather than a hypothetical amount.
  const meetsEarningsThreshold = awe >= minWeeklyEarnings;

  const earningsBasedRate = meetsEarningsThreshold ? HIGHER_RATE_FRACTION * awe : 0;
  const higherRateWeeklyAmount = roundUpToPenny(earningsBasedRate);

  const isCapApplied = earningsBasedRate > standardWeeklyRate;
  const standardRateWeeklyAmount = roundUpToPenny(Math.min(standardWeeklyRate, earningsBasedRate));

  const cappedAtMaxWeeks = weeksOfLeaveTaken > TOTAL_WEEKS;
  const totalWeeksPaid = Math.min(weeksOfLeaveTaken, TOTAL_WEEKS);
  const higherRateWeeksPaid = Math.min(totalWeeksPaid, HIGHER_RATE_WEEKS);
  const standardRateWeeksPaid = totalWeeksPaid - higherRateWeeksPaid;

  const totalSMP = round2(
    higherRateWeeklyAmount * higherRateWeeksPaid + standardRateWeeklyAmount * standardRateWeeksPaid
  );

  return {
    higherRateWeeklyAmount,
    standardRateWeeklyAmount,
    higherRateWeeksPaid,
    standardRateWeeksPaid,
    totalWeeksPaid,
    totalSMP,
    isCapApplied,
    cappedAtMaxWeeks,
    meetsEarningsThreshold,
  };
}

export function getDefaultInputs(): UKStatutoryMaternityPayInputs {
  return {
    averageWeeklyEarnings: 600,
    weeksOfLeaveTaken: TOTAL_WEEKS,
  };
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
    maximumFractionDigits: 2,
  }).format(value);
}
