/** UK tax data by tax year. Bands, NI and loan thresholds come from the UK Tax Calculator, so the two tools agree. */

import type { RateYear } from '../../../lib/rateYear';
import {
  PA_TAPER_RATE,
  UK_TAX_RATES,
  type LoanTerms,
  type TaxBand,
} from '../UKTaxCalculator/types';
import type { StudentLoanPlan } from './types';

interface PensionLimits {
  annualAllowance: number;
  /** Adjusted income above which the annual allowance tapers */
  taperThreshold: number;
  /** Threshold income up to which the allowance never tapers */
  thresholdIncome: number;
  minimumAllowance: number;
}

const PENSION_2026: PensionLimits = {
  annualAllowance: 60000,
  taperThreshold: 260000,
  thresholdIncome: 200000,
  minimumAllowance: 10000,
};

export const PENSION_LIMITS: Record<RateYear, PensionLimits> = {
  2026: PENSION_2026,
  2027: PENSION_2026,
};

export function getTaxBands(region: 'england' | 'scotland', year: RateYear): TaxBand[] {
  const { englandBands, scotlandBands } = UK_TAX_RATES[year];
  return region === 'scotland' ? scotlandBands : englandBands;
}

export function getLoanTerms(plan: StudentLoanPlan, year: RateYear): LoanTerms {
  if (plan === 'none') return { threshold: Infinity, rate: 0 };
  return UK_TAX_RATES[year].studentLoans[plan === 'postgrad' ? 'postgraduate' : plan];
}

export function calculatePersonalAllowance(totalIncome: number, year: RateYear): number {
  const { personalAllowance, taperThreshold } = UK_TAX_RATES[year];
  if (totalIncome <= taperThreshold) {
    return personalAllowance;
  }

  const reduction = Math.floor((totalIncome - taperThreshold) * PA_TAPER_RATE);
  return Math.max(0, personalAllowance - reduction);
}

export function calculatePALost(totalIncome: number, year: RateYear): number {
  return UK_TAX_RATES[year].personalAllowance - calculatePersonalAllowance(totalIncome, year);
}

export function isInTaxTrap(totalIncome: number, year: RateYear): boolean {
  const { taperThreshold, allowanceFullyLost } = UK_TAX_RATES[year];
  return totalIncome > taperThreshold && totalIncome <= allowanceFullyLost;
}

/** Most that can go into pensions in the year before a tax charge; it tapers only above both limits */
export function pensionAnnualAllowance(
  adjustedIncome: number,
  year: RateYear,
  thresholdIncome: number = adjustedIncome
): number {
  const limits = PENSION_LIMITS[year];
  if (thresholdIncome <= limits.thresholdIncome) return limits.annualAllowance;
  const taper = Math.max(0, adjustedIncome - limits.taperThreshold) / 2;
  return Math.max(limits.minimumAllowance, limits.annualAllowance - taper);
}

export function calculateOptimalPensionToRestorePA(grossIncome: number, year: RateYear): number {
  const trapStart = UK_TAX_RATES[year].taperThreshold;
  if (grossIncome <= trapStart) {
    return 0; // No need, PA is full
  }

  // Sacrificed pay counts in adjusted income, so the pay before sacrifice sets the tapered allowance
  return Math.min(grossIncome - trapStart, pensionAnnualAllowance(grossIncome, year));
}
