// US federal brackets, standard deductions, gains bands and wage base by year, for the US tools and their pages.
// 2026: Rev. Proc. 2025-32 and the SSA base page. 2027: Rev. Proc. 2026-35 and IRS Topic 751.
import { RATE_YEARS, rateYear, type RateYear } from './rateYear';

export type FederalFilingStatus =
  | 'single'
  | 'married_jointly'
  | 'married_separately'
  | 'head_of_household';

export interface FederalBracket {
  readonly min: number;
  readonly max: number;
  readonly rate: number; // percent, 22 means 22%
}

type ByStatus<T> = Readonly<Record<FederalFilingStatus, T>>;

export const FEDERAL_BRACKETS: Readonly<Record<RateYear, ByStatus<readonly FederalBracket[]>>> = {
  2026: {
    single: [
      { min: 0, max: 12400, rate: 10 },
      { min: 12400, max: 50400, rate: 12 },
      { min: 50400, max: 105700, rate: 22 },
      { min: 105700, max: 201775, rate: 24 },
      { min: 201775, max: 256225, rate: 32 },
      { min: 256225, max: 640600, rate: 35 },
      { min: 640600, max: Infinity, rate: 37 },
    ],
    married_jointly: [
      { min: 0, max: 24800, rate: 10 },
      { min: 24800, max: 100800, rate: 12 },
      { min: 100800, max: 211400, rate: 22 },
      { min: 211400, max: 403550, rate: 24 },
      { min: 403550, max: 512450, rate: 32 },
      { min: 512450, max: 768700, rate: 35 },
      { min: 768700, max: Infinity, rate: 37 },
    ],
    married_separately: [
      { min: 0, max: 12400, rate: 10 },
      { min: 12400, max: 50400, rate: 12 },
      { min: 50400, max: 105700, rate: 22 },
      { min: 105700, max: 201775, rate: 24 },
      { min: 201775, max: 256225, rate: 32 },
      { min: 256225, max: 384350, rate: 35 },
      { min: 384350, max: Infinity, rate: 37 },
    ],
    head_of_household: [
      { min: 0, max: 17700, rate: 10 },
      { min: 17700, max: 67450, rate: 12 },
      { min: 67450, max: 105700, rate: 22 },
      { min: 105700, max: 201750, rate: 24 },
      { min: 201750, max: 256200, rate: 32 },
      { min: 256200, max: 640600, rate: 35 },
      { min: 640600, max: Infinity, rate: 37 },
    ],
  },
  2027: {
    single: [
      { min: 0, max: 12800, rate: 10 },
      { min: 12800, max: 52025, rate: 12 },
      { min: 52025, max: 109125, rate: 22 },
      { min: 109125, max: 208325, rate: 24 },
      { min: 208325, max: 264550, rate: 32 },
      { min: 264550, max: 661375, rate: 35 },
      { min: 661375, max: Infinity, rate: 37 },
    ],
    married_jointly: [
      { min: 0, max: 25600, rate: 10 },
      { min: 25600, max: 104050, rate: 12 },
      { min: 104050, max: 218250, rate: 22 },
      { min: 218250, max: 416650, rate: 24 },
      { min: 416650, max: 529100, rate: 32 },
      { min: 529100, max: 793650, rate: 35 },
      { min: 793650, max: Infinity, rate: 37 },
    ],
    married_separately: [
      { min: 0, max: 12800, rate: 10 },
      { min: 12800, max: 52025, rate: 12 },
      { min: 52025, max: 109125, rate: 22 },
      { min: 109125, max: 208325, rate: 24 },
      { min: 208325, max: 264550, rate: 32 },
      { min: 264550, max: 396825, rate: 35 },
      { min: 396825, max: Infinity, rate: 37 },
    ],
    head_of_household: [
      { min: 0, max: 18250, rate: 10 },
      { min: 18250, max: 69650, rate: 12 },
      { min: 69650, max: 109100, rate: 22 },
      { min: 109100, max: 208300, rate: 24 },
      { min: 208300, max: 264550, rate: 32 },
      { min: 264550, max: 661350, rate: 35 },
      { min: 661350, max: Infinity, rate: 37 },
    ],
  },
};

