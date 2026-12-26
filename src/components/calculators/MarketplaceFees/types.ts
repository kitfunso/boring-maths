/**
 * Marketplace Fees Calculator - Type Definitions
 *
 * Compare fees across Etsy, eBay, and Amazon marketplaces
 * to help sellers understand their true costs.
 */

import type { Currency } from '../../../lib/regions';

export type Platform = 'etsy' | 'ebay' | 'amazon';

export interface PlatformFees {
  listingFee: number;
  transactionFeeRate: number;
  paymentProcessingRate: number;
  paymentProcessingFixed: number;
  perOrderFee: number;
  /** Per-order fee for an order of 10 or less, where it is lower */
  smallOrderFee?: number;
  /** Regulatory operating fee on item + shipping, in the countries that have one */
  regulatoryRate?: number;
  /** The part of an item above this amount is charged at a lower rate */
  upperTier?: { above: number; rate: number };
  /** The most one order can pay for Etsy Offsite Ads */
  offsiteAdsCap?: number;
  /** Per item sold on the Amazon Individual plan */
  individualItemFee?: number;
}

export interface PlatformConfig {
  id: Platform;
  label: string;
  color: string;
  fees: PlatformFees;
}

/**
 * Rates read on 2026-12-24 at help.etsy.com, ebay.com, ebay.co.uk and sell.amazon.* (business sellers, before VAT).
 * Etsy sets the listing fee and the ads cap in dollars; pounds and euros use the ECB rate of 2026-12-23.
 */
export const PLATFORM_FEES: Record<Currency, Record<Platform, PlatformConfig>> = {
  USD: {
    etsy: {
      id: 'etsy',
      label: 'Etsy',
      color: 'orange',
      fees: {
        listingFee: 0.2,
        transactionFeeRate: 0.065,
        paymentProcessingRate: 0.03,
        paymentProcessingFixed: 0.25,
        perOrderFee: 0,
        offsiteAdsCap: 100,
      },
    },
    ebay: {
      id: 'ebay',
      label: 'eBay',
      color: 'blue',
      fees: {
        listingFee: 0,
        transactionFeeRate: 0.136,
        paymentProcessingRate: 0, // Included in final value fee
        paymentProcessingFixed: 0,
        perOrderFee: 0.4,
        smallOrderFee: 0.3,
        upperTier: { above: 7500, rate: 0.0235 },
      },
    },
    amazon: {
      id: 'amazon',
      label: 'Amazon',
      color: 'yellow',
      fees: {
        listingFee: 0,
        transactionFeeRate: 0.15, // Referral fee (varies 8-15%)
        paymentProcessingRate: 0,
        paymentProcessingFixed: 0,
        perOrderFee: 0,
        individualItemFee: 0.99,
      },
    },
  },
  GBP: {
    etsy: {
      id: 'etsy',
      label: 'Etsy',
      color: 'orange',
      fees: {
        listingFee: 0.16,
        transactionFeeRate: 0.065,
        paymentProcessingRate: 0.04,
        paymentProcessingFixed: 0.2,
        perOrderFee: 0,
        regulatoryRate: 0.0048,
        offsiteAdsCap: 78,
      },
    },
    ebay: {
      id: 'ebay',
      label: 'eBay',
      color: 'blue',
      fees: {
        listingFee: 0.3, // per listing without an eBay Shop
        transactionFeeRate: 0.109,
        paymentProcessingRate: 0,
        paymentProcessingFixed: 0,
        perOrderFee: 0.4,
        smallOrderFee: 0.3,
        regulatoryRate: 0.0035,
      },
    },
    amazon: {
      id: 'amazon',
      label: 'Amazon',
      color: 'yellow',
      fees: {
        listingFee: 0,
        transactionFeeRate: 0.15,
        paymentProcessingRate: 0,
        paymentProcessingFixed: 0,
        perOrderFee: 0,
        individualItemFee: 0.75,
      },
    },
  },
  EUR: {
    etsy: {
      id: 'etsy',
      label: 'Etsy',
      color: 'orange',
      fees: {
        listingFee: 0.19,
        transactionFeeRate: 0.065,
        paymentProcessingRate: 0.04,
        paymentProcessingFixed: 0.3,
        perOrderFee: 0,
        offsiteAdsCap: 94,
      },
    },
    ebay: {
      id: 'ebay',
      label: 'eBay',
      color: 'blue',
      fees: {
        listingFee: 0.35, // per listing without an eBay Shop
        transactionFeeRate: 0.11,
        paymentProcessingRate: 0,
        paymentProcessingFixed: 0,
        perOrderFee: 0.35,
      },
    },
    amazon: {
      id: 'amazon',
      label: 'Amazon',
      color: 'yellow',
      fees: {
        listingFee: 0,
        transactionFeeRate: 0.15,
        paymentProcessingRate: 0,
        paymentProcessingFixed: 0,
        perOrderFee: 0,
        individualItemFee: 0.99,
      },
    },
  },
};

