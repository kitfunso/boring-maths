/**
 * US Self-Employment Tax Calculator Calculations
 *
 * Calculates SE tax, federal income tax, and quarterly payments.
 */

import type { USSelfEmploymentTaxInputs, USSelfEmploymentTaxResult } from './types';
import {
  ESTIMATED_TAX_DUE_DATES,
  STANDARD_DEDUCTION,
  employeeFica,
  federalIncomeTax,
  qbiDeduction,
  selfEmploymentTax,
} from '../../../lib/us-tax';
import { rateYear, type RateYear } from '../../../lib/rateYear';
import { safe } from '../../../lib/nonNegative';

export function calculateSelfEmploymentTax(
  inputs: USSelfEmploymentTaxInputs,
  year: RateYear = rateYear()
): USSelfEmploymentTaxResult {
  const { filingStatus, deductionType } = inputs;
  const ownWages = safe(inputs.ownWages);
  const spouseWages = filingStatus === 'married_jointly' ? safe(inputs.spouseWages) : 0;
  const otherIncome = safe(inputs.otherIncome);

  // Net self-employment income (after business expenses); a loss still lowers income tax
  const netSelfEmployment = safe(inputs.selfEmploymentIncome) - safe(inputs.businessExpenses);

  const se = selfEmploymentTax(netSelfEmployment, ownWages, filingStatus, spouseWages, year);
  const halfSETaxDeduction = se.deductibleHalf;

  // Calculate federal income tax
  const standardDeduction = STANDARD_DEDUCTION[year][filingStatus];
  const deductionUsed =
    deductionType === 'standard' ? standardDeduction : safe(inputs.itemizedDeductions);

  // Adjusted Gross Income = all income - half SE tax
  const totalIncome = netSelfEmployment + ownWages + spouseWages + otherIncome;
  const agi = totalIncome - halfSETaxDeduction;

  // The 20% QBI deduction comes after the standard or itemized deduction
  const taxableBeforeQbi = Math.max(0, agi - deductionUsed);
  const qbi = qbiDeduction(
    netSelfEmployment - halfSETaxDeduction,
    taxableBeforeQbi,
    filingStatus,
    year
  );
  const taxableIncome = Math.max(0, taxableBeforeQbi - qbi);
  const federalTax = federalIncomeTax(taxableIncome, filingStatus, year);

  const totalTax = se.total + federalTax;

  // Effective rate on income after business expenses
  const effectiveRate = totalIncome > 0 ? (totalTax / totalIncome) * 100 : 0;

  // Quarterly estimated payment: what paychecks have not already covered
  const quarterlyPayment = Math.max(0, totalTax - safe(inputs.taxWithheld)) / 4;

  // After-tax income, less the Social Security and Medicare withheld from wages
  const afterTaxIncome =
    totalIncome - totalTax - employeeFica(ownWages, filingStatus, spouseWages, year);

  return {
    netSelfEmployment: Math.round(netSelfEmployment),
    selfEmploymentTax: Math.round(se.total * 100) / 100,
    socialSecurityTax: Math.round(se.socialSecurity * 100) / 100,
    medicareTax: Math.round(se.medicare * 100) / 100,
    additionalMedicareTax: Math.round(se.additionalMedicare * 100) / 100,
    halfSETaxDeduction: Math.round(halfSETaxDeduction),
    qbiDeduction: Math.round(qbi),
    taxableIncome: Math.round(taxableIncome),
    federalIncomeTax: Math.round(federalTax * 100) / 100,
    totalTax: Math.round(totalTax * 100) / 100,
    effectiveRate: Math.round(effectiveRate * 100) / 100,
    quarterlyPayment: Math.round(quarterlyPayment),
    afterTaxIncome: Math.round(afterTaxIncome),
    quarterlyDueDates: ESTIMATED_TAX_DUE_DATES[year].map((q) => q.date),
  };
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