export const STANDARD_DEDUCTION: Readonly<Record<RateYear, ByStatus<number>>> = {
  2026: {
    single: 16100,
    married_jointly: 32200,
    married_separately: 16100,
    head_of_household: 24150,
  },
  2027: {
    single: 16600,
    married_jointly: 33200,
    married_separately: 16600,
    head_of_household: 24925,
  },
};

export const SOCIAL_SECURITY_WAGE_BASE: Readonly<Record<RateYear, number>> = {
  2026: 184500,
  2027: 192300,
};

// Fixed in law, not indexed (Form 8959); the 0.9% applies to wages and SE earnings above these.
export const ADDITIONAL_MEDICARE_RATE = 0.009;
export const ADDITIONAL_MEDICARE_THRESHOLDS: Readonly<Record<FederalFilingStatus, number>> = {
  single: 200000,
  married_jointly: 250000,
  married_separately: 125000,
  head_of_household: 200000,
};

// Pub. 505: estimated tax due dates and the income period each one covers.
// 15 January 2028 is a Saturday and the 17th a federal holiday, so the last 2027 payment moves to the 18th.
export const ESTIMATED_TAX_DUE_DATES: Readonly<
  Record<RateYear, readonly { quarter: number; date: string; period: string }[]>
> = {
  2026: [
    { quarter: 1, date: 'April 15, 2026', period: 'Jan 1 - Mar 31' },
    { quarter: 2, date: 'June 15, 2026', period: 'Apr 1 - May 31' },
    { quarter: 3, date: 'September 15, 2026', period: 'Jun 1 - Aug 31' },
    { quarter: 4, date: 'January 15, 2027', period: 'Sep 1 - Dec 31' },
  ],
  2027: [
    { quarter: 1, date: 'April 15, 2027', period: 'Jan 1 - Mar 31' },
    { quarter: 2, date: 'June 15, 2027', period: 'Apr 1 - May 31' },
    { quarter: 3, date: 'September 15, 2027', period: 'Jun 1 - Aug 31' },
    { quarter: 4, date: 'January 18, 2028', period: 'Sep 1 - Dec 31' },
  ],
};

/** Date of the last payment for the year before, which falls after New Year; undefined without a table. */
export function priorYearLastPayment(year: RateYear): string | undefined {
  const prior = RATE_YEARS.find((y) => y === year - 1);
  return prior && ESTIMATED_TAX_DUE_DATES[prior][3].date;
}

export function federalIncomeTax(
  taxableIncome: number,
  status: FederalFilingStatus,
  year: RateYear = rateYear()
): number {
  let tax = 0;
  for (const b of FEDERAL_BRACKETS[year][status]) {
    if (taxableIncome <= b.min) break;
    tax += (Math.min(taxableIncome, b.max) - b.min) * (b.rate / 100);
  }
  return tax;
}

// Schedule SE: 12.4% Social Security (capped) and 2.9% Medicare on 92.35% of net profit
export const SE_EARNINGS_FACTOR = 0.9235;
export const SE_SOCIAL_SECURITY_RATE = 0.124;
export const SE_MEDICARE_RATE = 0.029;
// Schedule SE line 4c: no tax when earnings (92.35% of profit) are under $400
export const SE_MINIMUM_EARNINGS = 400;

export interface SelfEmploymentTax {
  readonly earnings: number;
  readonly socialSecurity: number;
  readonly medicare: number;
  readonly additionalMedicare: number;
  readonly total: number;
  readonly deductibleHalf: number; // Additional Medicare is not deductible
}

/**
 * Own W-2 wages use up the Social Security base first (Schedule SE lines 8-10). The base is per person,
 * so a joint filer's spouse wages only cut the 0.9% threshold (Form 8959 Part II).
 */
