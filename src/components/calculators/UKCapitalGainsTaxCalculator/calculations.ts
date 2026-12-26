/**
 * UK Capital Gains Tax Calculations
 */

import { ukTaxYear, type RateYear } from '../../../lib/rateYear';
import { basicRateBand, UK_TAX_RATES } from '../UKTaxCalculator/types';
import type { UKCGTInputs, UKCGTResult } from './types';

// 18%/24% for all chargeable assets since 30 October 2024 (shares/other rose from 10%/20%)
const Y2026 = {
  property: { basic: 0.18, higher: 0.24 },
  other: { basic: 0.18, higher: 0.24 },
  annualExemption: 3000,
};

export const CGT_RATES: Record<RateYear, typeof Y2026> = { 2026: Y2026, 2027: Y2026 };

export function calculateUKCGT(inputs: UKCGTInputs, year: RateYear = ukTaxYear()): UKCGTResult {
  const { salePrice, assetType, taxBand, annualIncome, useAnnualExemption } = inputs;
  const purchasePrice = Math.max(0, inputs.purchasePrice);
  const costs = Math.max(0, inputs.costs);

  const difference = salePrice - purchasePrice - costs;
  const gain = Math.max(0, difference);
  const annualExemption = useAnnualExemption ? Math.min(CGT_RATES[year].annualExemption, gain) : 0;
  const taxableGain = Math.max(0, gain - annualExemption);

  const rates = CGT_RATES[year][assetType];

  // Calculate how much of the basic rate band is remaining
  const taxableIncome = Math.max(0, annualIncome - UK_TAX_RATES[year].personalAllowance);
  const basicRateBandRemaining =
    taxBand === 'basic' ? Math.max(0, basicRateBand(year) - taxableIncome) : 0;

  const basicRateAmount = Math.min(taxableGain, basicRateBandRemaining);
  const higherRateAmount = Math.max(0, taxableGain - basicRateAmount);

  const basicRateTax = Math.round(basicRateAmount * rates.basic);
  const higherRateTax = Math.round(higherRateAmount * rates.higher);
  const totalTax = basicRateTax + higherRateTax;

  const basicAmountInFull = Math.min(gain, basicRateBandRemaining);
  const taxWithoutExemption =
    Math.round(basicAmountInFull * rates.basic) +
    Math.round((gain - basicAmountInFull) * rates.higher);

  return {
    gain,
    loss: Math.max(0, -difference),
    annualExemption,
    taxableGain,
    basicRateAmount,
    higherRateAmount,
    basicRateTax,
    higherRateTax,
    totalTax,
    exemptionSaving: taxWithoutExemption - totalTax,
    effectiveRate: gain > 0 ? (totalTax / gain) * 100 : 0,
    basicRate: rates.basic * 100,
    higherRate: rates.higher * 100,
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

export function formatPercent(value: number, decimals: number = 2): string {
  return `${value.toFixed(decimals)}%`;
}
