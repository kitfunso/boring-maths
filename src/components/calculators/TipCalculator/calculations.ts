/**
 * Tip Calculator - Calculation Logic
 *
 * Pure functions for calculating tips and bill splits.
 */

import { TIP_OPTIONS, type TipCalculatorInputs, type TipCalculatorResult } from './types';
import type { Currency } from '../../../lib/regions';
import { formatCurrency as formatCurrencyByRegion } from '../../../lib/regions';

/**
 * Round to 2 decimal places
 */
function round(value: number): number {
  return Math.round(value * 100) / 100;
}

/** One person's share, rounded up to the cent so that all shares together cover the bill. */
function share(total: number, people: number): number {
  return Math.ceil(Math.round(total * 100) / people) / 100;
}

/**
 * Calculate tip and split amounts
 */
export function calculateTip(inputs: TipCalculatorInputs): TipCalculatorResult {
  const { currency, billAmount, tipPercentage, splitCount } = inputs;

  // Round the tip first, so that bill + tip is the total on screen
  const tipAmount = round(billAmount * tipPercentage);
  const totalAmount = billAmount + tipAmount;

  // Calculate per-person amounts
  const effectiveSplit = Math.max(1, splitCount);
  const perPersonTip = tipAmount / effectiveSplit;
  const perPersonBill = billAmount / effectiveSplit;

  // Generate suggestions for common tip percentages
  const suggestions = TIP_OPTIONS[currency].map((pct) => {
    const tip = round(billAmount * pct);
    const total = billAmount + tip;
    return {
      percentage: pct,
      tipAmount: round(tip),
      totalAmount: round(total),
      perPerson: share(total, effectiveSplit),
    };
  });

  return {
    currency,
    tipAmount: round(tipAmount),
    totalAmount: round(totalAmount),
    perPersonTotal: share(totalAmount, effectiveSplit),
    perPersonTip: round(perPersonTip),
    perPersonBill: round(perPersonBill),
    suggestions,
  };
}

/**
 * Format a number as currency
 */
export function formatCurrency(
  value: number,
  currency: Currency = 'USD',
  decimals: number = 2
): string {
  return formatCurrencyByRegion(value, currency, decimals);
}
