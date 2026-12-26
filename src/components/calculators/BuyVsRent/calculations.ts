/**
 * Buy vs Rent Calculator - Calculation Logic
 *
 * Pure functions for comparing buying vs renting.
 */

import type { BuyVsRentInputs, BuyVsRentResult, YearlyBreakdown } from './types';
import type { Currency } from '../../../lib/regions';
import { calculateSDLT } from '../SDLTCalculator/calculations';
import type { BuyerType } from '../SDLTCalculator/types';
import { formatCurrency as formatCurrencyByRegion } from '../../../lib/regions';

/** Stamp duty on a main home in England or Northern Ireland */
export function mainHomeDuty(propertyPrice: number, buyerType: BuyerType): number {
  return calculateSDLT({ propertyPrice, location: 'england', buyerType, isNonResident: false })
    .sdltAmount;
}

/**
 * Calculate monthly mortgage payment
 */
function calculateMonthlyMortgage(
  principal: number,
  annualRate: number,
  termYears: number
): number {
  const monthlyRate = annualRate / 12;
  const numPayments = termYears * 12;

  if (monthlyRate === 0) {
    return principal / numPayments;
  }

  return (
    (principal * (monthlyRate * Math.pow(1 + monthlyRate, numPayments))) /
    (Math.pow(1 + monthlyRate, numPayments) - 1)
  );
}

/**
 * Calculate mortgage amortization for a year
 */
function calculateYearAmortization(
  balance: number,
  annualRate: number,
  monthlyPayment: number
): { principalPaid: number; interestPaid: number; endBalance: number } {
  let principalPaid = 0;
  let interestPaid = 0;
  let currentBalance = balance;
  const monthlyRate = annualRate / 12;

  for (let month = 0; month < 12; month++) {
    if (currentBalance <= 0) break;

    const monthInterest = currentBalance * monthlyRate;
    const monthPrincipal = Math.min(monthlyPayment - monthInterest, currentBalance);

    interestPaid += monthInterest;
    principalPaid += monthPrincipal;
    currentBalance -= monthPrincipal;
  }

  return {
    principalPaid,
    interestPaid,
    endBalance: Math.max(0, currentBalance),
  };
}

/** Interest is deductible on the first $750,000 of the loan (IRS Publication 936, read 2026-12-24). */
const DEDUCTIBLE_LOAN_LIMIT = 750000;

/**
 * Calculate buy vs rent comparison
 */
