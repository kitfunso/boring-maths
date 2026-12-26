/**
 * Tipping Guide Calculator - Calculation Logic
 *
 * Pure functions for looking up country/service tipping norms
 * and computing tip amounts.
 */

import type { BillCurrency, TippingGuideInputs, TippingGuideResult } from './types';
import { TIPPING_DATA } from './types';

/**
 * Round to 2 decimal places.
 */
function round(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Round a total up to the nearest "nice" number for easy payment.
 * Rounds up to the nearest whole unit of currency.
 */
function roundUpNicely(value: number): number {
  return Math.ceil(value);
}

/**
 * Look up tipping data for a country + service and compute amounts.
 */
export function calculateTippingGuide(inputs: TippingGuideInputs): TippingGuideResult {
  const { country, serviceType, billAmount } = inputs;

  const profile = TIPPING_DATA[country];
  const norm = profile.services[serviceType];

  const percentTip = round(billAmount * norm.suggestedPercent);
  const minimumTip = norm.roundUp
    ? roundUpNicely(round(billAmount)) - billAmount
    : (norm.minimumTip ?? 0);
  const tipAmount = billAmount > 0 ? Math.max(percentTip, minimumTip) : 0;
  const totalWithTip = billAmount + tipAmount;
  // Where no tip is expected, rounding up would be one.
  const roundedTotal = tipAmount > 0 ? roundUpNicely(round(totalWithTip)) : round(totalWithTip);

  return {
    suggestedTipPercent: norm.suggestedPercent,
    tipAmount: round(tipAmount),
    isFixedTip: norm.fixedTip ?? false,
    isRoundUp: norm.roundUp ?? false,
    isMinimumTip: !norm.roundUp && tipAmount > percentTip,
    totalWithTip: round(totalWithTip),
    culturalNote: norm.culturalNote,
    isServiceIncluded: norm.serviceIncluded,
    roundedTotal,
    currency: profile.currency,
  };
}

/**
 * Format a number as currency.
 */
export function formatCurrency(value: number, currency: BillCurrency = 'USD'): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(value);
}

/** Money sign for the bill box, such as ¥, A$ or R$. */
export function currencySymbol(currency: BillCurrency): string {
  return formatCurrency(0, currency).replace(/[\d.,\s]/g, '');
}
