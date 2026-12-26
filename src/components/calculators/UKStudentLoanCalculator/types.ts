/**
 * UK Student Loan Calculator Types
 * Plan 1, 2, 4, 5 and Postgraduate Loans
 */

import type { RateYear } from '../../../lib/rateYear';
import { UK_TAX_RATES, type LoanTerms } from '../UKTaxCalculator/types';

export type LoanPlan = 'plan1' | 'plan2' | 'plan4' | 'plan5' | 'postgrad';

export interface UKStudentLoanInputs {
  loanBalance: number;
  annualSalary: number;
  salaryGrowth: number;
  loanPlan: LoanPlan;
  /** Calendar year of the April the user was first due to repay */
  firstDueYear: number;
}

export interface YearlyBreakdown {
  year: number;
  salary: number;
  repayment: number;
  interestCharged: number;
  balanceEnd: number;
}

export interface UKStudentLoanResult {
  monthlyRepayment: number;
  annualRepayment: number;
  /** Years of repayments, counted from the first due year */
  yearsToRepay: number;
  /** Years from now to the write-off */
  yearsLeft: number;
  totalRepaid: number;
  totalInterest: number;
  writeOffDate: number;
  amountWrittenOff: number;
  willRepayInFull: boolean;
  interestRate: number;
  yearlyBreakdown: YearlyBreakdown[];
}

export function getDefaultInputs(): UKStudentLoanInputs {
  return {
    loanBalance: 50000,
    annualSalary: 35000,
    salaryGrowth: 3,
    loanPlan: 'plan2',
    firstDueYear: new Date().getFullYear(),
  };
}

/** UK student loans began in 1990 */
export const FIRST_LOAN_YEAR = 1990;
/** The latest first due year, counted from now */
export const MAX_YEARS_AHEAD = 10;

// Interest is set for 1 September 2026 to 31 August 2027, whatever the tax year
export const LOAN_PLANS = {
  plan1: {
    name: 'Plan 1',
    description: 'Started before Sept 2012 (England/Wales) or any time (Northern Ireland)',
    rate: 0.09,
    writeOffYears: 25,
    interestRate: 0.041,
  },
  plan2: {
    name: 'Plan 2',
    description: 'Started Sept 2012 to July 2023 (England) or Sept 2012 onwards (Wales)',

    // DfE student loan forecasts: "frozen at 2026-27 levels until April 2030"
    thresholdRisesFrom: 2030,
    rate: 0.09,
    writeOffYears: 30,
    interestRate: 0.06,
  },
  plan4: {
    name: 'Plan 4',
    description: 'Scotland (started Sept 1998 onwards)',
    rate: 0.09,
    writeOffYears: 30,
    interestRate: 0.041,
  },
  plan5: {
    name: 'Plan 5',
    description: 'Started August 2023 onwards (England)',
    rate: 0.09,
    writeOffYears: 40,
    interestRate: 0.041,
  },
  postgrad: {
    name: 'Postgraduate Loan',
    description: 'Masters or Doctoral loans (England/Wales)',

    // GOV.UK: "remains at £21,000 from 6 April 2027 to 5 April 2028"
    thresholdRisesFrom: 2028,
    rate: 0.06,
    writeOffYears: 30,
    interestRate: 0.06,
  },
};

/** The threshold comes from the same table as the UK Tax Calculator */
export function getLoanThreshold(plan: LoanPlan, year: RateYear): Omit<LoanTerms, 'rate'> {
  return UK_TAX_RATES[year].studentLoans[plan === 'postgrad' ? 'postgraduate' : plan];
}
