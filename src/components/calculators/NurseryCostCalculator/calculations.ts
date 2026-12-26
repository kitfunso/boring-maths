/**
 * UK Nursery Cost Calculator - Calculations
 *
 * Calculation logic for UK childcare costs, free hours eligibility,
 * Tax-Free Childcare, and Universal Credit childcare element.
 */

import { calculateUKTax } from '../UKTaxCalculator/calculations';
import { getDefaultInputs as getUKTaxDefaults } from '../UKTaxCalculator/types';
import type {
  NurseryCostInputs,
  NurseryCostResult,
  ChildCostBreakdown,
  UKRegion,
  ChildAge,
} from './types';
import { rateYear, ukTaxYear, type RateYear } from '../../../lib/rateYear';

// =============================================================================
// CONSTANTS
// =============================================================================

/**
 * Average hourly nursery rates by region and age (2025 surveys, England)
 * Source: Daynurseries.co.uk, Coram Family and Childcare Survey
 */
export const HOURLY_RATES: Record<UKRegion, Record<ChildAge, number>> = {
  'inner-london': {
    'under-2': 9.5,
    '2-years': 9.0,
    '3-4-years': 8.5,
  },
  'outer-london': {
    'under-2': 8.0,
    '2-years': 7.5,
    '3-4-years': 7.0,
  },
  'south-east': {
    'under-2': 7.5,
    '2-years': 7.0,
    '3-4-years': 6.5,
  },
  'rest-of-uk': {
    'under-2': 6.5,
    '2-years': 6.0,
    '3-4-years': 5.5,
  },
};

/** Hourly rate from age 21, from 1 April of the year (GOV.UK). */
export const NATIONAL_LIVING_WAGE: Record<RateYear, number> = { 2026: 12.71, 2027: 13.21 };

/** Lowest yearly pay for each parent: 16 hours a week at the wage (S.I. 2015/448, reg. 9). */
export const minIncomePerParent = (wageYear: RateYear): number =>
  Math.round(16 * 52 * NATIONAL_LIVING_WAGE[wageYear] * 100) / 100;

/**
 * Free hours eligibility thresholds
 */
export const FREE_HOURS = {
  /** Universal 15 hours for all 3-4 year olds */
  UNIVERSAL_15: 15,
  /** 30 hours for working parents */
  WORKING_30: 30,
  /** Income per parent above which the scheme stops ("over £100,000") */
  MAX_INCOME_PER_PARENT: 100000,
  /** UC household income threshold, after tax, for 2-year-old 15 hours */
  UC_INCOME_THRESHOLD_2YO: 15400,
  /** Term weeks per year */
  TERM_WEEKS: 38,
};

/**
 * Tax-Free Childcare limits
 */
export const TAX_FREE_CHILDCARE = {
  /** Maximum government contribution per child per year */
  MAX_CONTRIBUTION: 2000,
  /** Maximum for disabled child */
  MAX_CONTRIBUTION_DISABLED: 4000,
  /** Government pays £2 for every £8 deposited (20%) */
  RATE: 0.2,
};

/** Share of the bill that Universal Credit covers */
export const UC_COVERAGE_RATE = 0.85;

/**
 * Highest Universal Credit childcare element a month, by tax year. The 2027/28 amounts are proposed
 * (DWP, 11 November 2026); a higher one for 3 or more children is planned but not published.
 */
export const UC_CHILDCARE_MAX: Record<RateYear, { oneChild: number; twoPlus: number }> = {
  2026: { oneChild: 1071.09, twoPlus: 1836.16 },
  2027: { oneChild: 1108.58, twoPlus: 1900.43 },
};

// =============================================================================
// ELIGIBILITY CHECKS
// =============================================================================

/**
 * Check if eligible for 15 hours universal (all 3-4 year olds)
 */
export function isEligibleFor15HoursUniversal(age: ChildAge): boolean {
  return age === '3-4-years';
}

/** The working-parent schemes and Universal Credit childcare all need every parent in work. */
function isEveryParentWorking(employmentStatus: string): boolean {
  return employmentStatus === 'both-working' || employmentStatus === 'single-working';
}

