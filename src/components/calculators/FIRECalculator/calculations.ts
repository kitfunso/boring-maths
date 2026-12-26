/**
 * FIRE Calculator - Calculation Logic
 *
 * Implements Financial Independence, Retire Early calculations including:
 * - Traditional FIRE (25x rule based on 4% safe withdrawal rate)
 * - Lean FIRE (minimal expenses)
 * - Fat FIRE (comfortable lifestyle)
 * - Coast FIRE (let compound interest do the work)
 *
 * Based on research from:
 * - Trinity Study (4% rule)
 * - Mr. Money Mustache
 * - JL Collins "Simple Path to Wealth"
 * - Early Retirement Now research
 */

import { type Currency, getCurrencySymbol } from '../../../lib/regions';
import {
  type FIRECalculatorInputs,
  type FIRECalculatorResult,
  type FIRENumbers,
  type FIREMilestone,
  type ProjectionDataPoint,
  type SavingsRateAnalysis,
  type FIREType,
} from './types';

/**
 * Calculate all FIRE metrics
 */
export function calculateFIRE(inputs: FIRECalculatorInputs): FIRECalculatorResult {
  const {
    currentAge,
    currentSavings,
    annualIncome,
    annualExpenses,
    monthlySavings,
    targetRetirementAge,
    desiredRetirementExpenses,
    expectedReturn,
    inflationRate,
    safeWithdrawalRate,
    currency,
  } = inputs;

  // Calculate real return (return minus inflation)
  const realReturn = (1 + expectedReturn) / (1 + inflationRate) - 1;
  const annualSavings = monthlySavings * 12;

  // Calculate FIRE numbers for each variant
  const fireNumbers = calculateFIRENumbers(
    annualExpenses,
    desiredRetirementExpenses,
    safeWithdrawalRate
  );

  // Primary FIRE target based on desired retirement expenses
  const totalNeeded = desiredRetirementExpenses / safeWithdrawalRate;

  // Calculate years to FIRE
  const yearsToFIRE = calculateYearsToFIRE(currentSavings, annualSavings, totalNeeded, realReturn);

  const ageAtFIRE = currentAge + yearsToFIRE;

  // Calculate current progress
  const currentProgress =
    totalNeeded > 0 ? Math.min((currentSavings / totalNeeded) * 100, 100) : 100;

  // Generate projections
  const maxYears = Number.isFinite(yearsToFIRE) ? Math.max(50, yearsToFIRE + 10) : 50;
  const projections = generateProjections(
    currentAge,
    currentSavings,
    annualSavings,
    realReturn,
    totalNeeded,
    maxYears
  );

  // Calculate milestones
  const milestones = calculateMilestones(
    currentAge,
    currentSavings,
    annualSavings,
    realReturn,
    fireNumbers
  );

  // Calculate Coast FIRE
  const { coastFIREAge, coastFIREAmount } = calculateCoastFIRE(
    currentAge,
    currentSavings,
    annualSavings,
    fireNumbers.regular,
    realReturn,
    65 // Traditional retirement age for coast calculation
  );

  // The target age stays behind when the user raises their own age
  const targetAge = Math.max(targetRetirementAge, currentAge + 1);

  // Savings rate analysis
  const savingsRate = analyzeSavingsRate(
    annualIncome,
    annualSavings,
    currentSavings,
    totalNeeded,
    realReturn,
    targetAge - currentAge
  );

  // Calculate totals at FIRE
  const { totalContributions, totalGrowth } = calculateTotalsAtFIRE(
    currentSavings,
    annualSavings,
    realReturn,
    yearsToFIRE
  );

  // Monthly figures
  const monthlyPassiveIncome = (totalNeeded * safeWithdrawalRate) / 12;
  const monthlyExpensesInRetirement = desiredRetirementExpenses / 12;

  return {
    fireNumbers,
    yearsToFIRE,
    ageAtFIRE,
    totalNeeded,
    currentProgress,
    targetAge,
    savingsRate,
    totalContributions,
    totalGrowth,
    milestones,
    coastFIREAge,
    coastFIREAmount,
    projections,
    monthlyPassiveIncome,
    monthlyExpensesInRetirement,
    currency,
    assumptions: {
      returnRate: expectedReturn,
      inflationRate,
      safeWithdrawalRate,
      realReturn,
    },
  };
}

/**
 * Calculate FIRE numbers for each variant
 */
function calculateFIRENumbers(
  currentExpenses: number,
  desiredExpenses: number,
  swr: number
): FIRENumbers {
  // Lean FIRE: 70% of current expenses (bare minimum)
  const leanExpenses = currentExpenses * 0.7;

  // Regular FIRE: Based on desired retirement expenses
  const regularExpenses = desiredExpenses;

  // Fat FIRE: 150% of current expenses (comfortable/luxurious)
  const fatExpenses = currentExpenses * 1.5;

  return {
    lean: leanExpenses / swr,
    regular: regularExpenses / swr,
    fat: fatExpenses / swr,
    coast: 0, // Calculated separately
  };
}

