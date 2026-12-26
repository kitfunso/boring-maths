/**
 * Discount Calculator - Calculation Logic
 */

import type { DiscountInputs, DiscountResult } from './types';
import type { Currency } from '../../../lib/regions';
import { formatCurrency as formatCurrencyByRegion } from '../../../lib/regions';

const toCents = (value: number) => Math.round(value * 100) / 100;

/** Price paid and amount saved; the saving is what is left, so the two add up to the original. */
function applyPercentOff(originalPrice: number, percent: number) {
  const final = toCents(originalPrice - (originalPrice * percent) / 100);
  return { final, savings: toCents(originalPrice - final) };
}

/**
 * Calculate discount based on mode
 */
export function calculateDiscount(inputs: DiscountInputs): DiscountResult {
  const { mode, originalPrice, discountPercent, finalPrice, savedAmount } = inputs;

  let result: DiscountResult;

  switch (mode) {
    case 'percentOff': {
      // Given: original price and discount %
      // Find: final price and savings
      const { final, savings } = applyPercentOff(originalPrice, discountPercent);
      result = {
        originalPrice,
        discountPercent,
        discountAmount: savings,
        finalPrice: final,
      };
      break;
    }

    case 'finalPrice': {
      // Given: original price and final price
      // Find: discount % and savings
      const discount = originalPrice - finalPrice;
      const percent = originalPrice > 0 ? (discount / originalPrice) * 100 : 0;
      result = {
        originalPrice,
        discountPercent: Math.round(percent * 10) / 10,
        discountAmount: Math.round(discount * 100) / 100,
        finalPrice: Math.round(finalPrice * 100) / 100,
      };
      break;
    }

    case 'savedAmount': {
      // Given: original price and amount saved
      // Find: discount % and final price
      const percent = originalPrice > 0 ? (savedAmount / originalPrice) * 100 : 0;
      const final = originalPrice - savedAmount;
      result = {
        originalPrice,
        discountPercent: Math.round(percent * 10) / 10,
        discountAmount: Math.round(savedAmount * 100) / 100,
        finalPrice: Math.round(final * 100) / 100,
      };
      break;
    }

    default:
      result = {
        originalPrice: 0,
        discountPercent: 0,
        discountAmount: 0,
        finalPrice: 0,
      };
  }

  return result;
}

/** Message for an input that no sale can have, or null */
export function findImpossibleInput(inputs: DiscountInputs): string | null {
  const { mode, originalPrice, discountPercent, finalPrice, savedAmount } = inputs;
  if (mode === 'percentOff' && discountPercent > 100) return 'A discount cannot be above 100%.';
  if (mode === 'finalPrice' && finalPrice > originalPrice)
    return 'The sale price is above the original price, so there is no discount.';
  if (mode === 'savedAmount' && savedAmount > originalPrice)
    return 'The amount saved cannot be more than the original price.';
  return null;
}

/**
 * Calculate multiple discount scenarios for comparison
 */
export function calculateDiscountScenarios(
  originalPrice: number,
  discounts: number[]
): { percent: number; savings: number; final: number }[] {
  return discounts.map((percent) => ({
    percent,
    ...applyPercentOff(originalPrice, percent),
  }));
}

export function formatCurrency(value: number, currency: Currency = 'USD'): string {
  return formatCurrencyByRegion(value, currency, 2);
}

export function formatPercent(value: number): string {
  return `${value}%`;
}
