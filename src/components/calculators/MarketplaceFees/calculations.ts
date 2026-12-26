/**
 * Marketplace Fees Calculator - Calculation Logic
 */

import type { Currency } from '../../../lib/regions';
import type {
  MarketplaceFeesInputs,
  MarketplaceFeesResult,
  PlatformFeeBreakdown,
  PlatformFees,
  Platform,
} from './types';
import { PLATFORM_FEES } from './types';

/** Etsy takes 12% instead from shops that made $10,000 or more in a year. */
export const OFFSITE_ADS_RATE = 0.15;

/** Every fee one order pays, from the item + shipping total. */
export function chargeFees(
  fees: PlatformFees,
  revenue: number,
  options: { rate?: number; itemCount?: number; listingCount?: number; offsiteAds?: boolean } = {}
) {
  const { rate = fees.transactionFeeRate, itemCount = 1, offsiteAds = false } = options;
  const listingCount = options.listingCount ?? itemCount;
  const tier = fees.upperTier;
  const aboveTier = tier ? Math.max(0, revenue - tier.above * itemCount) : 0;

  return {
    listing: fees.listingFee * listingCount,
    transaction: (revenue - aboveTier) * rate + aboveTier * (tier?.rate ?? 0),
    processing: revenue * fees.paymentProcessingRate + fees.paymentProcessingFixed,
    perOrder: revenue <= 10 ? (fees.smallOrderFee ?? fees.perOrderFee) : fees.perOrderFee,
    regulatory: revenue * (fees.regulatoryRate ?? 0),
    offsiteAds: offsiteAds ? Math.min(revenue * OFFSITE_ADS_RATE, fees.offsiteAdsCap ?? 0) : 0,
  };
}

/** Fee rows for one platform, zero rows left out. */
function listFees(platformId: Platform, revenue: number, inputs: MarketplaceFeesInputs) {
  if (platformId === 'ebay' && inputs.currency === 'GBP' && inputs.ebayPrivateSeller) return [];

  const { fees } = PLATFORM_FEES[inputs.currency][platformId];
  const isAmazon = platformId === 'amazon';
  const charged = chargeFees(fees, revenue, {
    offsiteAds: platformId === 'etsy' && inputs.etsyOffsiteAds,
  });
  const transactionName = {
    etsy: 'Transaction Fee',
    ebay: 'Final Value Fee',
    amazon: 'Referral Fee',
  };

  return [
    { name: 'Listing Fee', amount: charged.listing },
    { name: transactionName[platformId], amount: charged.transaction },
    { name: 'Payment Processing', amount: charged.processing },
    { name: 'Per-Order Fee', amount: charged.perOrder },
    { name: 'Offsite Ads', amount: charged.offsiteAds },
    { name: 'Regulatory Fee', amount: charged.regulatory },
    {
      name: 'Individual Plan Fee',
      amount: isAmazon && inputs.amazonIndividual ? (fees.individualItemFee ?? 0) : 0,
    },
    { name: 'FBA Fee', amount: isAmazon && inputs.amazonFBA ? inputs.fbaFee : 0 },
  ].filter((fee) => fee.amount > 0);
}

const sumFees = (items: { amount: number }[]) => items.reduce((sum, item) => sum + item.amount, 0);

