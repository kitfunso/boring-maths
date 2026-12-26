/** UK £100k Tax Trap: income tax + NI + student loan, with optimal-pension calculation to restore Personal Allowance lost in the £100k-£125,140 taper band. */

import type {
  UK100kInputs,
  UK100kResult,
  TaxBandBreakdown,
  TaxComparison,
  TaxRegion,
  StudentLoanPlan,
} from './types';

import { ukTaxYear, type RateYear } from '../../../lib/rateYear';
import { PA_TAPER_RATE, UK_TAX_RATES } from '../UKTaxCalculator/types';
import {
  getLoanTerms,
  getTaxBands,
  calculatePersonalAllowance,
  calculatePALost,
  calculateOptimalPensionToRestorePA,
  isInTaxTrap,
} from './taxData';

export function calculateIncomeTax(
  taxableIncome: number,
  region: TaxRegion,
  personalAllowance: number,
  year: RateYear
): { total: number; breakdown: TaxBandBreakdown[] } {
  const breakdown: TaxBandBreakdown[] = [];
  const { personalAllowance: fullAllowance, allowanceFullyLost } = UK_TAX_RATES[year];
  let totalTax = 0;
  const taxed = Math.max(0, taxableIncome - personalAllowance);
  let lower = 0;

  // The limits are pounds of income after the allowance, so losing allowance does not widen a band
  for (const band of getTaxBands(region, year).slice(1)) {
    const upper = band.to === allowanceFullyLost ? band.to : band.to - fullAllowance;
    const taxableInBand = Math.min(taxed, upper) - lower;
    if (taxableInBand <= 0) break;

    const taxForBand = taxableInBand * band.rate;
    totalTax += taxForBand;
    breakdown.push({
      name: band.name,
      rate: band.rate,
      taxableAmount: taxableInBand,
      taxPaid: taxForBand,
    });
    lower = upper;
  }

  return { total: Math.round(totalTax), breakdown };
}

/** Employee NI only (not employer NI). */
export function calculateNationalInsurance(grossIncome: number, year: RateYear): number {
  const { primaryThreshold, upperEarningsLimit, mainRate, upperRate } = UK_TAX_RATES[year].nic;
  if (grossIncome <= primaryThreshold) {
    return 0;
  }

  let ni = 0;

  // 8% on earnings between Primary Threshold and Upper Limit
  const mainBandIncome = Math.min(grossIncome, upperEarningsLimit) - primaryThreshold;
  if (mainBandIncome > 0) {
    ni += mainBandIncome * mainRate;
  }

  // 2% on earnings above Upper Limit
  if (grossIncome > upperEarningsLimit) {
    ni += (grossIncome - upperEarningsLimit) * upperRate;
  }

  return Math.round(ni);
}

export function calculateStudentLoan(
  grossIncome: number,
  plan: StudentLoanPlan,
  year: RateYear
): number {
  const config = getLoanTerms(plan, year);

  if (grossIncome <= config.threshold) {
    return 0;
  }

  const repayment = (grossIncome - config.threshold) * config.rate;
  return Math.round(repayment);
}

/** Rate on the next pound of pay, so a limit belongs to the band above it. */
export function calculateMarginalRate(
  income: number,
  region: TaxRegion,
  plan: StudentLoanPlan,
  year: RateYear
): number {
  const { nic, taperThreshold, allowanceFullyLost } = UK_TAX_RATES[year];
  const taxRate = getTaxBands(region, year).find((band) => income < band.to)?.rate ?? 0;

  let niRate = 0;
  if (income >= nic.upperEarningsLimit) niRate = nic.upperRate;
  else if (income >= nic.primaryThreshold) niRate = nic.mainRate;

  const loan = getLoanTerms(plan, year);
  const slRate = income >= loan.threshold ? loan.rate : 0;

  // Each pound in the trap also takes away 50p of allowance, taxed at the same rate
  const trapRate =
    income >= taperThreshold && income < allowanceFullyLost ? taxRate * PA_TAPER_RATE : 0;

  return taxRate + niRate + slRate + trapRate;
}

/** Tax that the lost Personal Allowance adds */
export function calculateTaxTrapCost(
  totalIncome: number,
  region: TaxRegion,
  year: RateYear
): number {
  const allowance = calculatePersonalAllowance(totalIncome, year);
  const actual = calculateIncomeTax(totalIncome, region, allowance, year);
  const withFullAllowance = calculateIncomeTax(
    totalIncome,
    region,
    UK_TAX_RATES[year].personalAllowance,
    year
  );
  return actual.total - withFullAllowance.total;
}

/** Pension that brings pay to £100,000, or as near to it as the pension annual allowance permits. */
export function calculateOptimalPension(
  totalIncome: number,
  currentPension: number,
  year: RateYear
): number {
  return Math.max(currentPension, calculateOptimalPensionToRestorePA(totalIncome, year));
}

