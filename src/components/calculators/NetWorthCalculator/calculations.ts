/**
 * Net Worth Calculator - Calculation Logic
 */

import type { NetWorthInputs, NetWorthResult, AssetCategory, LiabilityCategory } from './types';

export function calculateNetWorth(inputs: NetWorthInputs): NetWorthResult {
  const { assets, liabilities } = inputs;

  // Calculate totals
  const totalAssets = assets.reduce((sum, a) => sum + a.value, 0);
  const totalLiabilities = liabilities.reduce((sum, l) => sum + l.value, 0);
  const netWorth = totalAssets - totalLiabilities;

  // Asset breakdown by category
  const assetBreakdown: Record<AssetCategory, number> = {
    cash: 0,
    investments: 0,
    retirement: 0,
    property: 0,
    vehicles: 0,
    other: 0,
  };

  assets.forEach((asset) => {
    assetBreakdown[asset.category] += asset.value;
  });

  // Liability breakdown by category
  const liabilityBreakdown: Record<LiabilityCategory, number> = {
    mortgage: 0,
    auto: 0,
    student: 0,
    credit: 0,
    other: 0,
  };

  liabilities.forEach((liability) => {
    liabilityBreakdown[liability.category] += liability.value;
  });

  // Debt to asset ratio
  const debtToAssetRatio = totalAssets > 0 ? (totalLiabilities / totalAssets) * 100 : 0;

  return {
    totalAssets,
    totalLiabilities,
    netWorth,
    assetBreakdown,
    liabilityBreakdown,
    debtToAssetRatio,
  };
}

export function formatCurrency(value: number): string {
  const absValue = Math.abs(value);
  const formatted = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(absValue);

  return value < 0 ? `-${formatted}` : formatted;
}

export function formatPercent(value: number): string {
  return `${value.toFixed(1)}%`;
}