export function calculateBuyVsRent(inputs: BuyVsRentInputs): BuyVsRentResult {
  const {
    currency,
    homePrice,
    downPaymentPercent,
    mortgageRate,
    mortgageTerm,
    propertyTaxRate,
    homeInsurance,
    hoaFees,
    maintenancePercent,
    closingCostsPercent,
    sellingCostsPercent,
    homeAppreciation,
    monthlyRent,
    rentIncrease,
    renterInsurance,
    stayDuration,
    investmentReturn,
    marginalTaxRate,
    includeTaxBenefits,
  } = inputs;

  // Initial calculations
  const downPayment = homePrice * downPaymentPercent;
  const loanAmount = homePrice - downPayment;
  const stampDuty = currency === 'GBP' ? mainHomeDuty(homePrice, 'home-mover') : 0;
  const closingCosts = homePrice * closingCostsPercent + stampDuty;
  // The term box is 0 while it is empty
  const monthlyMortgage = calculateMonthlyMortgage(
    loanAmount,
    mortgageRate,
    Math.max(1, mortgageTerm)
  );

  // Initial monthly costs
  const monthlyPropertyTax = (homePrice * propertyTaxRate) / 12;
  const monthlyInsurance = homeInsurance / 12;
  const monthlyHoa = hoaFees / 12;
  const monthlyMaintenance = (homePrice * maintenancePercent) / 12;
  const monthlyOwnershipCost =
    monthlyMortgage + monthlyPropertyTax + monthlyInsurance + monthlyHoa + monthlyMaintenance;

  const initialRent = monthlyRent;
  const monthlyRentCost = monthlyRent + renterInsurance / 12;

  // Year-by-year calculation
  const yearlyBreakdown: YearlyBreakdown[] = [];
  let mortgageBalance = loanAmount;
  let currentRent = monthlyRent;
  let currentHomeValue = homePrice;

  // Track cumulative costs
  let cumulativeBuyCost = downPayment + closingCosts;
  let cumulativeRentCost = 0;

  // Investment tracking for renter (invest the down payment + closing costs)
  let investmentValue = downPayment + closingCosts;
  let buyerInvestmentValue = 0;
  const monthlyGrowth = Math.pow(1 + investmentReturn, 1 / 12);

  // Track total costs for summary
  let totalMortgageInterest = 0;
  let totalLoanPrincipal = 0;
  let totalTaxSavings = 0;
  let totalPropertyTax = 0;
  let totalInsurance = 0;
  let totalHoa = 0;
  let totalMaintenance = 0;
  let totalRent = 0;
  let totalRenterInsurance = 0;

  let breakEvenYear: number | null = null;

  for (let year = 1; year <= stayDuration; year++) {
    const deductibleShare = Math.min(1, DEDUCTIBLE_LOAN_LIMIT / Math.max(1, mortgageBalance));

    // Mortgage amortization
    const amort = calculateYearAmortization(mortgageBalance, mortgageRate, monthlyMortgage);
    mortgageBalance = amort.endBalance;

    // Bills follow the value at the start of the year, as the first month's cost on the screen does
    const yearPropertyTax = currentHomeValue * propertyTaxRate;
    const yearInsurance = homeInsurance * Math.pow(1.02, year - 1); // 2% insurance increase
    const yearHoa = hoaFees * Math.pow(1.03, year - 1); // 3% HOA increase
    const yearMaintenance = currentHomeValue * maintenancePercent;
    const yearMortgagePayment = amort.principalPaid + amort.interestPaid; // stops when the loan is paid

    // Tax savings from mortgage interest deduction
    const taxSavings = includeTaxBenefits
      ? amort.interestPaid * deductibleShare * marginalTaxRate
      : 0;

    const totalBuyingCost =
      yearMortgagePayment +
      yearPropertyTax +
      yearInsurance +
      yearHoa +
      yearMaintenance -
      taxSavings;

    // Annual renting costs
    const yearRent = currentRent * 12;
    const yearRenterInsurance = renterInsurance * Math.pow(1.02, year - 1);
    const totalRentingCost = yearRent + yearRenterInsurance;

    // Update cumulative totals
    cumulativeBuyCost += totalBuyingCost;
    cumulativeRentCost += totalRentingCost;

    // Update investment (monthly contributions of the difference + growth)
    const monthlyBuyCost = totalBuyingCost / 12;
    const monthlyRentCostNow = totalRentingCost / 12;

    // Whoever pays less each month invests the difference
    const monthlySavings = monthlyBuyCost - monthlyRentCostNow;
    for (let m = 0; m < 12; m++) {
      investmentValue = investmentValue * monthlyGrowth + Math.max(0, monthlySavings);
      buyerInvestmentValue = buyerInvestmentValue * monthlyGrowth + Math.max(0, -monthlySavings);
    }

    // Home appreciation
    currentHomeValue *= 1 + homeAppreciation;

    // Calculate home equity
    const homeEquity = currentHomeValue - mortgageBalance;

    // Net worth comparison
    const buyingNetWorth =
      homeEquity - currentHomeValue * sellingCostsPercent + buyerInvestmentValue;
    const rentingNetWorth = investmentValue;
    const buyAdvantage = buyingNetWorth - rentingNetWorth;

    // Buying can lead for a while and fall behind again; only a lead that lasts counts
    if (buyAdvantage < 0) breakEvenYear = null;
    else breakEvenYear ??= year;

    // Track totals
    totalMortgageInterest += amort.interestPaid;
    totalLoanPrincipal += amort.principalPaid;
    totalTaxSavings += taxSavings;
    totalPropertyTax += yearPropertyTax;
    totalInsurance += yearInsurance;
    totalHoa += yearHoa;
    totalMaintenance += yearMaintenance;
    totalRent += yearRent;
    totalRenterInsurance += yearRenterInsurance;

    yearlyBreakdown.push({
      year,
      mortgagePayment: Math.round(yearMortgagePayment),
      principalPaid: Math.round(amort.principalPaid),
      interestPaid: Math.round(amort.interestPaid),
      propertyTax: Math.round(yearPropertyTax),
      insurance: Math.round(yearInsurance),
      hoa: Math.round(yearHoa),
      maintenance: Math.round(yearMaintenance),
      totalBuyingCost: Math.round(totalBuyingCost),
      homeValue: Math.round(currentHomeValue),
      remainingMortgage: Math.round(mortgageBalance),
      homeEquity: Math.round(homeEquity),
      taxSavings: Math.round(taxSavings),
      rentPayment: Math.round(yearRent),
      renterInsurance: Math.round(yearRenterInsurance),
      totalRentingCost: Math.round(totalRentingCost),
      investmentValue: Math.round(investmentValue),
      buyerInvestmentValue: Math.round(buyerInvestmentValue),
      cumulativeBuyCost: Math.round(cumulativeBuyCost),
      cumulativeRentCost: Math.round(cumulativeRentCost),
      buyingNetWorth: Math.round(buyingNetWorth),
      rentingNetWorth: Math.round(rentingNetWorth),
      buyAdvantage: Math.round(buyAdvantage),
    });

    // Increase rent for next year
    currentRent *= 1 + rentIncrease;
  }

  // Final comparison
  const finalYear = yearlyBreakdown[yearlyBreakdown.length - 1];
  const difference = finalYear.buyingNetWorth - finalYear.rentingNetWorth;
  const percentageDiff =
    finalYear.rentingNetWorth !== 0 ? (difference / Math.abs(finalYear.rentingNetWorth)) * 100 : 0;

  const finalComparison = {
    buyingNetWorth: finalYear.buyingNetWorth,
    rentingNetWorth: finalYear.rentingNetWorth,
    difference,
    winner:
      Math.abs(difference) < 5000
        ? ('tie' as const)
        : difference > 0
          ? ('buy' as const)
          : ('rent' as const),
    percentageDiff: Math.round(percentageDiff),
  };

  // Milestones
  const getMilestone = (year: number) => {
    const data = yearlyBreakdown[year - 1];
    if (!data) return null;
    return {
      buyAdvantage: data.buyAdvantage,
      buyNetWorth: data.buyingNetWorth,
      rentNetWorth: data.rentingNetWorth,
    };
  };

  const milestones = {
    year5: getMilestone(5),
    year10: getMilestone(10),
    year15: getMilestone(15),
  };

  // Total costs breakdown
  const totalCosts = {
    buying: {
      downPayment: Math.round(downPayment),
      closingCosts: Math.round(closingCosts),
      mortgageInterest: Math.round(totalMortgageInterest),
      loanPrincipal: Math.round(totalLoanPrincipal),
      taxSavings: Math.round(totalTaxSavings),
      propertyTax: Math.round(totalPropertyTax),
      insurance: Math.round(totalInsurance),
      hoa: Math.round(totalHoa),
      maintenance: Math.round(totalMaintenance),
      totalOutOfPocket: Math.round(cumulativeBuyCost),
    },
    renting: {
      totalRent: Math.round(totalRent),
      renterInsurance: Math.round(totalRenterInsurance),
      totalOutOfPocket: Math.round(cumulativeRentCost),
    },
  };

  // Generate recommendation
  const considerations: string[] = [];

  if (stayDuration < 5) {
    considerations.push('Short stay duration generally favors renting due to closing costs.');
  }
  if (homeAppreciation < 0.02) {
    considerations.push('Low home appreciation reduces the benefit of buying.');
  }
  if (monthlyOwnershipCost > monthlyRentCost * 1.5) {
    considerations.push('Monthly ownership costs are significantly higher than rent.');
  }
  if (finalComparison.winner !== 'buy' && investmentReturn > mortgageRate + 0.02) {
    considerations.push('Strong investment returns make renting and investing attractive.');
  }
  if (breakEvenYear && breakEvenYear > stayDuration) {
    considerations.push(`Break-even occurs after your planned ${stayDuration}-year stay.`);
  }

  const recommendation = {
    winner: finalComparison.winner === 'tie' ? ('rent' as const) : finalComparison.winner,
    reason:
      finalComparison.winner === 'buy'
        ? `Buying builds ${formatCurrencyByRegion(difference, currency)} more wealth over ${stayDuration} years.`
        : finalComparison.winner === 'rent'
          ? `Renting and investing builds ${formatCurrencyByRegion(Math.abs(difference), currency)} more wealth over ${stayDuration} years.`
          : 'Both options result in similar wealth outcomes.',
    considerations:
      considerations.length > 0
        ? considerations
        : ['Consider lifestyle factors, job stability, and personal preferences.'],
  };

  return {
    currency,
    downPayment: Math.round(downPayment),
    loanAmount: Math.round(loanAmount),
    monthlyMortgage: Math.round(monthlyMortgage),
    monthlyOwnershipCost: Math.round(monthlyOwnershipCost),
    closingCosts: Math.round(closingCosts),
    stampDuty,
    initialRent: Math.round(initialRent),
    monthlyRentCost: Math.round(monthlyRentCost),
    breakEvenYear,
    finalComparison,
    yearlyBreakdown,
    milestones,
    totalCosts,
    recommendation,
  };
}

/**
 * Format a number as currency
 */
export function formatCurrency(
  value: number,
  currency: Currency = 'USD',
  decimals: number = 0
): string {
  return formatCurrencyByRegion(value, currency, decimals);
}
