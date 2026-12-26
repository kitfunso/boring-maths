/**
 * Etsy/eBay Fee Calculator - Calculation Logic
 *
 * Pure functions for calculating marketplace fees.
 */

import type { EtsyFeeInputs, EtsyFeeResult, PlatformFeeBreakdown } from './types';
import { EBAY_CATEGORIES } from './types';
import { chargeFees } from '../MarketplaceFees/calculations';
import { PLATFORM_FEES, type PlatformFees } from '../MarketplaceFees/types';
import type { Currency } from '../../../lib/regions';
import { formatCurrency as formatCurrencyByRegion } from '../../../lib/regions';
import { safe } from '../../../lib/nonNegative';

const toCents = (value: number): number => Math.round(value * 100) / 100;

const NO_FEES: PlatformFees = {
  listingFee: 0,
  transactionFeeRate: 0,
  paymentProcessingRate: 0,
  paymentProcessingFixed: 0,
  perOrderFee: 0,
};

/** Fees and profit of one order on one platform; the fee table is shared with the marketplace calculator. */
function computePlatform(inputs: EtsyFeeInputs, platform: 'Etsy' | 'eBay'): PlatformFeeBreakdown {
  const quantity = Math.max(1, safe(inputs.quantity)); // an empty box counts as one item
  const totalRevenue = safe(inputs.salePrice) * quantity + safe(inputs.shippingCharged);
  const ownCosts = safe(inputs.itemCost) * quantity + safe(inputs.shippingCost);
  const isEtsy = platform === 'Etsy';

  const isFree = !isEtsy && inputs.ebayCategory === 'uk_private_seller';
  const charged = chargeFees(
    isFree ? NO_FEES : PLATFORM_FEES[inputs.currency][isEtsy ? 'etsy' : 'ebay'].fees,
    totalRevenue,
    {
      itemCount: quantity,
      listingCount: isEtsy ? quantity : 1, // Etsy charges per item sold, eBay per listing
      offsiteAds: isEtsy && inputs.etsyOffsiteAds,
      rate: isEtsy
        ? undefined
        : EBAY_CATEGORIES.find((c) => c.id === inputs.ebayCategory)?.feeRates[inputs.currency],
    }
  );

  // In cents, so that the fees, the profit and the saving on the page agree
  const totalFees = toCents(Object.values(charged).reduce((sum, fee) => sum + fee, 0));
  const totalCosts = totalFees + ownCosts;
  const netProfit = totalRevenue - totalCosts;

  return {
    platform,
    totalRevenue,
    listingFee: charged.listing,
    transactionFee: charged.transaction,
    paymentProcessingFee: charged.processing,
    offsiteAdsFee: charged.offsiteAds,
    perOrderFee: charged.perOrder,
    regulatoryFee: charged.regulatory,
    totalFees,
    effectiveFeeRate: totalRevenue > 0 ? (totalFees / totalRevenue) * 100 : 0,
    netRevenue: totalRevenue - totalFees,
    totalCosts,
    netProfit,
    profitMargin: totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0,
  };
}

/**
 * Calculate fees for both platforms and compare
 */
export function calculateMarketplaceFees(inputs: EtsyFeeInputs): EtsyFeeResult {
  const etsy = computePlatform(inputs, 'Etsy');
  const ebay = computePlatform(inputs, 'eBay');

  // Sales and own costs are the same on both, so the fee difference is the profit difference
  const feeSavings = toCents(Math.abs(etsy.totalFees - ebay.totalFees));
  const lowerFeePlatform =
    feeSavings === 0 ? 'Same' : etsy.totalFees < ebay.totalFees ? 'Etsy' : 'eBay';

  return {
    currency: inputs.currency,
    etsy,
    ebay,
    lowerFeePlatform,
    feeSavings,
    higherProfitPlatform: lowerFeePlatform,
    profitDifference: feeSavings,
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

/**
 * Format percentage
 */
export function formatPercentage(value: number, decimals: number = 1): string {
  return `${value.toFixed(decimals)}%`;
}
