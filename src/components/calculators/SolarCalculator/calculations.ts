/**
 * Solar Panel Calculator - Calculation Logic
 */

import type { SolarCalculatorInputs, SolarCalculatorResult } from './types';
import { CO2_PER_KWH, PANEL_WEAR_PER_YEAR } from './types';
import { nonNegative } from '../../../lib/nonNegative';

export function calculateSolar(inputs: SolarCalculatorInputs): SolarCalculatorResult {
  const {
    currency,
    systemSizeKw,
    systemCost,
    monthlyElectricBill,
    electricityRate,
    exportRate,
    annualRateIncrease,
    peakSunHours,
    systemEfficiency,
    federalTaxCredit,
    stateTaxCredit,
    localRebate,
    srecValue,
    financed,
    loanInterestRate,
    loanTermYears,
  } = nonNegative(inputs);

  // Calculate annual production
  // kWh = kW * peak sun hours * 365 days * efficiency
  const annualProductionKwh = Math.round(
    Math.max(0, systemSizeKw) * peakSunHours * 365 * (systemEfficiency / 100)
  );
  const monthlyProductionKwh = Math.round(annualProductionKwh / 12);

  // Calculate monthly usage (from bill)
  const annualUsageKwh =
    electricityRate > 0 ? (Math.max(0, monthlyElectricBill) * 12) / electricityRate : 0;
  const coveragePercent =
    annualUsageKwh > 0
      ? Math.min(100, Math.round((monthlyProductionKwh / (annualUsageKwh / 12)) * 100))
      : 0;

  // Calculate incentives
  const grossCost = Math.max(0, systemCost);
  const federalCredit = Math.round(grossCost * (Math.min(100, federalTaxCredit) / 100));
  const stateCredit = Math.round(grossCost * (Math.min(100, stateTaxCredit) / 100));
  const totalIncentives = federalCredit + stateCredit + localRebate;
  const netCost = Math.max(0, grossCost - totalIncentives);

  // Calculate financing
  let monthlyPayment = 0;
  let loanInterest = 0;
  if (financed && loanTermYears > 0) {
    const monthlyRate = loanInterestRate / 100 / 12;
    const numPayments = loanTermYears * 12;
    if (monthlyRate > 0) {
      // A negative power goes to 0 for a long loan, where a positive one overflows
      monthlyPayment = (netCost * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -numPayments));
    } else {
      monthlyPayment = netCost / numPayments;
    }
    loanInterest = monthlyPayment * numPayments - netCost;
  }

  const totalPaid = netCost + loanInterest;

  // Calculate savings over time
  const rateIncreaseFactor = 1 + annualRateIncrease / 100;

  let cumulativeSavings = 0;
  let paybackYears: number | null = totalPaid > 0 ? null : 0;

  const yearSavings: number[] = [];

  for (let year = 1; year <= 25; year++) {
    // Rate increases each year
    const currentRate = electricityRate * Math.pow(rateIncreaseFactor, year - 1);

    // Only the kWh you would have bought save the full rate; the surplus earns the export rate
    const producedKwh = annualProductionKwh * Math.pow(1 - PANEL_WEAR_PER_YEAR, year - 1);
    const usedKwh = Math.min(producedKwh, annualUsageKwh);
    const annualSaving =
      usedKwh * currentRate +
      (producedKwh - usedKwh) * exportRate +
      (srecValue * producedKwh) / 1000;

    cumulativeSavings += annualSaving;
    yearSavings.push(cumulativeSavings);

    // Check payback
    if (paybackYears === null && cumulativeSavings >= totalPaid) {
      // Linear interpolation for more accurate payback
      const prevSavings = yearSavings[year - 2] || 0;
      paybackYears = year - 1 + (totalPaid - prevSavings) / (cumulativeSavings - prevSavings);
    }
  }

  const firstYearSavings = Math.round(yearSavings[0]);
  const year5Savings = Math.round(yearSavings[4] || 0);
  const year10Savings = Math.round(yearSavings[9] || 0);
  const year25Savings = Math.round(yearSavings[24] || 0);
  const lifetimeSavings = year25Savings;

  // ROI calculation
  const roi25Year =
    totalPaid > 0 ? Math.round(((lifetimeSavings - totalPaid) / totalPaid) * 100) : null;

  // Environmental impact
  const co2OffsetLbs = annualProductionKwh * CO2_PER_KWH;
  const co2OffsetTons = Math.round((co2OffsetLbs / 2000) * 10) / 10;
  // Average tree absorbs 48 lbs CO2 per year
  const treesEquivalent = Math.round(co2OffsetLbs / 48);

  // Tips
  const tips: string[] = [];

  // The screen shows only the first three tips, so the two about money come first
  if (federalTaxCredit > 0) {
    tips.push(
      'The US federal home solar credit ended for systems placed in service after December 31, 2025, so enter one only for an earlier system'
    );
  }

  // BRE S10TP-07: a UK home with no battery uses about 40% of its solar power itself
  if (exportRate < electricityRate) {
    tips.push(
      'These savings count all power up to your yearly use as used at home. With no battery or net metering a home often uses less than half of it, so your real savings are lower'
    );
  }

  if (coveragePercent < 80) {
    tips.push('Consider a larger system to offset more of your electricity usage');
  }

  if (paybackYears === null || paybackYears > 10) {
    tips.push('Look for additional local incentives or rebates to reduce payback time');
  }

  if (peakSunHours < 4) {
    tips.push('Your area has lower sun hours - ensure panels are optimally angled');
  }

  tips.push('Get multiple quotes from installers - prices can vary significantly');
  tips.push('Consider adding battery storage for energy independence and backup power');

  return {
    currency,
    annualProductionKwh,
    monthlyProductionKwh,
    coveragePercent,
    grossCost: Math.round(grossCost),
    federalCredit,
    stateCredit,
    totalIncentives,
    netCost: Math.round(netCost),
    monthlyPayment: Math.round(monthlyPayment),
    loanInterest: Math.round(loanInterest),
    firstYearSavings,
    year5Savings,
    year10Savings,
    year25Savings,
    lifetimeSavings,
    paybackYears: paybackYears === null ? null : Math.round(paybackYears * 10) / 10,
    roi25Year,
    co2OffsetTons,
    treesEquivalent,
    tips,
  };
}
