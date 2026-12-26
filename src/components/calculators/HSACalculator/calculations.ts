/**
 * HSA Calculator - Calculation Logic
 *
 * Calculates tax savings, contribution limits, and long-term projections.
 */

import type { HSAInputs, HSAResult } from './types';
import { HSA_LIMITS, MEDICARE_ONLY_FROM_BRACKET, PROJECTION_AGE } from './types';
import { EMPLOYEE_MEDICARE_RATE, EMPLOYEE_SOCIAL_SECURITY_RATE } from '../../../lib/us-tax';
import { rateYear, type RateYear } from '../../../lib/rateYear';

/** Payroll tax saved on each dollar contributed; pay above the wage base only saves Medicare tax. */
export function ficaSavingRate(federalTaxRate: number): number {
  return federalTaxRate >= MEDICARE_ONLY_FROM_BRACKET
    ? EMPLOYEE_MEDICARE_RATE
    : EMPLOYEE_SOCIAL_SECURITY_RATE + EMPLOYEE_MEDICARE_RATE;
}

export function calculateHSA(inputs: HSAInputs, taxYear: RateYear = rateYear()): HSAResult {
  const limits = HSA_LIMITS[taxYear];
  const { coverageType, federalTaxRate, stateTaxRate } = inputs;
  const annualContribution = Math.max(0, inputs.annualContribution);
  const employerContribution = Math.max(0, inputs.employerContribution);
  const age = Math.max(0, inputs.age);
  const currentBalance = Math.max(0, inputs.currentBalance);
  const expectedReturn = Math.min(1000, Math.max(-100, inputs.expectedReturn));
  const annualMedicalExpenses = Math.max(0, inputs.annualMedicalExpenses);

  // Calculate contribution limits
  const baseLimit = limits[coverageType];
  const catchUpAmount = age >= limits.catchUpAge ? limits.catchUp : 0;
  const totalLimit = baseLimit + catchUpAmount;

  // Total contribution (employee + employer)
  const totalContribution = annualContribution + employerContribution;
  const overContribution = Math.max(0, totalContribution - totalLimit);
  const remainingRoom = Math.max(0, totalLimit - totalContribution);

  // Tax savings calculations (only on employee contribution, not employer)
  // Floored at 0: an employer contribution above the limit leaves no room, not negative savings
  const taxableContribution = Math.max(
    0,
    Math.min(annualContribution, totalLimit - employerContribution)
  );
  const federalTaxSavings = taxableContribution * (federalTaxRate / 100);
  const stateTaxSavings = taxableContribution * (stateTaxRate / 100);
  const ficaTaxSavings = taxableContribution * ficaSavingRate(federalTaxRate);
  const totalAnnualTaxSavings = federalTaxSavings + stateTaxSavings + ficaTaxSavings;

  // Effective discount on all that you pay in, the part above the limit included
  const effectiveDiscount =
    annualContribution > 0 ? (totalAnnualTaxSavings / annualContribution) * 100 : 0;

  // Project balance over time
  const annualReturn = expectedReturn / 100;
  void (totalContribution - annualMedicalExpenses); // Net contribution for reference

  const projections: HSAResult['projections'] = [];
  let runningBalance = currentBalance;
  let totalContributions = currentBalance;
  let totalWithdrawals = 0;
  let cumulativeTaxSavings = 0;

  for (let year = 1; year <= PROJECTION_AGE - age; year++) {
    const currentAge = age + year;
    const yearCatchUp = currentAge >= limits.catchUpAge ? limits.catchUp : 0;
    const yearLimit = baseLimit + yearCatchUp;
    const yearContribution = Math.min(totalContribution, yearLimit);

    // Growth on existing balance
    runningBalance = runningBalance * (1 + annualReturn);

    runningBalance += yearContribution;

    // An HSA cannot be overdrawn, so spending stops at the balance
    const withdrawal = Math.min(annualMedicalExpenses, runningBalance);
    runningBalance -= withdrawal;
    totalWithdrawals += withdrawal;

    totalContributions += yearContribution;
    cumulativeTaxSavings += totalAnnualTaxSavings;

    projections.push({
      year,
      age: currentAge,
      contribution: yearContribution,
      balance: Math.round(runningBalance),
      taxSavings: Math.round(cumulativeTaxSavings),
    });
  }

  const projectedBalance = Math.round(runningBalance);
  const totalGrowth = projectedBalance + totalWithdrawals - totalContributions;
  const taxFreeGrowth = totalGrowth; // All HSA growth is tax-free

  return {
    maxContribution: baseLimit,
    catchUpAmount,
    totalLimit,
    totalContribution,
    overContribution,
    remainingRoom,
    federalTaxSavings: round(federalTaxSavings),
    stateTaxSavings: round(stateTaxSavings),
    ficaTaxSavings: round(ficaTaxSavings),
    totalAnnualTaxSavings: round(totalAnnualTaxSavings),
    deductibleContribution: taxableContribution,
    effectiveDiscount: round(effectiveDiscount, 1),
    projectedBalance,
    totalContributions: Math.round(totalContributions),
    totalWithdrawals: Math.round(totalWithdrawals),
    totalGrowth: Math.round(totalGrowth),
    taxFreeGrowth: Math.round(taxFreeGrowth),
    projections,
  };
}

function round(value: number, decimals: number = 0): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatPercent(value: number): string {
  return `${value.toFixed(1)}%`;
}
