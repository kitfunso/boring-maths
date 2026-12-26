/**
 * Car Buy vs Lease Calculator - Calculation Logic
 */

import { formatCurrency } from '../../../lib/regions';
import type { CarBuyLeaseInputs, CarBuyLeaseResult, YearComparison } from './types';
import { nonNegative } from '../../../lib/nonNegative';

export function calculateCarBuyLease(inputs: CarBuyLeaseInputs): CarBuyLeaseResult {
  const {
    currency,
    vehiclePrice: typedPrice,
    downPayment: typedDownPayment,
    loanInterestRate,
    loanTermMonths,
    annualDepreciation,
    leaseMonthlyPayment,
    leaseTermMonths,
    leaseDownPayment,
    mileageAllowance,
    excessMileageCost,
    expectedAnnualMiles,
    yearsToOwn,
  } = nonNegative(inputs);

  // Calculate loan payment
  const vehiclePrice = Math.max(0, typedPrice);
  const downPayment = Math.min(vehiclePrice, Math.max(0, typedDownPayment));
  const loanAmount = vehiclePrice - downPayment;
  const monthlyRate = loanInterestRate / 12;
  let buyMonthlyPayment = 0;

  if (monthlyRate > 0 && loanTermMonths > 0) {
    buyMonthlyPayment =
      (loanAmount * monthlyRate * Math.pow(1 + monthlyRate, loanTermMonths)) /
      (Math.pow(1 + monthlyRate, loanTermMonths) - 1);
  } else if (loanTermMonths > 0) {
    buyMonthlyPayment = loanAmount / loanTermMonths;
  }

  // Year-by-year comparison
  const yearByYear: YearComparison[] = [];

  let buyCumulative = downPayment;
  let leaseCumulative = leaseDownPayment;
  let currentCarValue = vehiclePrice;
  let loanBalance = loanAmount;
  const excessMilesPerMonth = Math.max(0, expectedAnnualMiles - mileageAllowance) / 12;

  for (let year = 1; year <= yearsToOwn; year++) {
    // Depreciate the car
    currentCarValue *= 1 - annualDepreciation;

    // Buy costs for the year
    let buyYearCost = 0;
    for (let month = 0; month < 12; month++) {
      const monthIndex = (year - 1) * 12 + month;
      if (monthIndex < loanTermMonths) {
        buyYearCost += buyMonthlyPayment;
        // Calculate principal paid
        const interestPayment = loanBalance * monthlyRate;
        const principalPayment = buyMonthlyPayment - interestPayment;
        loanBalance -= principalPayment;
      }
    }
    buyCumulative += buyYearCost;

    // Lease costs for the year
    let leaseYearCost = 0;
    for (let month = 0; month < 12; month++) {
      leaseYearCost += leaseMonthlyPayment;
      leaseYearCost += excessMilesPerMonth * excessMileageCost;

      // A new lease, and its deposit, only when there are months left to drive
      const monthsDone = (year - 1) * 12 + month + 1;
      if (monthsDone % leaseTermMonths === 0 && monthsDone < yearsToOwn * 12) {
        leaseYearCost += leaseDownPayment;
      }
    }
    leaseCumulative += leaseYearCost;

    // Calculate equity
    const buyEquity = Math.max(0, currentCarValue - Math.max(0, loanBalance));
    const leaseEquity = 0; // No equity in leased vehicle

    yearByYear.push({
      year,
      buyCost: Math.round(buyYearCost),
      buyCumulative: Math.round(buyCumulative),
      buyEquity: Math.round(buyEquity),
      leaseCost: Math.round(leaseYearCost),
      leaseCumulative: Math.round(leaseCumulative),
      leaseEquity,
      difference: Math.round(leaseCumulative - buyCumulative + buyEquity),
    });
  }

  // Final calculations
  const buyResidualValue = Math.round(currentCarValue);
  const buyTotalCost = Math.round(buyCumulative);
  const buyLoanBalance = Math.round(Math.max(0, loanBalance));
  const buyNetCost = buyTotalCost + buyLoanBalance - buyResidualValue;

  const leaseTotalCost = Math.round(leaseCumulative);
  const leaseExcessMileageFees = Math.round(
    excessMilesPerMonth * yearsToOwn * 12 * excessMileageCost
  );

  // Months that the last lease runs on after the years counted here
  const leaseMonthsLeft =
    leaseTermMonths > 0
      ? (leaseTermMonths - ((yearsToOwn * 12) % leaseTermMonths)) % leaseTermMonths
      : 0;

  const totalSavings = leaseTotalCost - buyNetCost;
  const winner: 'buy' | 'lease' | 'tie' =
    Math.abs(totalSavings) < 1000 ? 'tie' : totalSavings > 0 ? 'buy' : 'lease';

  // Find break-even year
  let breakEvenYear: number | null = null;
  for (const yc of yearByYear) {
    if (yc.difference >= 0 && breakEvenYear === null) {
      breakEvenYear = yc.year;
    }
  }

  // Cost per mile
  const totalMiles = expectedAnnualMiles * yearsToOwn;
  const costPerMileBuy = totalMiles > 0 ? buyNetCost / totalMiles : 0;
  const costPerMileLease = totalMiles > 0 ? leaseTotalCost / totalMiles : 0;

  // Generate factors
  const factors: string[] = [];

  if (winner === 'buy') {
    factors.push(`Buying saves ${formatCurrency(totalSavings, currency)} over ${yearsToOwn} years`);
  } else if (winner === 'lease') {
    factors.push(
      `Leasing saves ${formatCurrency(-totalSavings, currency)} over ${yearsToOwn} years`
    );
  } else {
    factors.push('Both options have similar total costs');
  }

  if (expectedAnnualMiles > mileageAllowance) {
    factors.push(`High mileage (${expectedAnnualMiles.toLocaleString()}/yr) adds lease penalties`);
  }

  if (yearsToOwn > 5) {
    factors.push('Longer ownership periods typically favor buying');
  } else if (yearsToOwn <= 3) {
    factors.push('Short ownership periods can favor leasing');
  }

  if (buyResidualValue > vehiclePrice * 0.4) {
    factors.push('Good resale value makes buying more attractive');
  }

  return {
    currency,
    buyMonthlyPayment: Math.round(buyMonthlyPayment),
    buyTotalCost,
    buyResidualValue,
    buyLoanBalance,
    buyNetCost: Math.round(buyNetCost),
    leaseMonthlyPayment: Math.round(leaseMonthlyPayment),
    leaseTotalCost,
    leaseExcessMileageFees,
    leaseMonthsLeft,
    yearByYear,
    breakEvenYear,
    totalSavings: Math.round(totalSavings),
    winner,
    costPerMileBuy: Math.round(costPerMileBuy * 100) / 100,
    costPerMileLease: Math.round(costPerMileLease * 100) / 100,
    factors,
  };
}