const MAX_SEARCH_YEARS = 100;

/**
 * Calculate years to reach FIRE target
 * Using the future value of annuity formula solved for time
 */
function calculateYearsToFIRE(
  currentSavings: number,
  annualSavings: number,
  target: number,
  returnRate: number
): number {
  if (currentSavings >= target) return 0;
  // Growth alone can reach the target, so ask the balance and not the savings. Also catches a NaN target.
  const lastBalance = calculateFutureValue(
    currentSavings,
    annualSavings,
    returnRate,
    MAX_SEARCH_YEARS
  );
  if (!(lastBalance >= target)) return Infinity;
  if (returnRate === 0) {
    return (target - currentSavings) / annualSavings;
  }

  // Binary search for years (more accurate than analytical solution for this case)
  let low = 0;
  let high = MAX_SEARCH_YEARS;

  while (high - low > 0.1) {
    const mid = (low + high) / 2;
    const futureValue = calculateFutureValue(currentSavings, annualSavings, returnRate, mid);

    if (futureValue < target) {
      low = mid;
    } else {
      high = mid;
    }
  }

  return Math.round(high * 10) / 10;
}

/**
 * Calculate future value with compound interest and regular contributions
 */
function calculateFutureValue(
  principal: number,
  annualContribution: number,
  rate: number,
  years: number
): number {
  if (rate === 0) {
    return principal + annualContribution * years;
  }

  // FV = P(1+r)^n + PMT * (((1+r)^n - 1) / r)
  const compoundFactor = Math.pow(1 + rate, years);
  const principalGrowth = principal * compoundFactor;
  const contributionGrowth = annualContribution * ((compoundFactor - 1) / rate);

  return principalGrowth + contributionGrowth;
}

/**
 * Generate year-by-year projections
 */
function generateProjections(
  startAge: number,
  currentSavings: number,
  annualSavings: number,
  returnRate: number,
  fireTarget: number,
  years: number
): ProjectionDataPoint[] {
  const projections: ProjectionDataPoint[] = [];
  let savings = currentSavings;
  const currentYear = new Date().getFullYear();

  for (let i = 0; i <= years; i++) {
    const growth = i === 0 ? 0 : savings * returnRate;
    const contributions = i === 0 ? 0 : annualSavings;

    if (i > 0) {
      savings = savings * (1 + returnRate) + annualSavings;
    }

    projections.push({
      age: startAge + i,
      year: currentYear + i,
      savings: Math.round(savings),
      contributions: Math.round(contributions),
      growth: Math.round(growth),
      fireNumber: fireTarget,
      percentToFIRE: Math.min((savings / fireTarget) * 100, 150),
    });
  }

  return projections;
}

/**
 * Calculate milestones for each FIRE variant
 */
function calculateMilestones(
  currentAge: number,
  currentSavings: number,
  annualSavings: number,
  returnRate: number,
  fireNumbers: FIRENumbers
): FIREMilestone[] {
  const variants: { type: FIREType; label: string; target: number }[] = [
    { type: 'lean', label: 'Lean FIRE', target: fireNumbers.lean },
    { type: 'regular', label: 'FIRE', target: fireNumbers.regular },
    { type: 'fat', label: 'Fat FIRE', target: fireNumbers.fat },
  ];

  return variants.map(({ type, label, target }) => {
    const years = calculateYearsToFIRE(currentSavings, annualSavings, target, returnRate);
    const achievable = Number.isFinite(years);

    return {
      type,
      label,
      targetAmount: target,
      yearsToReach: achievable ? Math.round(years * 10) / 10 : null,
      ageAtReach: achievable ? Math.round(currentAge + years) : null,
      achievable,
    };
  });
}

/**
 * Calculate Coast FIRE - the first age at which the balance, with no more
 * savings, still grows to the FIRE target by the traditional retirement age
 */
function calculateCoastFIRE(
  currentAge: number,
  currentSavings: number,
  annualSavings: number,
  fireTarget: number,
  returnRate: number,
  traditionalRetirementAge: number
): { coastFIREAge: number | null; coastFIREAmount: number } {
  const yearsToTraditional = traditionalRetirementAge - currentAge;

  // Each year of waiting leaves one year less to grow, so the amount needed rises with age.
  for (let tenths = 0; tenths < yearsToTraditional * 10; tenths++) {
    const years = tenths / 10;
    const balance = calculateFutureValue(currentSavings, annualSavings, returnRate, years);
    if (balance * Math.pow(1 + returnRate, yearsToTraditional - years) >= fireTarget) {
      return { coastFIREAge: Math.round(currentAge + years), coastFIREAmount: balance };
    }
  }

  return {
    coastFIREAge: null,
    coastFIREAmount: fireTarget / Math.pow(1 + returnRate, Math.max(0, yearsToTraditional)),
  };
}