/** One income for each parent the schemes look at. Only a working couple has two. */
export function getParentIncomes(
  employmentStatus: string,
  parentIncome: number,
  partnerIncome: number
): readonly number[] {
  return employmentStatus === 'both-working' ? [parentIncome, partnerIncome] : [parentIncome];
}

/**
 * Check if eligible for working parent free hours (30 hours from 9 months to school age).
 * GOV.UK tests each parent on their own, so one high or one low income stops the scheme.
 */
export function isEligibleForWorkingParentHours(
  employmentStatus: string,
  parentIncomes: readonly number[],
  wageYear: RateYear = rateYear('04-01')
): boolean {
  if (!isEveryParentWorking(employmentStatus)) return false;

  const minIncome = minIncomePerParent(wageYear);
  return parentIncomes.every(
    (income) => income >= minIncome && income <= FREE_HOURS.MAX_INCOME_PER_PARENT
  );
}

/**
 * Check if eligible for 2-year-old 15 hours (low income on UC).
 * The limit is on income after tax, and each parent has their own allowances.
 */
export function isEligibleFor2YearOldHours(
  benefitStatus: string,
  parentIncomes: readonly number[]
): boolean {
  const householdPayAfterTax = parentIncomes.reduce(
    (sum, grossSalary) =>
      sum + calculateUKTax({ ...getUKTaxDefaults(), grossSalary, pensionRate: 0 }).takeHomePay,
    0
  );
  return (
    benefitStatus === 'universal-credit' &&
    householdPayAfterTax <= FREE_HOURS.UC_INCOME_THRESHOLD_2YO
  );
}

/**
 * Check if eligible for Tax-Free Childcare
 */
export function isEligibleForTaxFreeChildcare(
  employmentStatus: string,
  parentIncomes: readonly number[],
  benefitStatus: string,
  wageYear: RateYear = rateYear('04-01')
): boolean {
  // Cannot use TFC while on UC
  if (benefitStatus === 'universal-credit') return false;

  // GOV.UK sets the same work and income rules as for the free hours
  return isEligibleForWorkingParentHours(employmentStatus, parentIncomes, wageYear);
}

// =============================================================================
// COST CALCULATIONS
// =============================================================================

/**
 * Calculate free hours for a child based on eligibility
 */
export function calculateFreeHours(
  age: ChildAge,
  employmentStatus: string,
  parentIncomes: readonly number[],
  benefitStatus: string,
  wageYear: RateYear = rateYear('04-01')
): number {
  const isWorkingEligible = isEligibleForWorkingParentHours(
    employmentStatus,
    parentIncomes,
    wageYear
  );

  // 3-4 year olds
  if (age === '3-4-years') {
    // All 3-4 year olds get 15 hours universal
    // Working parents get 30 hours
    return isWorkingEligible ? FREE_HOURS.WORKING_30 : FREE_HOURS.UNIVERSAL_15;
  }

  // 2 year olds
  if (age === '2-years') {
    // Working parents get 30 hours from Sept 2025
    if (isWorkingEligible) return FREE_HOURS.WORKING_30;
    // Low income on UC get 15 hours
    if (isEligibleFor2YearOldHours(benefitStatus, parentIncomes)) {
      return FREE_HOURS.UNIVERSAL_15;
    }
    return 0;
  }

  // Under 2s (9 months+)
  if (age === 'under-2') {
    // Working parents get 30 hours from Sept 2025
    return isWorkingEligible ? FREE_HOURS.WORKING_30 : 0;
  }

  return 0;
}

/**
 * Calculate cost breakdown for a single child
 */
