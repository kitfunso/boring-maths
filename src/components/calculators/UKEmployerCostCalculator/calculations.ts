/**
 * UK Employer Cost Calculator - Calculation Logic
 */

import type { UKEmployerCostInputs, UKEmployerCostResult, SalaryComparisonRow } from './types';
import { EMPLOYER_RATES } from './types';
import { ukTaxYear, type RateYear } from '../../../lib/rateYear';

/**
 * Calculate employer National Insurance contributions
 * 15% on earnings above £5,000, or above £50,270 for staff with NIC relief
 */
function calculateEmployerNIC(
  grossSalary: number,
  useEmploymentAllowance: boolean,
  hasNICRelief: boolean,
  year: RateYear
): number {
  const { nic: rates, employmentAllowance } = EMPLOYER_RATES[year];
  const threshold = hasNICRelief ? rates.reliefThreshold : rates.threshold;

  if (grossSalary <= threshold) return 0;

  let nic = (grossSalary - threshold) * rates.rate;

  if (useEmploymentAllowance) {
    nic = Math.max(0, nic - employmentAllowance);
  }

  return nic;
}

/**
 * Calculate employer auto-enrolment pension contribution
 * Based on qualifying earnings between lower and upper limits
 */
function calculatePensionContribution(
  grossSalary: number,
  pensionRate: number,
  year: RateYear
): number {
  if (pensionRate <= 0) return 0;

  const { lowerLimit, upperLimit } = EMPLOYER_RATES[year].autoEnrolment;

  if (grossSalary <= lowerLimit) return 0;

  const qualifyingEarnings = Math.min(grossSalary, upperLimit) - lowerLimit;
  return Math.max(0, qualifyingEarnings) * (pensionRate / 100);
}

/**
 * Levy that one more salary adds. The £15,000 allowance is not taken off here: an employer
 * who pays the levy has already used it on the first £3 million of pay.
 */
function calculateApprenticeshipLevy(grossSalary: number, year: RateYear): number {
  return grossSalary * EMPLOYER_RATES[year].apprenticeshipLevyRate;
}

/**
 * Main calculation function for a single salary
 */
export function calculateEmployerCost(
  inputs: UKEmployerCostInputs,
  year: RateYear = ukTaxYear()
): UKEmployerCostResult {
  const { pensionRate, includeApprenticeshipLevy, includeEmploymentAllowance, hasNICRelief } =
    inputs;
  const grossSalary = Math.max(0, inputs.grossSalary);

  const employerNIC = calculateEmployerNIC(
    grossSalary,
    includeEmploymentAllowance,
    hasNICRelief,
    year
  );
  const pensionContribution = calculatePensionContribution(grossSalary, pensionRate, year);
  const apprenticeshipLevy = includeApprenticeshipLevy
    ? calculateApprenticeshipLevy(grossSalary, year)
    : 0;

  const totalEmployerCost = grossSalary + employerNIC + pensionContribution + apprenticeshipLevy;

  const hiddenCostPercentage =
    grossSalary > 0 ? ((totalEmployerCost - grossSalary) / grossSalary) * 100 : 0;

  const employerNICRate = grossSalary > 0 ? (employerNIC / grossSalary) * 100 : 0;

  return {
    grossSalary,
    employerNIC: round(employerNIC),
    employerNICRate: round(employerNICRate, 1),
    pensionContribution: round(pensionContribution),
    apprenticeshipLevy: round(apprenticeshipLevy),
    totalEmployerCost: round(totalEmployerCost),
    hiddenCostPercentage: round(hiddenCostPercentage, 1),
    monthlySalary: round(grossSalary / 12),
    monthlyNIC: round(employerNIC / 12),
    monthlyPension: round(pensionContribution / 12),
    monthlyLevy: round(apprenticeshipLevy / 12),
    monthlyTotal: round(totalEmployerCost / 12),
  };
}

/**
 * Generate comparison table for multiple salary levels
 */
export function calculateComparisonTable(
  salaries: number[],
  inputs: UKEmployerCostInputs,
  year: RateYear = ukTaxYear()
): SalaryComparisonRow[] {
  return salaries.map((salary) => {
    const result = calculateEmployerCost({ ...inputs, grossSalary: salary }, year);
    return {
      salary,
      employerNIC: result.employerNIC,
      pension: result.pensionContribution,
      levy: result.apprenticeshipLevy,
      totalCost: result.totalEmployerCost,
      hiddenCostPct: result.hiddenCostPercentage,
    };
  });
}

/**
 * Round to specified decimal places
 */
function round(value: number, decimals: number = 2): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

/**
 * Format a number as GBP currency
 */
export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}