export function selfEmploymentTax(
  netProfit: number,
  wages: number,
  status: FederalFilingStatus,
  spouseWages = 0,
  year: RateYear = rateYear()
): SelfEmploymentTax {
  const fullEarnings = Math.max(0, netProfit) * SE_EARNINGS_FACTOR;
  const earnings = fullEarnings < SE_MINIMUM_EARNINGS ? 0 : fullEarnings;
  const w = Math.max(0, wages);
  const householdWages = w + Math.max(0, spouseWages);
  const socialSecurity =
    Math.min(earnings, Math.max(0, SOCIAL_SECURITY_WAGE_BASE[year] - w)) * SE_SOCIAL_SECURITY_RATE;
  const medicare = earnings * SE_MEDICARE_RATE;
  const additionalMedicare =
    Math.max(0, earnings - Math.max(0, ADDITIONAL_MEDICARE_THRESHOLDS[status] - householdWages)) *
    ADDITIONAL_MEDICARE_RATE;
  return {
    earnings,
    socialSecurity,
    medicare,
    additionalMedicare,
    total: socialSecurity + medicare + additionalMedicare,
    deductibleHalf: (socialSecurity + medicare) / 2,
  };
}

// Section 199A: 20% of business income, less above the threshold, never under the minimum.
// 2026: Rev. Proc. 2025-32 section 4.26 and Pub. 505. 2027: Rev. Proc. 2026-35 section 3.28.
export const QBI_RATE = 0.2;
export const QBI_THRESHOLD: Readonly<Record<RateYear, ByStatus<number>>> = {
  2026: {
    single: 201750,
    married_jointly: 403500,
    married_separately: 201775,
    head_of_household: 201750,
  },
  2027: {
    single: 208300,
    married_jointly: 416600,
    married_separately: 208325,
    head_of_household: 208300,
  },
};
export const QBI_PHASE_IN_END: Readonly<Record<RateYear, ByStatus<number>>> = {
  2026: {
    single: 276750,
    married_jointly: 553500,
    married_separately: 276775,
    head_of_household: 276750,
  },
  2027: {
    single: 283300,
    married_jointly: 566600,
    married_separately: 283325,
    head_of_household: 283300,
  },
};
/** The least the deduction can be, once QBI reaches the income floor */
export const QBI_MINIMUM: Readonly<Record<RateYear, { deduction: number; income: number }>> = {
  2026: { deduction: 400, income: 1000 },
  2027: { deduction: 415, income: 1030 },
};

// SHORTCUT: non-SSTB phase-out; a specified service business (consulting, law, health) loses it faster
/**
 * Section 199A for a sole proprietor with no employees or business property: the W-2 wage limit
 * is 0, so above the threshold the 20% falls linearly to 0 across the phase-in range.
 */
export function qbiDeduction(
  qbi: number,
  taxableIncomeBeforeQbi: number,
  status: FederalFilingStatus,
  year: RateYear = rateYear()
): number {
  if (qbi <= 0) return 0;
  const start = QBI_THRESHOLD[year][status];
  const phase = Math.min(
    1,
    Math.max(0, (taxableIncomeBeforeQbi - start) / (QBI_PHASE_IN_END[year][status] - start))
  );
  const deduction = Math.min(
    qbi * QBI_RATE * (1 - phase),
    Math.max(0, taxableIncomeBeforeQbi) * QBI_RATE
  );
  const minimum = QBI_MINIMUM[year];
  return qbi >= minimum.income ? Math.max(deduction, minimum.deduction) : deduction;
}

// Employee FICA liability; employers withhold the 0.9% from $200,000 whatever the filing status
export const EMPLOYEE_SOCIAL_SECURITY_RATE = 0.062;
export const EMPLOYEE_MEDICARE_RATE = 0.0145;

export function employeeFica(
  wages: number,
  status: FederalFilingStatus,
  spouseWages = 0,
  year: RateYear = rateYear()
): number {
  const own = Math.max(0, wages);
  const spouse = Math.max(0, spouseWages);
  const w = own + spouse;
  const base = SOCIAL_SECURITY_WAGE_BASE[year];
  return (
    (Math.min(own, base) + Math.min(spouse, base)) * EMPLOYEE_SOCIAL_SECURITY_RATE +
    w * EMPLOYEE_MEDICARE_RATE +
    Math.max(0, w - ADDITIONAL_MEDICARE_THRESHOLDS[status]) * ADDITIONAL_MEDICARE_RATE
  );
}