export function calculateChildCost(
  child: { id: string; age: ChildAge; hoursPerWeek: number; hasDisability: boolean },
  region: UKRegion,
  employmentStatus: string,
  parentIncomes: readonly number[],
  benefitStatus: string,
  weeksPerYear: number,
  wageYear: RateYear = rateYear('04-01')
): ChildCostBreakdown {
  const hourlyRate = HOURLY_RATES[region][child.age];
  const grossWeeklyCost = child.hoursPerWeek * hourlyRate;

  // Calculate free hours
  const maxFreeHours = calculateFreeHours(
    child.age,
    employmentStatus,
    parentIncomes,
    benefitStatus,
    wageYear
  );

  // Free hours only apply for 38 term weeks
  // If using 52 weeks, free hours value is prorated
  const termWeeksRatio = Math.min(weeksPerYear, FREE_HOURS.TERM_WEEKS) / weeksPerYear;
  const effectiveFreeHours = Math.min(maxFreeHours, child.hoursPerWeek);
  const freeHoursPerWeek = effectiveFreeHours * termWeeksRatio;
  const freeHoursValue = freeHoursPerWeek * hourlyRate;

  const paidHoursPerWeek = child.hoursPerWeek - freeHoursPerWeek;
  const netWeeklyCost = paidHoursPerWeek * hourlyRate;

  const annualGrossCost = grossWeeklyCost * weeksPerYear;
  const annualFreeHoursValue = freeHoursValue * weeksPerYear;
  const annualNetCost = netWeeklyCost * weeksPerYear;

  return {
    childId: child.id,
    age: child.age,
    hoursPerWeek: child.hoursPerWeek,
    hourlyRate,
    grossWeeklyCost,
    freeHoursPerWeek: effectiveFreeHours,
    freeHoursValue,
    paidHoursPerWeek,
    netWeeklyCost,
    annualGrossCost,
    annualFreeHoursValue,
    annualNetCost,
  };
}

/**
 * Calculate Tax-Free Childcare contribution
 */
export function calculateTaxFreeChildcareContribution(
  children: Array<{ hasDisability: boolean; annualNetCost: number }>,
  eligible: boolean
): number {
  if (!eligible) return 0;

  // Government pays 20% up to max for each child; caps cannot be shared between children
  return children.reduce((sum, child) => {
    const maxContribution = child.hasDisability
      ? TAX_FREE_CHILDCARE.MAX_CONTRIBUTION_DISABLED
      : TAX_FREE_CHILDCARE.MAX_CONTRIBUTION;
    return sum + Math.min(child.annualNetCost * TAX_FREE_CHILDCARE.RATE, maxContribution);
  }, 0);
}

/**
 * Calculate Universal Credit childcare element
 */
export function calculateUCChildcareElement(
  childCount: number,
  monthlyCostAfterFreeHours: number,
  eligible: boolean,
  year: RateYear = ukTaxYear()
): number {
  if (!eligible || childCount === 0) return 0;

  const { oneChild, twoPlus } = UC_CHILDCARE_MAX[year];
  const maxMonthly = childCount === 1 ? oneChild : twoPlus;
  const potentialMonthly = monthlyCostAfterFreeHours * UC_COVERAGE_RATE;

  return Math.min(potentialMonthly, maxMonthly) * 12; // Annual amount
}

// =============================================================================
// MAIN CALCULATION
// =============================================================================

/**
 * Main calculation function - computes full childcare costs and support.
 * The wage moves on 1 April and Universal Credit on 6 April, so each has its own year.
 */
