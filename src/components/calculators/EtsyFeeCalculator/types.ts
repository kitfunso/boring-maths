/** Etsy/eBay Fee Calculator - type definitions. Calculates marketplace fees for Etsy and eBay sellers for a side-by-side profitability comparison. */

import type { Currency } from '../../../lib/regions';

export type Platform = 'etsy' | 'ebay' | 'both';

/** eBay category IDs; final value fee % varies by category. */
export type EbayCategory =
  | 'most_categories'
  | 'books_movies_music'
  | 'clothing'
  | 'electronics'
  | 'collectibles'
  | 'business_industrial'
  | 'uk_private_seller';

export interface EbayCategoryConfig {
  id: EbayCategory;
  label: string;
  feeRates: Partial<Record<Currency, number>>;
}

/** Read on 2026-12-24 at ebay.com and ebay.co.uk (business sellers). Euro rates differ by country. */
export const EBAY_CATEGORIES: EbayCategoryConfig[] = [
  {
    id: 'most_categories',
    label: 'Most Categories',
    feeRates: { USD: 0.136, GBP: 0.109, EUR: 0.11 },
  },
  {
    id: 'books_movies_music',
    label: 'Books, Movies & Music',
    feeRates: { USD: 0.153, GBP: 0.099, EUR: 0.11 },
  },
  {
    id: 'clothing',
    label: 'Clothing & Accessories',
    feeRates: { USD: 0.136, GBP: 0.119, EUR: 0.11 },
  },
  {
    id: 'electronics',
    label: 'Electronics',
    feeRates: { USD: 0.136, GBP: 0.099, EUR: 0.11 },
  },
  {
    id: 'collectibles',
    label: 'Collectibles & Art',
    feeRates: { USD: 0.136, GBP: 0.109, EUR: 0.11 },
  },
  {
    id: 'business_industrial',
    label: 'Business & Industrial',
    feeRates: { USD: 0.136, GBP: 0.125, EUR: 0.11 },
  },
  {
    id: 'uk_private_seller',
    label: 'Private seller, any category (no fees)',
    feeRates: { GBP: 0 },
  },
];

export interface EtsyFeeInputs {
  currency: Currency;

  /** Per item, before shipping */
  salePrice: number;

  shippingCharged: number;

  shippingCost: number;

  /** Cost of goods sold per item (materials, supplies, etc.) */
  itemCost: number;

  platform: Platform;

  ebayCategory: EbayCategory;

  etsyOffsiteAds: boolean;

  /** Number of items in the order */
  quantity: number;
}

/**
 * Fee breakdown for a single platform
 */
export interface PlatformFeeBreakdown {
  /** Platform name */
  platform: 'Etsy' | 'eBay';

  /** Total revenue (sale price + shipping) */
  totalRevenue: number;

  /** Listing fee */
  listingFee: number;

  /** Transaction/Final Value fee */
  transactionFee: number;

  /** Payment processing fee */
  paymentProcessingFee: number;

  /** Offsite ads fee (Etsy only) */
  offsiteAdsFee: number;

  /** Per-order fee (eBay) */
  perOrderFee: number;

  /** Regulatory operating fee, in the countries that have one */
  regulatoryFee: number;

  /** Total fees */
  totalFees: number;

  /** Effective fee percentage */
  effectiveFeeRate: number;

  /** Net revenue after fees */
  netRevenue: number;

  /** Total costs (fees + shipping + item cost) */
  totalCosts: number;

  /** Net profit after all costs */
  netProfit: number;

  /** Profit margin percentage */
  profitMargin: number;
}

export interface EtsyFeeResult {
  currency: Currency;

  etsy: PlatformFeeBreakdown;

  ebay: PlatformFeeBreakdown;

  lowerFeePlatform: 'Etsy' | 'eBay' | 'Same';

  feeSavings: number;

  higherProfitPlatform: 'Etsy' | 'eBay' | 'Same';

  profitDifference: number;
}

export function getDefaultInputs(currency: Currency = 'USD'): EtsyFeeInputs {
  const multiplier = currency === 'GBP' ? 0.8 : currency === 'EUR' ? 0.9 : 1;

  return {
    currency,
    salePrice: Math.round(35 * multiplier),
    shippingCharged: Math.round(5 * multiplier),
    shippingCost: Math.round(4 * multiplier),
    itemCost: Math.round(10 * multiplier),
    platform: 'both',
    ebayCategory: 'most_categories',
    etsyOffsiteAds: false,
    quantity: 1,
  };
}

export const DEFAULT_INPUTS: EtsyFeeInputs = getDefaultInputs('USD');
