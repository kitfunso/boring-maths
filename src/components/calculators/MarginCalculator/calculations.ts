/**
 * Margin Calculator - Calculation Logic
 *
 * Pure functions for calculating profit margin, markup, and gross profit.
 *
 * Key definitions:
 * - Margin = Profit / Revenue (what percentage of selling price is profit)
 * - Markup = Profit / Cost (what percentage you add on top of cost)
 */

import type { MarginCalculatorInputs, MarginCalculatorResult, MarginMarkupRow } from './types';
import type { Currency } from '../../../lib/regions';
import { formatCurrency as formatCurrencyByRegion } from '../../../lib/regions';

/**
 * Round to 2 decimal places
 */
function round(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Calculate margin, markup, and profit based on input mode
 */
export function calculateMargin(inputs: MarginCalculatorInputs): MarginCalculatorResult {
  const { currency, mode, cost, revenue, marginPercent } = inputs;

  let calcCost = cost;
  let calcRevenue = revenue;
  let grossProfit: number;

  switch (mode) {
    case 'cost-revenue': {
      grossProfit = calcRevenue - calcCost;
      break;
    }
    case 'cost-margin': {
      // No price gives a margin of 100% on a real cost.
      calcRevenue = marginPercent < 100 ? calcCost / (1 - marginPercent / 100) : 0;
      grossProfit = marginPercent < 100 ? calcRevenue - calcCost : 0;
      break;
    }
    case 'revenue-margin': {
      grossProfit = calcRevenue * (marginPercent / 100);
      calcCost = calcRevenue - grossProfit;
      break;
    }
  }

  return {
    currency,
    // The cost is what the rounded profit leaves, so the two add up to the revenue.
    cost: mode === 'revenue-margin' ? round(calcRevenue - round(grossProfit)) : round(calcCost),
    revenue: round(calcRevenue),
    grossProfit: round(grossProfit),
    marginPercent: calcRevenue > 0 ? round((grossProfit / calcRevenue) * 100) : null,
    markupPercent: calcCost > 0 ? round((grossProfit / calcCost) * 100) : null,
  };
}

/**
 * Generate margin vs markup reference table
 */
export function getMarginMarkupTable(): MarginMarkupRow[] {
  const margins = [10, 15, 20, 25, 30, 100 / 3, 40, 50, 60, 75];
  return margins.map((m) => ({
    marginPercent: m,
    markupPercent: round((m / (100 - m)) * 100),
  }));
}

/** "40%", or "n/a" where the base is zero */
export function formatPercent(value: number | null): string {
  return value === null ? 'n/a' : `${value.toLocaleString('en-GB')}%`;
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