export function calculateNurseryCost(
  inputs: NurseryCostInputs,
  year: RateYear = ukTaxYear(),
  wageYear: RateYear = rateYear('04-01')
): NurseryCostResult {
  const {
    region,
    children,
    employmentStatus,
    parentIncome,
    partnerIncome,
    benefitStatus,
    useTaxFreeChildcare,
    weeksPerYear,
  } = inputs;

  const parentIncomes = getParentIncomes(employmentStatus, parentIncome, partnerIncome);

  // Calculate per-child breakdowns
  const childBreakdowns = children.map((child) =>
    calculateChildCost(
      child,
      region,
      employmentStatus,
      parentIncomes,
      benefitStatus,
      weeksPerYear,
      wageYear
    )
  );

  // Aggregate totals
  const totalGrossAnnualCost = childBreakdowns.reduce((sum, c) => sum + c.annualGrossCost, 0);
  const totalFreeHoursValue = childBreakdowns.reduce((sum, c) => sum + c.annualFreeHoursValue, 0);
  const costAfterFreeHours = totalGrossAnnualCost - totalFreeHoursValue;

  // Eligibility checks
  const eligibleFor15HoursUniversal = children.some((c) => c.age === '3-4-years');
  const eligibleFor15HoursWorking = isEligibleForWorkingParentHours(
    employmentStatus,
    parentIncomes,
    wageYear
  );
  const eligibleFor30Hours = eligibleFor15HoursWorking;
  const eligibleFor15Hours2YearOld = isEligibleFor2YearOldHours(benefitStatus, parentIncomes);
  const eligibleForTaxFreeChildcare = isEligibleForTaxFreeChildcare(
    employmentStatus,
    parentIncomes,
    benefitStatus,
    wageYear
  );
  const eligibleForUCChildcare =
    benefitStatus === 'universal-credit' && isEveryParentWorking(employmentStatus);

  // Calculate Tax-Free Childcare contribution
  const taxFreeChildcareContribution = calculateTaxFreeChildcareContribution(
    children.map((child, i) => ({
      hasDisability: child.hasDisability,
      annualNetCost: childBreakdowns[i].annualNetCost,
    })),
    eligibleForTaxFreeChildcare && useTaxFreeChildcare
  );

  // Calculate UC childcare element (mutually exclusive with TFC)
  const monthlyAfterFreeHours = costAfterFreeHours / 12;
  const ucChildcareElement = eligibleForUCChildcare
    ? calculateUCChildcareElement(children.length, monthlyAfterFreeHours, true, year)
    : 0;

  // Use whichever is higher (can't use both)
  const supportAmount = Math.max(taxFreeChildcareContribution, ucChildcareElement);
  const actualTFC = eligibleForUCChildcare ? 0 : taxFreeChildcareContribution;
  const actualUC = eligibleForUCChildcare ? ucChildcareElement : 0;

  // Final costs
  const totalNetAnnualCost = Math.max(0, costAfterFreeHours - supportAmount);
  const monthlyNetCost = totalNetAnnualCost / 12;
  const weeklyNetCost = totalNetAnnualCost / weeksPerYear;

  const totalSavings = totalGrossAnnualCost - totalNetAnnualCost;
  const savingsPercentage = totalGrossAnnualCost > 0 ? totalSavings / totalGrossAnnualCost : 0;

  // Comparison scenarios
  const costWithoutSupport = totalGrossAnnualCost;
  const costWithFreeHoursOnly = costAfterFreeHours;
  const costWithTaxFree = Math.max(0, costAfterFreeHours - taxFreeChildcareContribution);

  return {
    totalGrossAnnualCost,
    totalFreeHoursValue,
    taxFreeChildcareContribution: actualTFC,
    ucChildcareElement: actualUC,
    totalNetAnnualCost,
    monthlyNetCost,
    weeklyNetCost,
    totalSavings,
    savingsPercentage,

    eligibleFor15HoursUniversal,
    eligibleFor15HoursWorking,
    eligibleFor30Hours,
    eligibleFor15Hours2YearOld,
    eligibleForTaxFreeChildcare,
    eligibleForUCChildcare,

    childBreakdowns,

    costWithoutSupport,
    costWithFreeHoursOnly,
    costWithTaxFree,
  };
}

// =============================================================================
// FORMATTING HELPERS
// =============================================================================

/**
 * Format a number as GBP currency
 */
export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
    maximumFractionDigits: 0,
  }).format(value);
}

/**
 * Format a number as GBP currency with pence
 */
export function formatCurrencyPrecise(value: number): string {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

/**
 * Format a number as percentage
 */
export function formatPercent(value: number, decimals: number = 0): string {
  return `${(value * 100).toFixed(decimals)}%`;
}

/**
 * Format hours per week
 */
export function formatHours(hours: number): string {
  return `${hours.toFixed(0)} hrs/week`;
}
