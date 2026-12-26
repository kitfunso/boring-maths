/**
 * Cost Per Wear Calculator - Calculation Logic
 */

import type { CostPerWearInputs, CostPerWearResult } from './types';
import type { Currency } from '../../../lib/regions';
import { formatCurrency as formatCurrencyByRegion } from '../../../lib/regions';
import { nonNegative } from '../../../lib/nonNegative';

/**
 * Calculate cost per wear and compare against an alternative item.
 */
export function calculateCostPerWear(inputs: CostPerWearInputs): CostPerWearResult {
  const {
    purchasePrice,
    wearsPerMonth,
    expectedLifespanMonths,
    careCostPerMonth,
    alternativePrice,
    alternativeWearsPerMonth,
    alternativeLifespanMonths,
  } = nonNegative(inputs);

  // Main item
  const totalWears = Number((wearsPerMonth * expectedLifespanMonths).toFixed(2));
  const totalCareCost = careCostPerMonth * expectedLifespanMonths;
  const totalLifetimeCost = purchasePrice + totalCareCost;
  const costPerWear = totalWears > 0 ? totalLifetimeCost / totalWears : 0;
  const annualCost =
    expectedLifespanMonths > 0 ? (totalLifetimeCost / expectedLifespanMonths) * 12 : 0;

  // Alternative item, no care cost: whole items bought to get the same number of wears.
  const altWearsPerItem = alternativeWearsPerMonth * alternativeLifespanMonths;
  const alternativeItems = altWearsPerItem > 0 ? Math.ceil(totalWears / altWearsPerItem - 1e-9) : 0;
  const alternativeTotalCost = alternativePrice * alternativeItems;
  const alternativeCostPerWear = totalWears > 0 ? alternativeTotalCost / totalWears : 0;

  const savingsVsAlternative = alternativeTotalCost - totalLifetimeCost;
  const isBetterValue = savingsVsAlternative >= 0;

  const verdict = buildVerdict(round2(costPerWear), isBetterValue, inputs.currency);

  return {
    costPerWear: round2(costPerWear),
    totalWears: round2(totalWears),
    annualCost: round2(annualCost),
    totalLifetimeCost: round2(totalLifetimeCost),
    alternativeItems,
    alternativeCostPerWear: round2(alternativeCostPerWear),
    alternativeTotalCost: round2(alternativeTotalCost),
    isBetterValue,
    savingsVsAlternative: round2(savingsVsAlternative),
    verdict,
  };
}

function buildVerdict(costPerWear: number, isBetterValue: boolean, currency: Currency): string {
  if (costPerWear < 1 && isBetterValue) {
    return `Great value! Under ${formatCurrencyByRegion(1, currency, 0)} per wear is the gold standard for wardrobe investments.`;
  }
  if (costPerWear <= 5) {
    if (isBetterValue) {
      return 'Solid investment. Lower cost per wear than the alternative, and well within reasonable range.';
    }
    return 'Reasonable cost per wear, but the cheaper alternative may serve you just as well.';
  }
  if (isBetterValue) {
    return 'Higher cost per wear, but still cheaper overall than repeatedly buying the alternative.';
  }
  return 'Consider whether this item earns its price. The alternative may be the smarter buy.';
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function formatCurrency(value: number, currency: Currency = 'USD'): string {
  return formatCurrencyByRegion(value, currency, 2);
}
