/**
 * UK Dividend Tax Calculations
 * Tax on dividends and salary vs dividend comparison
 */

import { ukTaxYear, type RateYear } from '../../../lib/rateYear';
import {
  calculateEmployeeNI,
  calculatePersonalAllowance,
  taxOnTaxableIncome,
} from '../UKSalarySacrificeCalculator/calculations';
import { basicRateBand, UK_TAX_RATES } from '../UKTaxCalculator/types';
import type { UKDividendTaxInputs, UKDividendTaxResult, TaxBreakdown, TaxRegion } from './types';
import { DIVIDEND_RATES, ratePercent } from './types';

/**
 * Calculate income tax on salary
 */
function calculateIncomeTax(
  salary: number,
  totalIncome: number,
  region: TaxRegion,
  year: RateYear
): number {
  const allowance = calculatePersonalAllowance(totalIncome, year);
  return taxOnTaxableIncome(Math.max(0, salary - allowance), region, year);
}

/**
 * Calculate dividend tax with breakdown
 */
function calculateDividendTax(
  dividendIncome: number,
  salaryIncome: number,
  year: RateYear
): { tax: number; allowanceUsed: number; breakdown: TaxBreakdown[] } {
  const { allowance, basicRate, higherRate, additionalRate } = DIVIDEND_RATES[year];
  const breakdown: TaxBreakdown[] = [];

  // Dividends use the part of the Personal Allowance that the salary leaves
  const personalAllowance = calculatePersonalAllowance(salaryIncome + dividendIncome, year);
  const coveredByAllowance = Math.min(
    dividendIncome,
    Math.max(0, personalAllowance - salaryIncome)
  );
  if (coveredByAllowance > 0) {
    breakdown.push({ band: 'Personal Allowance', amount: coveredByAllowance, rate: 0, tax: 0 });
  }

  let remaining = dividendIncome - coveredByAllowance;
  const allowanceUsed = Math.min(remaining, allowance);
  breakdown.push({ band: 'Tax-free allowance', amount: allowanceUsed, rate: 0, tax: 0 });

  // The £500 at 0% still uses up band, so it fills the bands from the bottom first
  const label = (name: string, rate: number) => `${name} (${ratePercent(rate)})`;
  const bands = [
    { band: label('Basic rate', basicRate), limit: basicRateBand(year), rate: basicRate },
    {
      band: label('Higher rate', higherRate),
      limit: UK_TAX_RATES[year].allowanceFullyLost,
      rate: higherRate,
    },
    { band: label('Additional rate', additionalRate), limit: Infinity, rate: additionalRate },
  ];
  let taxableSoFar = Math.max(0, salaryIncome - personalAllowance);
  let zeroRated = allowanceUsed;
  let tax = 0;

  for (const { band, limit, rate } of bands) {
    const inBand = Math.min(remaining, Math.max(0, limit - taxableSoFar));
    const free = Math.min(zeroRated, inBand);
    const amount = inBand - free;
    if (amount > 0) {
      breakdown.push({ band, amount, rate, tax: amount * rate });
      tax += amount * rate;
    }
    taxableSoFar += inBand;
    remaining -= inBand;
    zeroRated -= free;
  }

  return { tax, allowanceUsed, breakdown };
}

/**
 * Calculate what tax would be if dividend income was salary instead
 */
function calculateIfSalaryInstead(
  salaryIncome: number,
  dividendIncome: number,
  region: TaxRegion,
  year: RateYear
): number {
  const totalAsSalary = salaryIncome + dividendIncome;
  const incomeTax = calculateIncomeTax(totalAsSalary, totalAsSalary, region, year);
  const ni = calculateEmployeeNI(totalAsSalary, year);
  return incomeTax + ni;
}

export function calculateDividendTaxResult(
  inputs: UKDividendTaxInputs,
  year: RateYear = ukTaxYear()
): UKDividendTaxResult {
  const { taxRegion } = inputs;
  const salaryIncome = Math.max(0, inputs.salaryIncome || 0);
  const dividendIncome = Math.max(0, inputs.dividendIncome || 0);

  const totalIncome = salaryIncome + dividendIncome;

  // Calculate salary taxes
  const incomeTaxOnSalary = calculateIncomeTax(salaryIncome, totalIncome, taxRegion, year);
  const niOnSalary = calculateEmployeeNI(salaryIncome, year);
  // Dividends that take total income over £100,000 cut the allowance, which taxes more of the salary
  const extraSalaryTax =
    incomeTaxOnSalary - calculateIncomeTax(salaryIncome, salaryIncome, taxRegion, year);

  // Calculate dividend tax
  const {
    tax: dividendTax,
    allowanceUsed,
    breakdown,
  } = calculateDividendTax(dividendIncome, salaryIncome, year);

  // Allowance tracking
  const allowanceRemaining = DIVIDEND_RATES[year].allowance - allowanceUsed;

  // Effective dividend tax rate
  const effectiveDividendRate = dividendIncome > 0 ? (dividendTax / dividendIncome) * 100 : 0;

  // Total tax
  const totalTax = incomeTaxOnSalary + niOnSalary + dividendTax;

  // Calculate salary vs dividend saving
  const taxIfAllSalary = calculateIfSalaryInstead(salaryIncome, dividendIncome, taxRegion, year);
  const currentTax = incomeTaxOnSalary + niOnSalary + dividendTax;
  const salaryVsDividendSaving = taxIfAllSalary - currentTax;

  return {
    dividendTax: Math.round(dividendTax * 100) / 100,
    effectiveDividendRate: Math.round(effectiveDividendRate * 10) / 10,
    allowanceUsed,
    allowanceRemaining,
    totalIncome,
    totalTax: Math.round(totalTax * 100) / 100,
    incomeTaxOnSalary: Math.round(incomeTaxOnSalary * 100) / 100,
    extraSalaryTax: Math.round(extraSalaryTax * 100) / 100,
    niOnSalary: Math.round(niOnSalary * 100) / 100,
    dividendBreakdown: breakdown,
    salaryVsDividendSaving: Math.round(salaryVsDividendSaving * 100) / 100,
  };
}

export function formatCurrency(value: number, decimals: number = 0): string {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}
