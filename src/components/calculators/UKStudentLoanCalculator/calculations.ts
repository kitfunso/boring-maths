/**
 * UK Student Loan Calculations
 * Repayment projections for Plan 1, 2, 4, 5 and Postgrad
 */

import { ukTaxYear, type RateYear } from '../../../lib/rateYear';
import type { UKStudentLoanInputs, UKStudentLoanResult, YearlyBreakdown } from './types';
import { getLoanThreshold, LOAN_PLANS, FIRST_LOAN_YEAR, MAX_YEARS_AHEAD } from './types';

// Plan 2 from 1 Sept 2026 (gov.uk): RPI 4.1% plus up to 3 points scaled by income, then the 6% cap.
const PLAN2_RPI = 0.041;
const PLAN2_RATE_CAP = 0.06;
const PLAN2_UPPER_THRESHOLD = 52885;

function getPlan2InterestRate(
  annualSalary: number,
  taxYear: RateYear,
  thresholdGrowth: number
): number {
  const lower = getLoanThreshold('plan2', taxYear).threshold * thresholdGrowth;
  const upper = PLAN2_UPPER_THRESHOLD * thresholdGrowth;
  const progress = Math.min(1, Math.max(0, (annualSalary - lower) / (upper - lower)));
  return Math.min(PLAN2_RATE_CAP, PLAN2_RPI + progress * 0.03);
}

function getAnnualInterestRate(
  annualSalary: number,
  plan: keyof typeof LOAN_PLANS,
  taxYear: RateYear,
  thresholdGrowth = 1
): number {
  if (plan === 'plan2') return getPlan2InterestRate(annualSalary, taxYear, thresholdGrowth);
  return LOAN_PLANS[plan].interestRate;
}

/**
 * Calculate annual repayment
 */
function calculateAnnualRepayment(
  annualSalary: number,
  plan: keyof typeof LOAN_PLANS,
  taxYear: RateYear,
  thresholdGrowth: number
): number {
  const { rate } = LOAN_PLANS[plan];
  const threshold = getLoanThreshold(plan, taxYear).threshold * thresholdGrowth;

  if (annualSalary <= threshold) return 0;

  return (annualSalary - threshold) * rate;
}

/**
 * Project loan repayment over time
 */
export function calculateStudentLoan(
  inputs: UKStudentLoanInputs,
  taxYear: RateYear = ukTaxYear()
): UKStudentLoanResult {
  const { loanPlan } = inputs;
  const loanBalance = Math.max(0, inputs.loanBalance || 0);
  const annualSalary = Math.max(0, inputs.annualSalary || 0);
  const salaryGrowth = Math.min(100, Math.max(0, inputs.salaryGrowth || 0));
  const plan = LOAN_PLANS[loanPlan];

  const currentYear = new Date().getFullYear();
  // An earlier year is an empty or half-typed field
  const firstDueYear = inputs.firstDueYear >= FIRST_LOAN_YEAR ? inputs.firstDueYear : currentYear;
  const usedDueYear = Math.min(firstDueYear, currentYear + MAX_YEARS_AHEAD);
  const writeOffDate = usedDueYear + plan.writeOffYears;
  const yearsLeft = Math.max(0, writeOffDate - currentYear);
  // Interest runs before the first due April, but nothing is repaid yet
  const yearsBeforeDue = Math.max(0, usedDueYear - currentYear);

  let balance = loanBalance;
  let totalRepaid = 0;
  let totalInterest = 0;
  let currentSalary = annualSalary;
  // Later thresholds are not published; one that stands still for 30 years overstates what you pay
  let thresholdGrowth = 1;
  const thresholdRisesFrom = 'thresholdRisesFrom' in plan ? plan.thresholdRisesFrom : 0;
  let yearsToRepay = 0;
  let firstDueRepayment = 0;
  const yearlyBreakdown: YearlyBreakdown[] = [];

  // Project year by year until write-off or paid off
  for (let year = 1; year <= yearsLeft && balance > 0; year++) {
    // Calculate interest for the year (simplified - applied at year end)
    const interestCharged =
      balance * getAnnualInterestRate(currentSalary, loanPlan, taxYear, thresholdGrowth);
    balance += interestCharged;
    totalInterest += interestCharged;

    // Calculate repayment for this year
    const annualRepayment =
      year > yearsBeforeDue
        ? calculateAnnualRepayment(currentSalary, loanPlan, taxYear, thresholdGrowth)
        : 0;
    if (year === yearsBeforeDue + 1) firstDueRepayment = annualRepayment;
    const actualRepayment = Math.min(annualRepayment, balance);

    balance -= actualRepayment;
    totalRepaid += actualRepayment;

    yearlyBreakdown.push({
      year: currentYear + year,
      salary: Math.round(currentSalary),
      repayment: Math.round(actualRepayment * 100) / 100,
      interestCharged: Math.round(interestCharged * 100) / 100,
      balanceEnd: Math.max(0, Math.round(balance * 100) / 100),
    });

    if (balance <= 0) {
      yearsToRepay = Math.max(1, year - yearsBeforeDue);
      break;
    }

    // Increase salary for next year
    currentSalary *= 1 + salaryGrowth / 100;
    if (currentYear + year >= thresholdRisesFrom) thresholdGrowth *= 1 + salaryGrowth / 100;
  }

  const willRepayInFull = balance <= 0;
  const amountWrittenOff = willRepayInFull ? 0 : Math.max(0, balance);

  if (!willRepayInFull) {
    yearsToRepay = yearsLeft - yearsBeforeDue;
  }

  const monthlyRepayment = Math.min(loanBalance, firstDueRepayment / 12);
  const firstYearRepayment = yearlyBreakdown[yearsBeforeDue]?.repayment ?? 0;

  return {
    monthlyRepayment: Math.round(monthlyRepayment * 100) / 100,
    annualRepayment: Math.round(firstYearRepayment * 100) / 100,
    yearsToRepay,
    yearsLeft,
    totalRepaid: Math.round(totalRepaid * 100) / 100,
    totalInterest: Math.round(totalInterest * 100) / 100,
    writeOffDate,
    amountWrittenOff: Math.round(amountWrittenOff * 100) / 100,
    willRepayInFull,
    interestRate: getAnnualInterestRate(annualSalary, loanPlan, taxYear),
    yearlyBreakdown: yearlyBreakdown.slice(0, 10), // First 10 years for display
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