/**
 * Analyze savings rate and provide recommendations
 */
function analyzeSavingsRate(
  annualIncome: number,
  annualSavings: number,
  currentSavings: number,
  target: number,
  returnRate: number,
  targetYears: number
): SavingsRateAnalysis {
  const currentRate = annualIncome > 0 ? (annualSavings / annualIncome) * 100 : 0;

  // Not capped at the income: the screen says so when the target is out of reach
  const gap = target - calculateFutureValue(currentSavings, 0, returnRate, targetYears);
  const requiredAnnualSavings = Math.max(
    0,
    gap / calculateFutureValue(0, 1, returnRate, targetYears)
  );

  const requiredRate = annualIncome > 0 ? (requiredAnnualSavings / annualIncome) * 100 : 0;

  // Optimal rate based on FIRE community recommendations (50%+ for aggressive FIRE)
  const optimalRate = 50;

  // Monthly shortfall
  const monthlyShortfall = Math.max(0, (requiredAnnualSavings - annualSavings) / 12);

  return {
    currentRate: Math.round(currentRate * 10) / 10,
    requiredRateForTarget: Math.round(requiredRate * 10) / 10,
    requiredMonthlySavings: Math.round(requiredAnnualSavings / 12),
    optimalRate,
    monthlyShortfall: Math.round(monthlyShortfall),
  };
}

/**
 * Calculate total contributions and growth at FIRE
 */
function calculateTotalsAtFIRE(
  currentSavings: number,
  annualSavings: number,
  returnRate: number,
  years: number
): { totalContributions: number; totalGrowth: number } {
  if (!Number.isFinite(years)) return { totalContributions: 0, totalGrowth: 0 };

  const totalContributions = currentSavings + annualSavings * years;
  const finalValue = calculateFutureValue(currentSavings, annualSavings, returnRate, years);
  const totalGrowth = finalValue - totalContributions;

  return {
    totalContributions: Math.round(totalContributions),
    totalGrowth: Math.round(totalGrowth),
  };
}

/**
 * Format currency for display
 */
export function formatCurrency(amount: number, currency: Currency): string {
  if (!Number.isFinite(amount)) return 'n/a';
  const symbol = getCurrencySymbol(currency);
  const formatted = Math.abs(amount).toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
  return Math.round(amount) < 0 ? `-${symbol}${formatted}` : `${symbol}${formatted}`;
}

/**
 * Format large numbers in compact form (e.g., $1.2M)
 */
export function formatCompact(amount: number, currency: Currency): string {
  if (!Number.isFinite(amount)) return 'n/a';
  const symbol = getCurrencySymbol(currency);

  if (amount >= 1000000) {
    return `${symbol}${(amount / 1000000).toFixed(1)}M`;
  }
  if (amount >= 1000) {
    return `${symbol}${(amount / 1000).toFixed(0)}K`;
  }
  return `${symbol}${amount.toFixed(0)}`;
}

/**
 * Format percentage for display
 */
export function formatPercent(value: number): string {
  return `${value.toFixed(1)}%`;
}

/**
 * Format years for display
 */
export function formatYears(years: number): string {
  if (years === Infinity) return 'Never';
  if (years <= 0) return 'Now!';
  if (years < 1) return `${Math.round(years * 12)} months`;
  return `${years.toFixed(1)} years`;
}

/**
 * Get savings rate color indicator
 */
export function getSavingsRateColor(rate: number): string {
  if (rate >= 50) return 'text-green-400';
  if (rate >= 30) return 'text-amber-400';
  if (rate >= 15) return 'text-orange-400';
  return 'text-red-400';
}

/**
 * Get progress color
 */
export function getProgressColor(percent: number): string {
  if (percent >= 100) return 'bg-green-500';
  if (percent >= 75) return 'bg-emerald-500';
  if (percent >= 50) return 'bg-amber-500';
  if (percent >= 25) return 'bg-orange-500';
  return 'bg-red-500';
}

/**
 * Risk profile return rates
 */
export const RISK_PROFILE_RETURNS: Record<string, { return: number; label: string }> = {
  conservative: { return: 0.05, label: '5% (Conservative - bonds heavy)' },
  moderate: { return: 0.07, label: '7% (Moderate - balanced portfolio)' },
  aggressive: { return: 0.09, label: '9% (Aggressive - stocks heavy)' },
};

/**
 * FIRE type descriptions
 */
export const FIRE_TYPE_INFO: Record<string, { label: string; description: string }> = {
  lean: {
    label: 'Lean FIRE',
    description: 'Minimal lifestyle, 70% of current expenses',
  },
  regular: {
    label: 'FIRE',
    description: 'Your desired retirement spending',
  },
  fat: {
    label: 'Fat FIRE',
    description: 'Comfortable lifestyle, 150% of current expenses',
  },
  coast: {
    label: 'Coast FIRE',
    description: 'Stop saving, let investments grow to retirement',
  },
};
