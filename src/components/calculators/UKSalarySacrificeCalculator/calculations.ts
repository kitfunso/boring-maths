/**
 * UK Salary Sacrifice Calculations
 * Tax and NI savings from salary sacrifice arrangements
 */

import { ukTaxYear, type RateYear } from '../../../lib/rateYear';
import { PA_TAPER_RATE, UK_TAX_RATES } from '../UKTaxCalculator/types';
import type { UKSalarySacrificeInputs, UKSalarySacrificeResult, TaxRegion } from './types';
import { CHILDCARE_TAX_FREE_LIMIT, EMPLOYER_NI } from './types';

/**
 * Calculate personal allowance (with taper above £100k)
 */
export function calculatePersonalAllowance(grossIncome: number, year: RateYear): number {
  const { personalAllowance, taperThreshold } = UK_TAX_RATES[year];

  // Lose £1 for every £2 over £100k
  const reduction = Math.floor(Math.max(0, grossIncome - taperThreshold) * PA_TAPER_RATE);
  return Math.max(0, personalAllowance - reduction);
}

/**
 * Calculate income tax based on region
 */
function calculateIncomeTax(grossIncome: number, region: TaxRegion, year: RateYear): number {
  const personalAllowance = calculatePersonalAllowance(grossIncome, year);
  return taxOnTaxableIncome(Math.max(0, grossIncome - personalAllowance), region, year);
}

/**
 * Income tax on pay that is left after the Personal Allowance
 */
export function taxOnTaxableIncome(
  taxableIncome: number,
  region: TaxRegion,
  year: RateYear
): number {
  const rates = UK_TAX_RATES[year];
  const bands = region === 'scotland' ? rates.scotlandBands : rates.englandBands;
  let tax = 0;
  let lower = 0;

  for (const band of bands.slice(1)) {
    // The £125,140 limit counts taxable income; the other limits in the table include the allowance
    const upper =
      band.to === rates.allowanceFullyLost ? band.to : band.to - rates.personalAllowance;
    tax += Math.max(0, Math.min(taxableIncome, upper) - lower) * band.rate;
    lower = upper;
  }

  return tax;
}

/**
 * Calculate employee National Insurance
 */
export function calculateEmployeeNI(grossIncome: number, year: RateYear): number {
  const { primaryThreshold, upperEarningsLimit, mainRate, upperRate } = UK_TAX_RATES[year].nic;

  if (grossIncome <= primaryThreshold) return 0;

  let ni = 0;

  // Upper rate (2% above UEL)
  if (grossIncome > upperEarningsLimit) {
    ni += (grossIncome - upperEarningsLimit) * upperRate;
  }

  // Main rate (8% between thresholds)
  const niableIncome = Math.min(grossIncome, upperEarningsLimit) - primaryThreshold;
  if (niableIncome > 0) {
    ni += niableIncome * mainRate;
  }

  return ni;
}

/**
 * Calculate employer National Insurance
 */
function calculateEmployerNI(grossIncome: number, year: RateYear): number {
  const { threshold, rate } = EMPLOYER_NI[year];

  if (grossIncome <= threshold) return 0;

  return (grossIncome - threshold) * rate;
}

export function calculateSalarySacrifice(
  inputs: UKSalarySacrificeInputs,
  year: RateYear = ukTaxYear()
): UKSalarySacrificeResult {
  const { taxRegion, sacrificeType } = inputs;
  const grossSalary = Math.max(0, inputs.grossSalary || 0);
  const sacrificeAmount = Math.min(grossSalary, Math.max(0, inputs.sacrificeAmount || 0));

  // Vouchers above the tax-free limit are taxed like pay
  const taxedBenefit =
    sacrificeType === 'childcare' ? Math.max(0, sacrificeAmount - CHILDCARE_TAX_FREE_LIMIT) : 0;

  // Calculate BEFORE sacrifice
  const grossSalaryBefore = grossSalary;
  const incomeTaxBefore = calculateIncomeTax(grossSalaryBefore, taxRegion, year);
  const niBeforeEmployee = calculateEmployeeNI(grossSalaryBefore, year);
  const niBeforeEmployer = calculateEmployerNI(grossSalaryBefore, year);
  const netPayBefore = grossSalaryBefore - incomeTaxBefore - niBeforeEmployee;

  // Calculate AFTER sacrifice
  const grossSalaryAfter = grossSalary - sacrificeAmount;
  const taxedPayAfter = grossSalaryAfter + taxedBenefit;
  const incomeTaxAfter = calculateIncomeTax(taxedPayAfter, taxRegion, year);
  const niAfterEmployee = calculateEmployeeNI(taxedPayAfter, year);
  const niAfterEmployer = calculateEmployerNI(taxedPayAfter, year);
  const netPayAfter = grossSalaryAfter - incomeTaxAfter - niAfterEmployee;

  // Calculate savings
  const incomeTaxSaved = incomeTaxBefore - incomeTaxAfter;
  const niSavedEmployee = niBeforeEmployee - niAfterEmployee;
  const niSavedEmployer = niBeforeEmployer - niAfterEmployer;
  const totalSavings = incomeTaxSaved + niSavedEmployee;

  // True cost is sacrifice amount minus tax/NI savings
  const trueCostOfBenefit = sacrificeAmount - totalSavings;

  // Effective discount percentage
  const effectiveDiscount = sacrificeAmount > 0 ? (totalSavings / sacrificeAmount) * 100 : 0;

  return {
    sacrificeApplied: sacrificeAmount,
    grossSalaryBefore,
    grossSalaryAfter,
    incomeTaxBefore: Math.round(incomeTaxBefore * 100) / 100,
    incomeTaxAfter: Math.round(incomeTaxAfter * 100) / 100,
    incomeTaxSaved: Math.round(incomeTaxSaved * 100) / 100,
    niBeforeEmployee: Math.round(niBeforeEmployee * 100) / 100,
    niAfterEmployee: Math.round(niAfterEmployee * 100) / 100,
    niSavedEmployee: Math.round(niSavedEmployee * 100) / 100,
    niSavedEmployer: Math.round(niSavedEmployer * 100) / 100,
    netPayBefore: Math.round(netPayBefore * 100) / 100,
    netPayAfter: Math.round(netPayAfter * 100) / 100,
    trueCostOfBenefit: Math.round(trueCostOfBenefit * 100) / 100,
    effectiveDiscount: Math.round(effectiveDiscount * 10) / 10,
    totalSavings: Math.round(totalSavings * 100) / 100,
  };
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}
