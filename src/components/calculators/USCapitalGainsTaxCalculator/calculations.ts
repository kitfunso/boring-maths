/**
 * US Capital Gains Tax Calculator Calculations
 *
 * Calculates short-term and long-term capital gains tax with NIIT.
 */

import type { USCapitalGainsInputs, USCapitalGainsResult, FilingStatus } from './types';
import {
  HOME_EXCLUSION,
  HOME_EXCLUSION_JOINT,
  HOME_EXCLUSION_MIN_MONTHS,
  LTCG_BRACKETS,
  NIIT_THRESHOLDS,
  NIIT_RATE,
} from './types';
import { FEDERAL_BRACKETS, STANDARD_DEDUCTION } from '../../../lib/us-tax';
import { rateYear, type RateYear } from '../../../lib/rateYear';

export function calculateCapitalGainsTax(
  inputs: USCapitalGainsInputs,
  year: RateYear = rateYear()
): USCapitalGainsResult {
  const { filingStatus, holdingPeriodMonths } = inputs;
  const purchasePrice = Math.max(0, inputs.purchasePrice);
  const salePrice = Math.max(0, inputs.salePrice);
  const otherIncome = Math.max(0, inputs.otherIncome);

  const fullGain = Math.max(0, salePrice - purchasePrice);
  const qualifiesForExclusion =
    inputs.assetType === 'real_estate' &&
    inputs.isMainHome === true &&
    holdingPeriodMonths >= HOME_EXCLUSION_MIN_MONTHS;
  const homeExclusion = qualifiesForExclusion
    ? Math.min(fullGain, filingStatus === 'married_jointly' ? HOME_EXCLUSION_JOINT : HOME_EXCLUSION)
    : 0;
  // The gain that counts for tax
  const capitalGain = fullGain - homeExclusion;

  // Determine if long-term (held > 12 months)
  const isLongTerm = holdingPeriodMonths > 12;

  // Holding period label
  let holdingPeriodLabel: string;
  if (holdingPeriodMonths < 12) {
    holdingPeriodLabel = `${holdingPeriodMonths} month${holdingPeriodMonths !== 1 ? 's' : ''} (Short-term)`;
  } else if (holdingPeriodMonths === 12) {
    holdingPeriodLabel = '12 months (Short-term - need > 12 months)';
  } else {
    const years = Math.floor(holdingPeriodMonths / 12);
    const months = holdingPeriodMonths % 12;
    holdingPeriodLabel =
      months > 0
        ? `${years} year${years !== 1 ? 's' : ''}, ${months} month${months !== 1 ? 's' : ''} (Long-term)`
        : `${years} year${years !== 1 ? 's' : ''} (Long-term)`;
  }

  // Standard deduction
  const standardDeduction = STANDARD_DEDUCTION[year][filingStatus];

  // Calculate taxable income (simplified); deduction left over after other income shelters the gain
  const taxableOtherIncome = Math.max(0, otherIncome - standardDeduction);
  const taxableGain = Math.max(0, capitalGain - Math.max(0, standardDeduction - otherIncome));

  // Calculate capital gains tax
  let capitalGainsTax: number;
  let taxRate: number;

  if (isLongTerm) {
    // Long-term capital gains rates
    const ltcgResult = calculateLongTermTax(taxableGain, taxableOtherIncome, filingStatus, year);
    capitalGainsTax = ltcgResult.tax;
    taxRate = capitalGain > 0 ? (ltcgResult.tax / capitalGain) * 100 : 0;
  } else {
    // Short-term = ordinary income rates
    const stcgResult = calculateShortTermTax(taxableGain, taxableOtherIncome, filingStatus, year);
    capitalGainsTax = stcgResult.tax;
    taxRate = taxableGain > 0 ? stcgResult.marginalRate : 0;
  }

  // Calculate NIIT (Net Investment Income Tax)
  const niitThreshold = NIIT_THRESHOLDS[filingStatus];
  const totalIncomeForNIIT = otherIncome + capitalGain;
  const niitApplies = capitalGain > 0 && totalIncomeForNIIT > niitThreshold;
  let niitAmount = 0;

  if (niitApplies) {
    // NIIT is 3.8% on the lesser of: net investment income or amount over threshold
    const amountOverThreshold = totalIncomeForNIIT - niitThreshold;
    niitAmount = Math.min(capitalGain, amountOverThreshold) * NIIT_RATE;
  }

  const totalTax = capitalGainsTax + niitAmount;
  const effectiveRate = fullGain > 0 ? (totalTax / fullGain) * 100 : 0;
  const netProceeds = salePrice - totalTax;

  // Calculate what taxes would be if held long-term (for comparison)
  let longTermComparison = null;
  if (!isLongTerm && capitalGain > 0) {
    const ltcgResult = calculateLongTermTax(taxableGain, taxableOtherIncome, filingStatus, year);
    let wouldBeNIIT = 0;
    if (niitApplies) {
      const amountOverThreshold = totalIncomeForNIIT - niitThreshold;
      wouldBeNIIT = Math.min(capitalGain, amountOverThreshold) * NIIT_RATE;
    }
    const wouldBeLongTermTax = ltcgResult.tax + wouldBeNIIT;
    const savings = totalTax - wouldBeLongTermTax;

    if (savings > 0) {
      longTermComparison = {
        wouldBeLongTermTax,
        savings,
        monthsUntilLongTerm: 12 - holdingPeriodMonths,
      };
    }
  }

  return {
    capitalGain: fullGain,
    homeExclusion,
    isLongTerm,
    holdingPeriodLabel,
    taxRate: Math.round(taxRate * 10) / 10,
    capitalGainsTax: Math.round(capitalGainsTax),
    niitApplies,
    niitAmount: Math.round(niitAmount),
    totalTax: Math.round(totalTax),
    effectiveRate: Math.round(effectiveRate * 10) / 10,
    netProceeds: Math.round(netProceeds),
    longTermComparison,
  };
}

