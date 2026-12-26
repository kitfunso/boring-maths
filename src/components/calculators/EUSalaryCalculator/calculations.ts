/**
 * EU Salary Calculator - Calculation Logic
 */

import { rateYear, type RateYear } from '../../../lib/rateYear';
import {
  countryRateYear,
  EU_TAX_DATA,
  type BandCountryTax,
  type SalaryInputs,
  type SalaryResult,
  type EUCountryTax,
} from './types';
import { bandTax } from './models';

export function getCountryByCode(code: string): EUCountryTax | undefined {
  return EU_TAX_DATA.find((c) => c.code === code);
}

function socialContributions(gross: number, country: BandCountryTax, year: RateYear): number {
  const taxableAmount = country.socialSecurityCap
    ? Math.min(gross, country.socialSecurityCap[year])
    : gross;
  return (
    (taxableAmount * country.socialSecurityRate +
      gross * (country.socialSecurityUncappedRate ?? 0)) /
    100
  );
}

export function calculateSocialSecurity(
  gross: number,
  country: BandCountryTax,
  year: RateYear = rateYear()
): number {
  const social = socialContributions(gross, country, year);
  const health = ((gross - social) * (country.healthContributionRate ?? 0)) / 100;
  return social + health;
}

export function calculateIncomeTax(
  gross: number,
  country: BandCountryTax,
  year: RateYear = rateYear()
): number {
  // Taxable income after social security (a health levy is not deductible) and work expenses
  const afterSocial = gross - socialContributions(gross, country, year);
  const exp = country.employeeExpenseDeduction;
  const expenses = exp ? Math.min(exp.cap, (Math.max(0, afterSocial) * exp.rate) / 100) : 0;
  return Math.max(0, bandTax(afterSocial - expenses, country.taxBrackets));
}

export function calculateSalary(inputs: SalaryInputs, year: RateYear = rateYear()): SalaryResult {
  const { countryCode } = inputs;
  const grossSalary = Number.isFinite(inputs.grossSalary) ? Math.max(0, inputs.grossSalary) : 0;
  const country = getCountryByCode(countryCode) || EU_TAX_DATA[0];
  const usedYear = countryRateYear(country, year);

  const { socialSecurity, incomeTax } =
    'detailedModel' in country
      ? country.detailedModel(grossSalary, usedYear)
      : {
          socialSecurity: calculateSocialSecurity(grossSalary, country, usedYear),
          incomeTax: calculateIncomeTax(grossSalary, country, usedYear),
        };
  const totalDeductions = socialSecurity + incomeTax;
  const netSalary = grossSalary - totalDeductions;
  const effectiveTaxRate = grossSalary > 0 ? (totalDeductions / grossSalary) * 100 : 0;

  return {
    country,
    rateYear: usedYear,
    grossSalary,
    socialSecurity,
    incomeTax,
    totalDeductions,
    netSalary,
    effectiveTaxRate,
    monthlyNet: netSalary / 12,
  };
}

export function calculateAllCountries(
  grossSalary: number,
  year: RateYear = rateYear()
): SalaryResult[] {
  return EU_TAX_DATA.map((country) => {
    return calculateSalary({ grossSalary, countryCode: country.code }, year);
  }).sort((a, b) => b.netSalary - a.netSalary);
}

export function formatCurrency(value: number, currency: string = 'EUR'): string {
  // The page is in English, where 32.373 € reads as thirty-two euros
  return new Intl.NumberFormat('en-IE', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatPercent(value: number): string {
  return `${value.toFixed(1)}%`;
}