export interface MarketplaceFeesInputs {
  currency: Currency;

  /** Item sale price */
  itemPrice: number;

  /** Shipping charged to customer */
  shippingCharged: number;

  /** Actual shipping cost */
  shippingCost: number;

  /** Cost of goods (materials, supplies) */
  productCost: number;

  /** Whether sale came from Etsy offsite ads */
  etsyOffsiteAds: boolean;

  /** UK private sellers pay eBay no selling fees (pounds only) */
  ebayPrivateSeller: boolean;

  /** Sells on the Amazon Individual plan, which charges per item sold */
  amazonIndividual: boolean;

  /** Use Amazon FBA */
  amazonFBA: boolean;

  /** FBA fee (estimated) */
  fbaFee: number;

  /** Target profit margin (to calculate required price) */
  targetMargin: number;
}

export interface PlatformFeeBreakdown {
  platform: Platform;
  platformLabel: string;

  /** Total revenue from sale */
  grossRevenue: number;

  /** Individual fee items */
  feeItems: {
    name: string;
    amount: number;
  }[];

  /** Total fees */
  totalFees: number;

  /** Effective fee rate */
  effectiveFeeRate: number;

  /** Net after fees */
  netAfterFees: number;

  /** Product cost, plus shipping where the seller ships */
  costs: number;

  /** Net profit (after all costs) */
  netProfit: number;

  /** Profit margin */
  profitMargin: number;

  /** Item price needed to achieve target margin, with the same shipping charge on top */
  priceForTargetMargin: number;
}

export interface MarketplaceFeesResult {
  currency: Currency;

  /** Breakdown for each platform */
  platforms: PlatformFeeBreakdown[];

  /** Which platform has lowest fees */
  lowestFeePlatform: Platform;

  /** Which platform has highest profit */
  highestProfitPlatform: Platform;

  /** Fee difference between best and worst */
  feeDifferenceRange: number;

  /** Profit difference range */
  profitDifferenceRange: number;

  /** Comparison insights */
  insights: string[];
}

export function getDefaultInputs(currency: Currency = 'USD'): MarketplaceFeesInputs {
  const multiplier = currency === 'GBP' ? 0.8 : currency === 'EUR' ? 0.9 : 1;

  return {
    currency,
    itemPrice: Math.round(35 * multiplier),
    shippingCharged: Math.round(5 * multiplier),
    shippingCost: Math.round(4 * multiplier),
    productCost: Math.round(12 * multiplier),
    etsyOffsiteAds: false,
    ebayPrivateSeller: false,
    amazonIndividual: true,
    amazonFBA: false,
    fbaFee: Math.round(5 * multiplier),
    targetMargin: 30,
  };
}

export const DEFAULT_INPUTS: MarketplaceFeesInputs = getDefaultInputs('USD');
