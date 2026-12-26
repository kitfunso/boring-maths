/**
 * W2 to 1099 Calculator - Calculation Logic
 *
 * Converts W2 employee compensation to equivalent 1099 contractor rate.
 * Accounts for:
 * - Self-employment tax on the profit, less the FICA an employee already pays
 * - Health insurance costs
 * - Retirement match loss
 * - PTO value
 * - Business expenses
 */

import type { Currency } from '../../../lib/regions';
import type { W2To1099CalculatorInputs, W2To1099CalculatorResult, CostBreakdown } from './types';
import {
  EMPLOYER_FICA_RATE,
  STANDARD_ANNUAL_HOURS,
  WORKING_DAYS_PER_YEAR,
  BILLABLE_HOURS_RATIO,
  MONTHLY_BUSINESS_EXPENSES,
} from './types';
import {
  EMPLOYEE_MEDICARE_RATE,
  EMPLOYEE_SOCIAL_SECURITY_RATE,
  SOCIAL_SECURITY_WAGE_BASE,
  employeeFica,
  selfEmploymentTax as seTax,
} from '../../../lib/us-tax';
import { rateYear, type RateYear } from '../../../lib/rateYear';
import { safe } from '../../../lib/nonNegative';

/** Profit that leaves `target` after self-employment tax. Each pass closes 85% of the gap. */
function profitForTakeHome(target: number, year: RateYear): number {
  let profit = target;
  for (let i = 0; i < 40; i++) profit = target + seTax(profit, 0, 'single', 0, year).total;
  return profit;
}

/**
 * Calculate the equivalent 1099 rate from W2 compensation
 */
