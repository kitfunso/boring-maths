/** Tax on each side of the comparison, delegated to the site's US, UK and EU models so every page agrees. */

import type { Currency } from '../../../lib/regions';
import {
  type FederalFilingStatus,
  STANDARD_DEDUCTION,
  employeeFica,
  federalIncomeTax,
  qbiDeduction,
  selfEmploymentTax,
} from '../../../lib/us-tax';
import type { RateYear } from '../../../lib/rateYear';
import { calculateUKTax } from '../UKTaxCalculator/calculations';
import { getDefaultInputs as getUKTaxDefaults } from '../UKTaxCalculator/types';
import { calculateSalary } from '../EUSalaryCalculator/calculations';
import { AT_RATES, bandTax, franceScaleTax, netherlandsTaxes } from '../EUSalaryCalculator/models';

export interface TaxContext {
  readonly year: RateYear; // 2026 means 2026/27 in pound mode
  readonly currency: Currency;
  readonly filingStatus: FederalFilingStatus;
  readonly stateTaxRate: number; // decimal, US only, charged on AGI
  readonly euCountry: string;
  readonly selfEmployedSocialRate: number; // decimal, EUR only
}

export interface TaxSplit {
  readonly socialTax: number; // FICA, National Insurance or social contributions
  readonly incomeTax: number;
}

// GOV.UK self-employed NI, the same in 2026/27 and 2027/28; Class 2 is treated as paid
export const UK_CLASS_4 = {
  lowerProfitsLimit: 12570,
  upperProfitsLimit: 50270,
  mainRate: 0.06,
  upperRate: 0.02,
} as const;

function ukClass4(profit: number): number {
  const { lowerProfitsLimit, upperProfitsLimit, mainRate, upperRate } = UK_CLASS_4;
  const main = Math.max(0, Math.min(profit, upperProfitsLimit) - lowerProfitsLimit);
  return main * mainRate + Math.max(0, profit - upperProfitsLimit) * upperRate;
}

function ukTax(pay: number, year: RateYear) {
  const inputs = { ...getUKTaxDefaults(), grossSalary: Math.max(0, pay), pensionRate: 0 };
  return calculateUKTax(inputs, year);
}

export function employeeTax(pay: number, ctx: TaxContext): TaxSplit {
  if (ctx.currency === 'GBP') {
    const r = ukTax(pay, ctx.year);
    return { socialTax: r.nationalInsurance, incomeTax: r.incomeTax };
  }
  if (ctx.currency === 'EUR') {
    const r = calculateSalary({ countryCode: ctx.euCountry, grossSalary: pay }, ctx.year);
    return { socialTax: r.socialSecurity, incomeTax: r.incomeTax };
  }
  const taxable = Math.max(0, pay - STANDARD_DEDUCTION[ctx.year][ctx.filingStatus]);
  return {
    socialTax: employeeFica(pay, ctx.filingStatus, 0, ctx.year),
    incomeTax:
      federalIncomeTax(taxable, ctx.filingStatus, ctx.year) + Math.max(0, pay) * ctx.stateTaxRate,
  };
}

// SHORTCUT: the country's salary rules on profit; self-employed allowances differ by country
function euProfitTax(income: number, countryCode: string, year: RateYear): number {
  const salary = calculateSalary({ countryCode, grossSalary: income }, year);
  const taxable = income - salary.socialSecurity;
  // Plain scale where the salary model holds a relief for employees only: Austria's low rate on the
  // 13th and 14th salary, France's 10% for work costs (usp.gv.at, Service-Public F1419)
  if (countryCode === 'AT') return bandTax(taxable, AT_RATES[year].bands);
  if (countryCode === 'FR') return franceScaleTax(taxable, year);
  // A Belgian or Italian employee can get money back below zero tax; a contractor cannot
  return Math.max(0, salary.incomeTax);
}

/** Profit is revenue less business expenses; pension and health cover are paid out of it. */
export function contractorTax(
  profit: number,
  retirement: number,
  healthInsurance: number,
  ctx: TaxContext
): TaxSplit {
  const p = Math.max(0, profit);
  if (ctx.currency === 'GBP') {
    // Pension contributions get relief at the marginal rate; private health cover gets none
    return { socialTax: ukClass4(p), incomeTax: ukTax(p - retirement, ctx.year).incomeTax };
  }
  if (ctx.currency === 'EUR') {
    const income = Math.max(0, p - retirement);
    // Dutch box 1 charges the self-employed the same national insurance premiums as employees
    const premiums = ctx.euCountry === 'NL' ? netherlandsTaxes(income, ctx.year).socialSecurity : 0;
    return {
      socialTax: p * ctx.selfEmployedSocialRate + premiums,
      incomeTax: euProfitTax(income, ctx.euCountry, ctx.year),
    };
  }
  const status = ctx.filingStatus;
  const se = selfEmploymentTax(p, 0, status, 0, ctx.year);
  const beforeHealth = p - se.deductibleHalf - retirement;
  // The self-employed health insurance deduction cannot exceed the business's net earnings
  const agi = Math.max(0, beforeHealth - Math.min(healthInsurance, Math.max(0, beforeHealth)));
  const taxableBeforeQbi = Math.max(0, agi - STANDARD_DEDUCTION[ctx.year][status]);
  const qbi = qbiDeduction(agi, taxableBeforeQbi, status, ctx.year);
  const taxable = Math.max(0, taxableBeforeQbi - qbi);
  return {
    socialTax: se.total,
    incomeTax: federalIncomeTax(taxable, status, ctx.year) + agi * ctx.stateTaxRate,
  };
}