export function calculateMarketplaceFees(inputs: MarketplaceFeesInputs): MarketplaceFeesResult {
  const {
    currency,
    itemPrice,
    shippingCharged,
    shippingCost,
    productCost,
    etsyOffsiteAds,
    amazonFBA,
    targetMargin,
  } = inputs;

  const grossRevenue = itemPrice + shippingCharged;

  const platforms: PlatformFeeBreakdown[] = [];

  // Calculate for each platform
  (['etsy', 'ebay', 'amazon'] as Platform[]).forEach((platformId) => {
    const config = PLATFORM_FEES[currency][platformId];
    const feeItems = listFees(platformId, grossRevenue, inputs);
    const totalFees = sumFees(feeItems);
    // The FBA fee pays for picking, packing and delivery, so the seller's own shipping is left out.
    const costs = productCost + (platformId === 'amazon' && amazonFBA ? 0 : shippingCost);
    const effectiveFeeRate = grossRevenue > 0 ? (totalFees / grossRevenue) * 100 : 0;
    const netAfterFees = grossRevenue - totalFees;
    const netProfit = netAfterFees - costs;
    const profitMargin = grossRevenue > 0 ? (netProfit / grossRevenue) * 100 : 0;

    // Total needed for the target margin: total = (costs + fees on that total) / (1 - margin).
    // Repeated from 0 because caps, tiers and small-order fees depend on the total itself.
    let targetTotal = 0;
    for (let i = 0; i < 100; i++) {
      const fees = sumFees(listFees(platformId, targetTotal, inputs));
      targetTotal = (costs + fees) / (1 - targetMargin / 100);
    }
    const priceForTargetMargin = Math.max(0, targetTotal - shippingCharged);

    platforms.push({
      platform: platformId,
      platformLabel: config.label,
      grossRevenue,
      feeItems: feeItems.map((f) => ({
        name: f.name,
        amount: Math.round(f.amount * 100) / 100,
      })),
      totalFees: Math.round(totalFees * 100) / 100,
      effectiveFeeRate: Math.round(effectiveFeeRate * 10) / 10,
      netAfterFees: Math.round(netAfterFees * 100) / 100,
      costs: Math.round(costs * 100) / 100,
      netProfit: Math.round(netProfit * 100) / 100,
      profitMargin: Math.round(profitMargin * 10) / 10,
      priceForTargetMargin: Math.round(priceForTargetMargin * 100) / 100,
    });
  });

  // Find best platforms
  const sortedByFees = [...platforms].sort((a, b) => a.totalFees - b.totalFees);
  const sortedByProfit = [...platforms].sort((a, b) => b.netProfit - a.netProfit);

  const lowestFeePlatform = sortedByFees[0].platform;
  const highestProfitPlatform = sortedByProfit[0].platform;

  const feeDifferenceRange = sortedByFees[2].totalFees - sortedByFees[0].totalFees;
  const profitDifferenceRange = sortedByProfit[0].netProfit - sortedByProfit[2].netProfit;

  // Generate insights
  const insights: string[] = [];

  // The best of three losses is not a good option, and the warning below names them all
  const bestMakesMoney = sortedByProfit[0].netProfit >= 0;
  if (bestMakesMoney && lowestFeePlatform !== highestProfitPlatform) {
    insights.push(
      `${PLATFORM_FEES[currency][lowestFeePlatform].label} has lowest fees, but ${PLATFORM_FEES[currency][highestProfitPlatform].label} gives highest profit due to fee structure differences`
    );
  } else if (bestMakesMoney) {
    insights.push(
      `${PLATFORM_FEES[currency][lowestFeePlatform].label} is the best option with both lowest fees and highest profit`
    );
  }

  const etsyBreakdown = platforms.find((p) => p.platform === 'etsy');
  const ebayBreakdown = platforms.find((p) => p.platform === 'ebay');

  if (etsyBreakdown && ebayBreakdown) {
    const feeGap = Math.abs(etsyBreakdown.totalFees - ebayBreakdown.totalFees);
    if (feeGap > 1) {
      const cheaper = etsyBreakdown.totalFees < ebayBreakdown.totalFees ? 'Etsy' : 'eBay';
      insights.push(
        `${cheaper} saves ${formatSimple(feeGap, currency)} per sale compared to ${cheaper === 'Etsy' ? 'eBay' : 'Etsy'}`
      );
    }
  }

  if (etsyOffsiteAds && etsyBreakdown) {
    const adsFeePortion = etsyBreakdown.feeItems.find((f) => f.name === 'Offsite Ads')?.amount ?? 0;
    insights.push(
      `Etsy Offsite Ads adds ${formatSimple(adsFeePortion, currency)} to your fees - ${Math.round((adsFeePortion / (etsyBreakdown.totalFees || 1)) * 100)}% of total Etsy fees`
    );
  }

  const losers = sortedByProfit.filter((p) => p.netProfit < 0);
  if (losers.length > 0) {
    const names =
      losers.length === platforms.length
        ? 'all three'
        : losers.map((p) => p.platformLabel).join(' and ');
    const losses = losers.map(
      (p) => `${p.platformLabel} ${formatSimple(p.netProfit, currency)} loss`
    );
    insights.push(`Warning: You lose money on ${names} at this price (${losses.join(', ')})`);
  }

  return {
    currency,
    platforms,
    lowestFeePlatform,
    highestProfitPlatform,
    feeDifferenceRange: Math.round(feeDifferenceRange * 100) / 100,
    profitDifferenceRange: Math.round(profitDifferenceRange * 100) / 100,
    insights,
  };
}

function formatSimple(value: number, currency: Currency): string {
  const symbol = currency === 'USD' ? '$' : currency === 'GBP' ? '\u00A3' : '\u20AC';
  return `${symbol}${Math.abs(value).toFixed(2)}`;
}