export function calculateW2To1099(
  inputs: W2To1099CalculatorInputs,
  year: RateYear = rateYear()
): W2To1099CalculatorResult {
  const { inputMode } = inputs;
  const w2HourlyRate = safe(inputs.w2HourlyRate);
  const w2AnnualSalary = safe(inputs.w2AnnualSalary);
  const healthInsuranceMonthly = safe(inputs.healthInsuranceMonthly);
  const retirement401kMatch = safe(inputs.retirement401kMatch);
  const ptoDays = safe(inputs.ptoDays);
  const otherBenefitsAnnual = safe(inputs.otherBenefitsAnnual);

  // Calculate base salary from input mode
  const baseSalary = inputMode === 'hourly' ? w2HourlyRate * STANDARD_ANNUAL_HOURS : w2AnnualSalary;

  const baseHourly = inputMode === 'salary' ? w2AnnualSalary / STANDARD_ANNUAL_HOURS : w2HourlyRate;

  if (baseSalary <= 0) {
    return getEmptyResult();
  }

  // Calculate employer FICA (what employer pays for W2 employee)
  // 7.65% up to SS wage base, then 1.45% Medicare only above
  const wageBase = SOCIAL_SECURITY_WAGE_BASE[year];
  const employerFicaLoss =
    baseSalary <= wageBase
      ? baseSalary * EMPLOYER_FICA_RATE
      : wageBase * EMPLOYEE_SOCIAL_SECURITY_RATE + baseSalary * EMPLOYEE_MEDICARE_RATE;

  // Health insurance cost (annual)
  const healthInsuranceCost = healthInsuranceMonthly * 12;

  // Retirement match loss (employer contribution)
  const retirementMatchLoss = baseSalary * (retirement401kMatch / 100);

  // Days off a contractor pays for: the billable hours below are not reduced for them
  const dailyRate = baseSalary / WORKING_DAYS_PER_YEAR;
  const ptoValue = dailyRate * ptoDays;

  // Other benefits loss
  const otherBenefitsLoss = otherBenefitsAnnual;

  // Business expenses (annual)
  const businessExpenses = MONTHLY_BUSINESS_EXPENSES * 12;

  // An employee takes home the salary less their own FICA, so only the rest of SE tax is extra
  const ownFica = employeeFica(baseSalary, 'single', 0, year);
  const profit = profitForTakeHome(
    baseSalary - ownFica + healthInsuranceCost + retirementMatchLoss + ptoValue + otherBenefitsLoss,
    year
  );
  const selfEmploymentTax = seTax(profit, 0, 'single', 0, year).total;

  // Total W2 value (salary + benefits); the salary already pays the days off
  const totalW2Value =
    baseSalary + employerFicaLoss + healthInsuranceCost + retirementMatchLoss + otherBenefitsLoss;

  // The yearly revenue a contractor needs, and how far it sits above the salary
  const equivalent1099Annual = profit + businessExpenses;
  const totalAdditionalCosts = equivalent1099Annual - baseSalary;

  // Billable hours (accounting for non-billable time)
  const annualBillableHours = STANDARD_ANNUAL_HOURS * BILLABLE_HOURS_RATIO;

  // Unbilled time raises the hourly rate, not the yearly revenue
  const equivalent1099Hourly = equivalent1099Annual / annualBillableHours;

  // Calculate multiplier
  const multiplier = equivalent1099Hourly / baseHourly;

  // Build breakdown for display
  const breakdown: CostBreakdown[] = [
    {
      label: 'Base Salary',
      w2Value: baseSalary,
      contractorCost: baseSalary,
      note: 'Your base compensation',
    },
    {
      label: 'Extra Self-Employment Tax',
      w2Value: 0,
      contractorCost: selfEmploymentTax - ownFica,
      note: `${formatCurrency(selfEmploymentTax)} on your profit, less the ${formatCurrency(ownFica)} FICA you pay now`,
    },
    {
      label: 'Employer FICA (lost)',
      w2Value: employerFicaLoss,
      contractorCost: 0,
      note: `7.65% up to ${formatCurrency(wageBase)}, then 1.45%`,
    },
    {
      label: 'Health Insurance',
      w2Value: healthInsuranceCost,
      contractorCost: healthInsuranceCost,
      note: 'Employer-provided vs self-funded',
    },
    {
      label: '401k Match',
      w2Value: retirementMatchLoss,
      contractorCost: retirementMatchLoss,
      note: `${retirement401kMatch}% employer contribution`,
    },
    {
      label: 'PTO Value',
      w2Value: 0,
      contractorCost: ptoValue,
      note: `${ptoDays} days: already in your W2 salary, unpaid on a 1099`,
    },
    {
      label: 'Other Benefits',
      w2Value: otherBenefitsLoss,
      contractorCost: otherBenefitsLoss,
      note: 'Dental, vision, life insurance, etc.',
    },
    {
      label: 'Business Expenses',
      w2Value: 0,
      contractorCost: businessExpenses,
      note: 'Software, equipment, accounting, etc.',
    },
  ];

  return {
    w2HourlyRate: baseHourly,
    w2AnnualSalary: baseSalary,
    equivalent1099Hourly: Math.round(equivalent1099Hourly * 100) / 100,
    equivalent1099Annual: Math.round(equivalent1099Annual),
    multiplier: Math.round(multiplier * 100) / 100,
    selfEmploymentTax: Math.round(selfEmploymentTax),
    employerFicaLoss: Math.round(employerFicaLoss),
    healthInsuranceCost: Math.round(healthInsuranceCost),
    retirementMatchLoss: Math.round(retirementMatchLoss),
    ptoValue: Math.round(ptoValue),
    otherBenefitsLoss: Math.round(otherBenefitsLoss),
    businessExpenses: Math.round(businessExpenses),
    totalW2Value: Math.round(totalW2Value),
    totalAdditionalCosts: Math.round(totalAdditionalCosts),
    billableHoursRatio: BILLABLE_HOURS_RATIO,
    annualBillableHours: Math.round(annualBillableHours),
    breakdown,
  };
}

function getEmptyResult(): W2To1099CalculatorResult {
  return {
    w2HourlyRate: 0,
    w2AnnualSalary: 0,
    equivalent1099Hourly: 0,
    equivalent1099Annual: 0,
    multiplier: 0,
    selfEmploymentTax: 0,
    employerFicaLoss: 0,
    healthInsuranceCost: 0,
    retirementMatchLoss: 0,
    ptoValue: 0,
    otherBenefitsLoss: 0,
    businessExpenses: 0,
    totalW2Value: 0,
    totalAdditionalCosts: 0,
    billableHoursRatio: BILLABLE_HOURS_RATIO,
    annualBillableHours: 0,
    breakdown: [],
  };
}

/**
 * Format currency in USD
 */
export function formatCurrency(value: number, currency: Currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

/**
 * Format hourly rate
 */
export function formatHourlyRate(value: number, currency: Currency = 'USD'): string {
  const formatted = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
  return `${formatted}/hr`;
}

/**
 * Format percentage
 */
export function formatPercent(value: number, decimals: number = 0): string {
  return `${(value * 100).toFixed(decimals)}%`;
}

/**
 * Format multiplier
 */
export function formatMultiplier(value: number): string {
  return `${value.toFixed(2)}x`;
}