function calculateLongTermTax(
  gain: number,
  taxableOtherIncome: number,
  filingStatus: FilingStatus,
  year: RateYear
): { tax: number; effectiveRate: number } {
  const brackets = LTCG_BRACKETS[year][filingStatus];
  let tax = 0;
  let remainingGain = gain;
  let incomeUsed = taxableOtherIncome;

  for (const bracket of brackets) {
    if (remainingGain <= 0) break;

    // Other income already above this band: keep incomeUsed so the gain stacks on top of it
    const bracketRoom = bracket.max - incomeUsed;
    if (bracketRoom <= 0) continue;

    const gainInBracket = Math.min(remainingGain, bracketRoom);
    tax += gainInBracket * (bracket.rate / 100);
    remainingGain -= gainInBracket;
    incomeUsed += gainInBracket;
  }

  const effectiveRate = gain > 0 ? (tax / gain) * 100 : 0;
  return { tax, effectiveRate };
}

function calculateShortTermTax(
  gain: number,
  taxableOtherIncome: number,
  filingStatus: FilingStatus,
  year: RateYear
): { tax: number; marginalRate: number } {
  const brackets = FEDERAL_BRACKETS[year][filingStatus];
  let tax = 0;
  let remainingGain = gain;
  let marginalRate = 10;

  // Find starting bracket based on other income
  let bracketIndex = 0;
  let incomeUsed = 0;

  for (let i = 0; i < brackets.length; i++) {
    if (taxableOtherIncome <= brackets[i].max) {
      bracketIndex = i;
      incomeUsed = taxableOtherIncome;
      break;
    }
    incomeUsed = brackets[i].max;
    bracketIndex = i + 1;
  }

  // Calculate tax on capital gains
  for (let i = bracketIndex; i < brackets.length && remainingGain > 0; i++) {
    const bracket = brackets[i];
    const bracketRoom = bracket.max - incomeUsed;

    if (bracketRoom <= 0) {
      incomeUsed = bracket.max;
      continue;
    }

    const gainInBracket = Math.min(remainingGain, bracketRoom);
    tax += gainInBracket * (bracket.rate / 100);
    marginalRate = bracket.rate;
    remainingGain -= gainInBracket;
    incomeUsed += gainInBracket;
  }

  return { tax, marginalRate };
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatPercent(value: number): string {
  return `${value.toFixed(1)}%`;
}
