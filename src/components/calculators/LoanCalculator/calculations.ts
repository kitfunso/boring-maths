/**
 * Loan Payment Calculator - Calculation Logic
 */

import type { LoanInputs, LoanResult, AmortizationRow } from './types';
import type { Currency } from '../../../lib/regions';
import { formatCurrency as formatCurrencyByRegion } from '../../../lib/regions';

/**
 * A US rate is twelve times the monthly rate. A UK or EU APR is a compound yearly rate
 * (FCA CONC App 1.2.6R; the EU consumer credit directive has the same equation).
 */
function monthlyRateFrom(annualRate: number, currency: Currency): number {
  const yearly = annualRate / 100;
  return currency === 'USD' ? yearly / 12 : Math.pow(1 + yearly, 1 / 12) - 1;
}

/**
 * Calculate monthly payment using standard amortization formula
 * M = P * [r(1+r)^n] / [(1+r)^n - 1]
 */
function calculateMonthlyPayment(principal: number, monthlyRate: number, months: number): number {
  if (monthlyRate === 0) {
    return principal / months;
  }

  const factor = Math.pow(1 + monthlyRate, months);
  return (principal * monthlyRate * factor) / (factor - 1);
}

/**
 * Generate full amortization schedule
 */
function generateAmortization(
  principal: number,
  monthlyRate: number,
  months: number,
  monthlyPayment: number
): AmortizationRow[] {
  const schedule: AmortizationRow[] = [];
  let balance = principal;

  for (let month = 1; month <= months; month++) {
    const interest = balance * monthlyRate;
    const principalPaid = monthlyPayment - interest;
    balance = Math.max(0, balance - principalPaid);

    // Handle last payment rounding
    if (month === months && balance > 0) {
      balance = 0;
    }

    schedule.push({
      month,
      payment: Math.round(monthlyPayment * 100) / 100,
      principal: Math.round(principalPaid * 100) / 100,
      interest: Math.round(interest * 100) / 100,
      balance: Math.round(balance * 100) / 100,
    });
  }

  return schedule;
}

/**
 * Calculate payoff date
 */
function calculatePayoffDate(months: number): string {
  const now = new Date();
  // Day 1, because 31 January plus one month would roll into March
  const date = new Date(now.getFullYear(), now.getMonth() + months, 1);
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

/**
 * Main calculation function
 */
export function calculateLoan(inputs: LoanInputs): LoanResult {
  const { currency, loanAmount, interestRate, loanTerm } = inputs;

  if (loanAmount <= 0 || loanTerm <= 0) {
    return {
      monthlyPayment: 0,
      totalPayment: 0,
      totalInterest: 0,
      effectiveRate: 0,
      payoffDate: '',
      amortization: [],
    };
  }

  const monthlyRate = monthlyRateFrom(interestRate, currency);
  const monthlyPayment = calculateMonthlyPayment(loanAmount, monthlyRate, loanTerm);
  const totalPayment = monthlyPayment * loanTerm;
  const totalInterest = totalPayment - loanAmount;
  const effectiveRate = (totalInterest / loanAmount) * 100;
  const payoffDate = calculatePayoffDate(loanTerm);
  const amortization = generateAmortization(loanAmount, monthlyRate, loanTerm, monthlyPayment);

  return {
    monthlyPayment: Math.round(monthlyPayment * 100) / 100,
    totalPayment: Math.round(totalPayment * 100) / 100,
    totalInterest: Math.round(totalInterest * 100) / 100,
    effectiveRate: Math.round(effectiveRate * 10) / 10,
    payoffDate,
    amortization,
  };
}

export function formatCurrency(value: number, currency: Currency = 'USD'): string {
  return formatCurrencyByRegion(value, currency, 2);
}

export function formatTermDisplay(months: number): string {
  const years = Math.floor(months / 12);
  const remainingMonths = months % 12;

  if (years === 0) {
    return `${months} months`;
  }
  if (remainingMonths === 0) {
    return `${years} year${years !== 1 ? 's' : ''}`;
  }
  return `${years}y ${remainingMonths}m`;
}
