/**
 * UK Employer Cost Calculator Types
 * Employer NIC, auto-enrolment pension and apprenticeship levy, by tax year
 */

import type { RateYear } from '../../../lib/rateYear';

export type TaxRegion = 'england' | 'scotland';

export interface UKEmployerCostInputs {
  grossSalary: number;
  taxRegion: TaxRegion;
  pensionRate: number; // percentage 0-25
  includeApprenticeshipLevy: boolean;
  includeEmploymentAllowance: boolean;
  /** Under 21, an apprentice under 25, or a veteran in the first year of civilian work */
  hasNICRelief: boolean;
}

export interface UKEmployerCostResult {
  grossSalary: number;
  employerNIC: number;
  employerNICRate: number; // effective rate as percentage
  pensionContribution: number;
  apprenticeshipLevy: number;
  totalEmployerCost: number;
  hiddenCostPercentage: number;
  monthlySalary: number;
  monthlyNIC: number;
  monthlyPension: number;
  monthlyLevy: number;
  monthlyTotal: number;
}

export interface SalaryComparisonRow {
  salary: number;
  employerNIC: number;
  pension: number;
  levy: number;
  totalCost: number;
  hiddenCostPct: number;
}

export function getDefaultInputs(): UKEmployerCostInputs {
  return {
    grossSalary: 60000,
    taxRegion: 'england',
    pensionRate: 3,
    includeApprenticeshipLevy: false,
    includeEmploymentAllowance: false,
    hasNICRelief: false,
  };
}

const Y2026 = {
  nic: {
    rate: 0.15,
    threshold: 5000, // Secondary threshold
    reliefThreshold: 50270, // Upper secondary threshold: under 21, apprentice under 25, veteran
  },
  employmentAllowance: 10500,
  // Auto-enrolment qualifying earnings band
  autoEnrolment: { lowerLimit: 6240, upperLimit: 50270 },
  // 0.5% of the pay bill, less one £15,000 allowance per employer
  apprenticeshipLevyRate: 0.005,
};

/** 2027/28 is the same: Budget 2026 annex A and the DWP earnings review of 3 November 2026. */
export const EMPLOYER_RATES: Record<RateYear, typeof Y2026> = { 2026: Y2026, 2027: Y2026 };

// Default salary levels for comparison table
export const COMPARISON_SALARIES = [25000, 35000, 50000, 60000, 80000, 100000];
