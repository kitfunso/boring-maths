/**
 * UK Tax Calculator Types & Constants
 * Rates for income tax, NIC, student loans, and pensions, by tax year
 */

import type { RateYear } from '../../../lib/rateYear';

export type TaxRegion = 'england' | 'scotland';
export type PayFrequency = 'annual' | 'monthly' | 'weekly' | 'daily';
export type StudentLoanPlan = 'none' | 'plan1' | 'plan2' | 'plan4' | 'plan5' | 'postgraduate';
export type PensionType = 'relief_at_source' | 'salary_sacrifice';

export interface UKTaxInputs {
  grossSalary: number;
  taxRegion: TaxRegion;
  payFrequency: PayFrequency;
  studentLoanPlan: StudentLoanPlan;
  alsoPostgraduateLoan?: boolean; // a postgraduate loan next to Plan 1, 2, 4 or 5
  pensionRate: number; // percentage 0-40
  pensionType: PensionType;
  blindPersonsAllowance: boolean;
  taxCodeOverride: string; // e.g. '1257L'
}

export interface TaxBandBreakdown {
  band: string;
  rate: number; // as percentage e.g. 20
  from: number;
  to: number;
  taxableAmount: number;
  tax: number;
}

export interface UKTaxResult {
  grossSalary: number;
  personalAllowance: number;
  taxableIncome: number;
  incomeTax: number;
  nationalInsurance: number;
  studentLoanRepayment: number;
  postgraduateLoanRepayment: number;
  pensionContribution: number; // what goes into the pension
  pensionFromPay: number; // the part taken from pay; relief at source adds the rest
  pensionReliefToClaim: number; // relief above 20%, claimed from HMRC and not in takeHomePay
  pensionAnnualAllowance: number; // above it a tax charge can apply; not in takeHomePay
  totalDeductions: number;
  takeHomePay: number;
  effectiveTaxRate: number; // total deductions / gross as percentage
  marginalRate: number; // tax rate on your next pound
  inAllowanceTaper: boolean; // the next pound also takes away allowance
  taxBands: TaxBandBreakdown[];
  taxCodeKnown: boolean; // false when the code was read as 1257L
  taxRegion: TaxRegion; // the rates used: a tax code with S or C wins over the button
  // Frequency breakdowns
  monthly: number;
  weekly: number;
  daily: number;
}

export function getDefaultInputs(): UKTaxInputs {
  return {
    grossSalary: 35000,
    taxRegion: 'england',
    payFrequency: 'annual',
    studentLoanPlan: 'none',
    alsoPostgraduateLoan: false,
    pensionRate: 5,
    pensionType: 'relief_at_source',
    blindPersonsAllowance: false,
    taxCodeOverride: '1257L',
  };
}

export const PA_TAPER_RATE = 0.5; // £1 of allowance lost per £2 over the threshold

export interface TaxBand {
  name: string;
  rate: number;
  from: number;
  to: number;
}

export interface LoanTerms {
  threshold: number;
  rate: number;
  note?: string; // shown on screen while the threshold is last year's
}

export interface UKTaxRates {
  personalAllowance: number;
  taperThreshold: number;
  allowanceFullyLost: number;
  blindPersonsAllowance: number;
  englandBands: TaxBand[];
  scotlandBands: TaxBand[];
  nic: {
    lowerEarningsLimit: number; // 52 weeks; pay above it counts for the State Pension
    primaryThreshold: number;
    upperEarningsLimit: number;
    mainRate: number;
    upperRate: number;
  };
  studentLoans: Record<Exclude<StudentLoanPlan, 'none'>, LoanTerms>;
}

