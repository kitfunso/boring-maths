/**
 * 401k Calculator Calculations
 *
 * Projects retirement savings with employer matching and compound growth.
 */

import {
  LIMITS_401K,
  type Calculator401kInputs,
  type Calculator401kResult,
  type YearlyData,
} from './types';
import { rateYear, type RateYear } from '../../../lib/rateYear';

const MAX_AGE = 120;
const MAX_GROWTH_PERCENT = 1000;

/** Most an employee can put in for the year they reach this age. */
export function employeeLimit(age: number, taxYear: RateYear = rateYear()): number {
  const { employee, catchUp, catchUp60To63 } = LIMITS_401K[taxYear];
  if (age < 50) return employee;
  return employee + (age >= 60 && age <= 63 ? catchUp60To63 : catchUp);
}

export function calculate401k(
  inputs: Calculator401kInputs,
  taxYear: RateYear = rateYear()
): Calculator401kResult {
  const { currentAge } = inputs;
  // Money and shares cannot be negative; the upper ends stop a typing slip from freezing the page
  const retirementAge = Math.min(MAX_AGE, inputs.retirementAge);
  const currentBalance = Math.max(0, inputs.currentBalance);
  const annualSalary = Math.max(0, inputs.annualSalary);
  const contributionPercent = Math.max(0, inputs.contributionPercent);
  const employerMatchPercent = Math.max(0, inputs.employerMatchPercent);
  const employerMatchLimit = Math.max(0, inputs.employerMatchLimit);
  const annualReturn = Math.min(MAX_GROWTH_PERCENT, Math.max(-100, inputs.annualReturn));
  const salaryGrowth = Math.min(MAX_GROWTH_PERCENT, Math.max(-100, inputs.salaryGrowth));

  const yearsToRetirement = retirementAge - currentAge;
  // The input is a yearly return, so twelve months must compound to it exactly
  const monthlyReturn = Math.pow(1 + annualReturn / 100, 1 / 12) - 1;

  let balance = currentBalance;
  let totalYourContributions = 0;
  let totalEmployerContributions = 0;
  let currentSalary = annualSalary;

  const yearlyBreakdown: YearlyData[] = [];

  for (let year = 0; year < yearsToRetirement; year++) {
    const age = currentAge + year + 1;

    // Calculate annual contributions
    const yourAnnualContribution = currentSalary * (contributionPercent / 100);

    const cappedYourContribution = Math.min(yourAnnualContribution, employeeLimit(age, taxYear));

    // The employer matches money that goes in, up to a share of the pay that counts
    const matchablePay = Math.min(currentSalary, LIMITS_401K[taxYear].compensation);
    const employerAnnualContribution =
      Math.min(cappedYourContribution, matchablePay * (employerMatchLimit / 100)) *
      (employerMatchPercent / 100);

    totalYourContributions += cappedYourContribution;
    totalEmployerContributions += employerAnnualContribution;

    // Monthly compounding
    const monthlyContribution = (cappedYourContribution + employerAnnualContribution) / 12;

    for (let month = 0; month < 12; month++) {
      balance = balance * (1 + monthlyReturn) + monthlyContribution;
    }

    yearlyBreakdown.push({
      age,
      salary: Math.round(currentSalary),
      yourContribution: Math.round(cappedYourContribution),
      employerContribution: Math.round(employerAnnualContribution),
      yearEndBalance: Math.round(balance),
    });

    // Apply salary growth for next year
    currentSalary *= 1 + salaryGrowth / 100;
  }

  const investmentGrowth =
    balance - currentBalance - totalYourContributions - totalEmployerContributions;

  // 4% safe withdrawal rate
  const monthlyIncomeAt4Percent = (balance * 0.04) / 12;

  return {
    totalAtRetirement: Math.round(balance),
    totalContributions: Math.round(totalYourContributions),
    employerContributions: Math.round(totalEmployerContributions),
    investmentGrowth: Math.round(investmentGrowth),
    yearlyBreakdown,
    monthlyIncomeAt4Percent: Math.round(monthlyIncomeAt4Percent),
  };
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);
}