export function calculateUK100kTax(
  inputs: UK100kInputs,
  year: RateYear = ukTaxYear()
): UK100kResult {
  const { taxRegion, studentLoanPlan } = inputs;
  const grossSalary = Math.max(0, inputs.grossSalary || 0);
  const bonusIncome = Math.max(0, inputs.bonusIncome || 0);
  const currentPensionPercent = Math.min(100, Math.max(0, inputs.currentPensionPercent || 0));

  const totalIncome = grossSalary + bonusIncome;

  const currentPensionContribution = Math.round(grossSalary * (currentPensionPercent / 100));

  // Taxable income (after pension sacrifice)
  const taxableIncome = totalIncome - currentPensionContribution;

  const personalAllowance = calculatePersonalAllowance(taxableIncome, year);
  const personalAllowanceLost = calculatePALost(taxableIncome, year);

  const { total: incomeTax, breakdown: taxBreakdown } = calculateIncomeTax(
    taxableIncome,
    taxRegion,
    personalAllowance,
    year
  );

  // NI is calculated on (pay with bonus - pension), assuming salary-sacrifice; a personal pension wouldn't reduce NI this way, so real NI could be higher than shown.
  const nationalInsurance = calculateNationalInsurance(taxableIncome, year);

  const studentLoanRepayment = calculateStudentLoan(taxableIncome, studentLoanPlan, year);

  const takeHomePay = taxableIncome - incomeTax - nationalInsurance - studentLoanRepayment;

  const totalDeductions = incomeTax + nationalInsurance + studentLoanRepayment;
  const effectiveTaxRate = totalIncome > 0 ? totalDeductions / totalIncome : 0;

  const marginalTaxRate = calculateMarginalRate(taxableIncome, taxRegion, studentLoanPlan, year);

  const inTaxTrap = isInTaxTrap(taxableIncome, year);
  const taxTrapCost = calculateTaxTrapCost(taxableIncome, taxRegion, year);
  const { taperThreshold, allowanceFullyLost } = UK_TAX_RATES[year];
  const incomeInTrapZone = inTaxTrap
    ? Math.min(taxableIncome, allowanceFullyLost) - taperThreshold
    : 0;

  const optimalPensionContribution = calculateOptimalPension(
    totalIncome,
    currentPensionContribution,
    year
  );

  const optimizedTaxableIncome = totalIncome - optimalPensionContribution;
  const optimizedPA = calculatePersonalAllowance(optimizedTaxableIncome, year);

  // Rounded so that the shown percent, typed in the box, leaves the trap or stays within the allowance
  const roundPercent =
    optimizedPA === UK_TAX_RATES[year].personalAllowance ? Math.ceil : Math.floor;
  const optimalPensionPercent =
    grossSalary > 0 ? roundPercent((optimalPensionContribution / grossSalary) * 1000) / 10 : 0;

  const { total: optimizedIncomeTax } = calculateIncomeTax(
    optimizedTaxableIncome,
    taxRegion,
    optimizedPA,
    year
  );

  const optimizedNI = calculateNationalInsurance(optimizedTaxableIncome, year);
  const optimizedStudentLoan = calculateStudentLoan(optimizedTaxableIncome, studentLoanPlan, year);

  const optimizedTakeHomePay =
    optimizedTaxableIncome - optimizedIncomeTax - optimizedNI - optimizedStudentLoan;

  const currentTotalTax = incomeTax + nationalInsurance;
  const optimizedTotalTax = optimizedIncomeTax + optimizedNI;
  const annualTaxSaved = currentTotalTax - optimizedTotalTax;

  // Total benefit includes tax saved + extra pension value
  const extraPensionContribution = optimalPensionContribution - currentPensionContribution;
  const totalBenefit = annualTaxSaved + extraPensionContribution;

  // Pension gain ratio: how much goes to pension vs take-home reduction
  const takeHomeReduction = takeHomePay - optimizedTakeHomePay;
  const pensionGainRatio = takeHomeReduction > 0 ? extraPensionContribution / takeHomeReduction : 0;

  const comparison: TaxComparison[] = [
    {
      label: 'Gross Salary',
      current: totalIncome,
      optimized: totalIncome,
      difference: 0,
    },
    {
      label: 'Pension Contribution',
      current: currentPensionContribution,
      optimized: optimalPensionContribution,
      difference: optimalPensionContribution - currentPensionContribution,
    },
    {
      label: 'Taxable Income',
      current: taxableIncome,
      optimized: optimizedTaxableIncome,
      difference: optimizedTaxableIncome - taxableIncome,
    },
    {
      label: 'Personal Allowance',
      current: personalAllowance,
      optimized: optimizedPA,
      difference: optimizedPA - personalAllowance,
    },
    {
      label: 'Income Tax',
      current: incomeTax,
      optimized: optimizedIncomeTax,
      difference: optimizedIncomeTax - incomeTax,
    },
    {
      label: 'National Insurance',
      current: nationalInsurance,
      optimized: optimizedNI,
      difference: optimizedNI - nationalInsurance,
    },
    ...(studentLoanPlan === 'none'
      ? []
      : [
          {
            label: 'Student Loan',
            current: studentLoanRepayment,
            optimized: optimizedStudentLoan,
            difference: optimizedStudentLoan - studentLoanRepayment,
          },
        ]),
    {
      label: 'Take-Home Pay',
      current: takeHomePay,
      optimized: optimizedTakeHomePay,
      difference: optimizedTakeHomePay - takeHomePay,
    },
  ];

  return {
    totalIncome,
    taxableIncome,
    personalAllowance,
    personalAllowanceLost,
    incomeTax,
    nationalInsurance,
    studentLoanRepayment,
    currentPensionContribution,
    takeHomePay,
    effectiveTaxRate,
    marginalTaxRate,

    isInTaxTrap: inTaxTrap,
    taxTrapCost,
    incomeInTrapZone,

    optimalPensionContribution,
    optimalPensionPercent,
    optimizedPersonalAllowance: optimizedPA,
    optimizedTakeHomePay,
    annualTaxSaved,
    totalBenefit,
    pensionGainRatio,

    taxBreakdown,
    comparison,
  };
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatPercent(value: number, decimals: number = 1): string {
  return `${(value * 100).toFixed(decimals)}%`;
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-GB').format(Math.round(value));
}