const Y2026: UKTaxRates = {
  personalAllowance: 12570,
  taperThreshold: 100000,
  allowanceFullyLost: 125140,
  blindPersonsAllowance: 3250,
  englandBands: [
    { name: 'Personal Allowance', rate: 0, from: 1, to: 12570 },
    { name: 'Basic Rate', rate: 0.2, from: 12571, to: 50270 },
    { name: 'Higher Rate', rate: 0.4, from: 50271, to: 125140 },
    { name: 'Additional Rate', rate: 0.45, from: 125141, to: Infinity },
  ],
  scotlandBands: [
    { name: 'Personal Allowance', rate: 0, from: 1, to: 12570 },
    { name: 'Starter Rate', rate: 0.19, from: 12571, to: 16537 },
    { name: 'Basic Rate', rate: 0.2, from: 16538, to: 29526 },
    { name: 'Intermediate Rate', rate: 0.21, from: 29527, to: 43662 },
    { name: 'Higher Rate', rate: 0.42, from: 43663, to: 75000 },
    { name: 'Advanced Rate', rate: 0.45, from: 75001, to: 125140 },
    { name: 'Top Rate', rate: 0.48, from: 125141, to: Infinity },
  ],
  nic: {
    lowerEarningsLimit: 6708, // £129 a week
    primaryThreshold: 12570,
    upperEarningsLimit: 50270,
    mainRate: 0.08, // 8% between thresholds
    upperRate: 0.02, // 2% above UEL
  },
  studentLoans: {
    plan1: { threshold: 26900, rate: 0.09 },
    plan2: { threshold: 29385, rate: 0.09 },
    plan4: { threshold: 33795, rate: 0.09 },
    plan5: { threshold: 25000, rate: 0.09 },
    postgraduate: { threshold: 21000, rate: 0.06 },
  },
};

/** Rates by the year in which the UK tax year began; 2026 means 2026/27. */
export const UK_TAX_RATES: Record<RateYear, UKTaxRates> = {
  2026: Y2026,
  2027: {
    ...Y2026,
    blindPersonsAllowance: 3370,
    // Proposed in the Scottish Budget of 3 December 2026; Parliament votes on them in early 2027
    scotlandBands: [
      { name: 'Personal Allowance', rate: 0, from: 1, to: 12570 },
      { name: 'Starter Rate', rate: 0.19, from: 12571, to: 16676 },
      { name: 'Basic Rate', rate: 0.2, from: 16677, to: 30117 },
      { name: 'Intermediate Rate', rate: 0.21, from: 30118, to: 43662 },
      { name: 'Higher Rate', rate: 0.42, from: 43663, to: 75000 },
      { name: 'Advanced Rate', rate: 0.45, from: 75001, to: 125140 },
      { name: 'Top Rate', rate: 0.48, from: 125141, to: Infinity },
    ],
    nic: { ...Y2026.nic, lowerEarningsLimit: 6916 }, // £133 a week
    studentLoans: {
      ...Y2026.studentLoans,
      plan1: { threshold: 28005, rate: 0.09 },
      plan4: {
        ...Y2026.studentLoans.plan4,
        note: 'Plan 4: 2026/27 threshold, the 2027/28 one is not in yet.',
      },
      plan5: { threshold: 26025, rate: 0.09 },
    },
  },
};

/** Width of the 20% band: taxable income above the allowance */
export function basicRateBand(year: RateYear): number {
  const { englandBands, personalAllowance } = UK_TAX_RATES[year];
  return englandBands[1].to - personalAllowance;
}

// Pay frequency divisors
export const PAY_DIVISORS = {
  annual: 1,
  monthly: 12,
  weekly: 52,
  daily: 365,
};

// Tax relief the pension provider adds with relief at source
export const RELIEF_AT_SOURCE_RATE = 0.2;

// Tax codes that charge one rate on all pay from the job; same rates in 2026/27 and 2027/28
export const FLAT_RATE_CODES: Record<string, { name: string; rate: number }> = {
  NT: { name: 'No Tax', rate: 0 },
  BR: { name: 'Basic Rate', rate: 0.2 },
  D0: { name: 'Higher Rate', rate: 0.4 },
  D1: { name: 'Additional Rate', rate: 0.45 },
  SBR: { name: 'Basic Rate', rate: 0.2 },
  SD0: { name: 'Intermediate Rate', rate: 0.21 },
  SD1: { name: 'Higher Rate', rate: 0.42 },
  SD2: { name: 'Advanced Rate', rate: 0.45 },
  SD3: { name: 'Top Rate', rate: 0.48 },
};
