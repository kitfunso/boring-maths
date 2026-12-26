/**
 * Rent Affordability Calculator - Calculation Logic
 *
 * Three budgeting frameworks:
 * 1. 30% Rule: Spend no more than 30% of gross income on rent.
 * 2. 50/30/20 Rule: 50% needs, 30% wants, 20% savings. Rent fits in "needs" alongside debts/utilities.
 * 3. 28/36 DTI Rule: Housing costs <= 28% of gross income; total debt <= 36% of gross income.
 *
 * Recommendation uses the most conservative (lowest) max rent across all three rules.
 */

import type { RentAffordabilityInputs, RentAffordabilityResult, RuleResult } from './types';
import type { Currency } from '../../../lib/regions';
import { formatCurrency as formatCurrencyByRegion } from '../../../lib/regions';
import { STANDARD_DEDUCTION, employeeFica, federalIncomeTax } from '../../../lib/us-tax';
import { rateYear, ukTaxYear, ukTaxYearLabel, type RateYear } from '../../../lib/rateYear';
import { calculateUKTax } from '../UKTaxCalculator/calculations';
import { getDefaultInputs as getUKTaxDefaults } from '../UKTaxCalculator/types';

/** What the estimate between gross and net pay assumes, shown under the income box. */
const TAX_ASSUMPTION: Record<Currency, (year: RateYear) => string> = {
  USD: (year) =>
    `Tax estimate: single person, ${year} standard deduction, no state tax or retirement deductions.`,
  GBP: (year) =>
    `Tax estimate: ${ukTaxYearLabel(year)} Income Tax and National Insurance outside Scotland, no pension or student loan.`,
  EUR: () => 'Tax estimate: a flat 30%. Tax differs a lot by country, so check your payslip.',
};

const taxYearFor = (currency: Currency): RateYear =>
  currency === 'GBP' ? ukTaxYear() : rateYear();

export const taxAssumption = (currency: Currency, year = taxYearFor(currency)): string =>
  TAX_ASSUMPTION[currency](year);

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function estimateNetFromGross(monthlyGross: number, currency: Currency, year: RateYear): number {
  const gross = monthlyGross * 12;
  if (currency === 'USD') {
    const taxable = Math.max(0, gross - STANDARD_DEDUCTION[year].single);
    const tax = federalIncomeTax(taxable, 'single', year) + employeeFica(gross, 'single', 0, year);
    return (gross - tax) / 12;
  }
  if (currency === 'GBP') {
    const pay = { ...getUKTaxDefaults(), grossSalary: gross, pensionRate: 0 };
    return calculateUKTax(pay, year).takeHomePay / 12;
  }
  return monthlyGross * 0.7;
}

/** Net pay rises with gross pay, so halve the range until it closes. */
function estimateGrossFromNet(monthlyNet: number, currency: Currency, year: RateYear): number {
  let low = monthlyNet;
  let high = monthlyNet * 3;
  for (let i = 0; i < 50; i++) {
    const mid = (low + high) / 2;
    if (estimateNetFromGross(mid, currency, year) < monthlyNet) low = mid;
    else high = mid;
  }
  return high;
}

export function calculateRentAffordability(
  inputs: RentAffordabilityInputs,
  year: RateYear = taxYearFor(inputs.currency)
): RentAffordabilityResult {
  const {
    monthlyIncome,
    incomeType,
    existingDebts,
    savingsGoalPercent,
    includeUtilities,
    estimatedUtilities,
    currency,
  } = inputs;

  const grossIncome =
    incomeType === 'gross'
      ? monthlyIncome
      : round2(estimateGrossFromNet(monthlyIncome, currency, year));
  const netIncome =
    incomeType === 'net'
      ? monthlyIncome
      : round2(estimateNetFromGross(monthlyIncome, currency, year));

  const utilityCost = includeUtilities ? estimatedUtilities : 0;

  // -------------------------------------------------------------------------
  // Rule 1: 30% Rule (based on gross income)
  // -------------------------------------------------------------------------
  const thirtyPercentMax = round2(grossIncome * 0.3 - utilityCost);
  const maxRent30: RuleResult = {
    maxRent: Math.max(0, thirtyPercentMax),
    isAffordable: thirtyPercentMax > 0,
    label: '30% Rule',
    description: 'Spend no more than 30% of gross income on rent.',
  };

  // -------------------------------------------------------------------------
  // Rule 2: 50/30/20 Rule (based on net income)
  // -------------------------------------------------------------------------
  const needsBudget = round2(netIncome * 0.5);
  const wantsBudget = round2(netIncome * 0.3);
  const savingsBudget = round2(netIncome * 0.2);

  // Rent comes out of needs, alongside debts and utilities.
  const fiftyThirtyTwentyMax = round2(needsBudget - existingDebts - utilityCost);
  const maxRent5030: RuleResult = {
    maxRent: Math.max(0, fiftyThirtyTwentyMax),
    isAffordable: fiftyThirtyTwentyMax > 0,
    label: '50/30/20 Rule',
    description:
      'Half of net income for needs, less debts and utilities. Food and insurance are needs too, so leave room for them.',
  };

  // -------------------------------------------------------------------------
  // Rule 3: 28/36 DTI Rule (based on gross income)
  // -------------------------------------------------------------------------
  const housingMax28 = round2(grossIncome * 0.28 - utilityCost);
  const totalDebtMax36 = round2(grossIncome * 0.36 - existingDebts - utilityCost);
  const dtiMax = round2(Math.min(housingMax28, totalDebtMax36));
  const maxRent2836: RuleResult = {
    maxRent: Math.max(0, dtiMax),
    isAffordable: dtiMax > 0,
    label: '28/36 DTI Rule',
    description: 'Housing <= 28% gross income; total debt (housing + other) <= 36% gross income.',
  };

  // -------------------------------------------------------------------------
  // Recommendation: most conservative
  // -------------------------------------------------------------------------
  const recommendedMax = Math.max(
    0,
    Math.min(maxRent30.maxRent, maxRent5030.maxRent, maxRent2836.maxRent)
  );

  // -------------------------------------------------------------------------
  // Post-rent breakdown (using net income and recommended max)
  // -------------------------------------------------------------------------
  const totalHousing = recommendedMax + utilityCost;
  const remainingAfterRent = round2(netIncome - totalHousing - existingDebts);
  const savingsTarget = round2(netIncome * (savingsGoalPercent / 100));
  const savingsAfterRent = round2(Math.max(0, remainingAfterRent - savingsTarget));
  const savingsShortfall = round2(Math.max(0, savingsTarget - remainingAfterRent));

  const effectiveIncome = netIncome;

  return {
    maxRent30Percent: maxRent30,
    maxRent50_30_20: maxRent5030,
    maxRent28_36: maxRent2836,
    recommendedMax,
    remainingAfterRent,
    savingsAfterRent,
    savingsShortfall,
    budgetBreakdown: {
      needs: needsBudget,
      wants: wantsBudget,
      savings: savingsBudget,
    },
    effectiveIncome,
  };
}

export function formatCurrency(value: number, currency: Currency = 'USD'): string {
  return formatCurrencyByRegion(value, currency, 0);
}

export function formatPercent(value: number): string {
  return `${Math.round(value)}%`;
}
