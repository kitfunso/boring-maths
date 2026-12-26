/**
 * US Paycheck Calculator - Calculation Logic
 */

import type { PaycheckInputs, PaycheckResult } from './types';
import {
  PAY_FREQUENCIES,
  FEDERAL_STATUS,
  MEDICARE_ADDITIONAL_RATE,
  MEDICARE_ADDITIONAL_WITHHOLDING_THRESHOLD,
} from './types';
import { stateIncomeTax, statePayrollContributions } from './stateTax';
import { STATE_TAX } from './stateTaxByYear';
import { rateYear, type RateYear } from '../../../lib/rateYear';
import {
  EMPLOYEE_MEDICARE_RATE,
  EMPLOYEE_SOCIAL_SECURITY_RATE,
  STANDARD_DEDUCTION,
  SOCIAL_SECURITY_WAGE_BASE,
  federalIncomeTax,
} from '../../../lib/us-tax';
import { safe } from '../../../lib/nonNegative';

export function calculatePaycheck(
  inputs: PaycheckInputs,
  year: RateYear = rateYear()
): PaycheckResult {
  const { payFrequency, filingStatus, state } = inputs;
  const grossSalary = safe(inputs.grossSalary);
  const additionalWithholding = safe(inputs.additionalWithholding);

  const payPeriods = PAY_FREQUENCIES.find((p) => p.value === payFrequency)?.periods || 26;
  const grossPay = grossSalary / payPeriods;

  // Pre-tax deductions (per paycheck), never more than the paycheck itself
  const preTaxHSA = Math.min(safe(inputs.preTaxHSA), grossPay);
  const preTax401k = Math.min(safe(inputs.preTax401k), grossPay - preTaxHSA);
  const preTaxDeductions = preTax401k + preTaxHSA;

  // Calculate taxable income (annual)
  const annualPreTaxDeductions = preTaxDeductions * payPeriods;
  const standardDeduction = STANDARD_DEDUCTION[year][FEDERAL_STATUS[filingStatus]];
  const taxableIncome = Math.max(0, grossSalary - annualPreTaxDeductions - standardDeduction);

  // Federal income tax (annual)
  const annualFederalTax = federalIncomeTax(taxableIncome, FEDERAL_STATUS[filingStatus], year);
  const federalTax = annualFederalTax / payPeriods + additionalWithholding;

  // Payroll HSA money is outside Social Security and Medicare wages (Pub. 15-B); 401(k) money is not
  const annualHSA = preTaxHSA * payPeriods;
  const ficaWages = Math.max(0, grossSalary - annualHSA);

  // State income tax, from the state's own bands, deduction and credit
  const stateData = STATE_TAX[year][state];
  const incomeForState =
    grossSalary -
    (stateData?.hsaTaxed ? 0 : annualHSA) -
    (stateData?.k401Taxed ? 0 : preTax401k * payPeriods);
  const stateTax =
    stateIncomeTax(stateData, incomeForState, filingStatus, annualFederalTax) / payPeriods;
  const statePayroll =
    statePayrollContributions(stateData, stateData?.hsaTaxed ? grossSalary : ficaWages) /
    payPeriods;

  // Social Security (6.2% up to wage base)
  const ssWageBase = SOCIAL_SECURITY_WAGE_BASE[year];
  const ssableIncome = Math.min(ficaWages, ssWageBase);
  const annualSS = ssableIncome * EMPLOYEE_SOCIAL_SECURITY_RATE;
  const socialSecurity = annualSS / payPeriods;

  // Medicare (1.45% + 0.9% additional withholding above the threshold)
  let annualMedicare = ficaWages * EMPLOYEE_MEDICARE_RATE;
  if (ficaWages > MEDICARE_ADDITIONAL_WITHHOLDING_THRESHOLD) {
    annualMedicare +=
      (ficaWages - MEDICARE_ADDITIONAL_WITHHOLDING_THRESHOLD) * MEDICARE_ADDITIONAL_RATE;
  }
  const medicare = annualMedicare / payPeriods;

  // Total deductions and net pay
  const totalDeductions =
    federalTax + stateTax + statePayroll + socialSecurity + medicare + preTaxDeductions;
  const netPay = grossPay - totalDeductions;

  // Annual figures
  const annualGross = grossSalary;
  const annualNet = netPay * payPeriods;

  // Effective tax rate: extra withholding is an advance that comes back at filing, not tax
  const totalTaxes =
    federalTax - additionalWithholding + stateTax + statePayroll + socialSecurity + medicare;
  const effectiveTaxRate = grossPay > 0 ? (totalTaxes / grossPay) * 100 : 0;

  return {
    grossPay,
    federalTax: Math.max(0, federalTax),
    stateTax: Math.max(0, stateTax),
    statePayroll,
    socialSecurity,
    medicare,
    preTaxDeductions,
    totalDeductions,
    netPay: Math.max(0, netPay),
    effectiveTaxRate,
    annualGross,
    annualNet: Math.max(0, annualNet),
  };
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatPercent(value: number): string {
  return `${value.toFixed(1)}%`;
}

export function getPayFrequencyLabel(frequency: string): string {
  return PAY_FREQUENCIES.find((p) => p.value === frequency)?.label || frequency;
}

export function getStateName(stateCode: string): string {
  return STATE_TAX[2026][stateCode]?.name || stateCode;
}
