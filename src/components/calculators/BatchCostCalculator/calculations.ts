/**
 * Batch Cost Calculator Calculations
 * Calculate costs, pricing, and profitability for craft batches
 */

import type { BatchCostInputs, BatchCostResults, MaterialItem } from './types';
import { MAX_PROFIT_MARGIN } from './types';

/**
 * Calculate total cost of all materials
 */
function calculateMaterialCost(materials: MaterialItem[]): number {
  return materials.reduce((total, item) => {
    return total + Math.max(0, item.quantity) * Math.max(0, item.costPerUnit);
  }, 0);
}

/**
 * Calculate batch costs and pricing
 */
export function calculateBatchCost(inputs: BatchCostInputs): BatchCostResults {
  const units = Math.max(1, inputs.unitsProduced);

  // Material costs
  const totalMaterialCost = calculateMaterialCost(inputs.materials);
  const materialCostPerUnit = totalMaterialCost / units;

  // Labor costs
  const totalLaborCost = Math.max(0, inputs.laborHours) * Math.max(0, inputs.laborRate);
  const laborCostPerUnit = totalLaborCost / units;

  // Packaging
  const packagingPerUnit = Math.max(0, inputs.packagingCostPerUnit);
  const packagingTotal = packagingPerUnit * units;

  // Direct costs per unit
  const directCostPerUnit = materialCostPerUnit + laborCostPerUnit + packagingPerUnit;
  const totalDirectCost = directCostPerUnit * units;

  // Overhead (percentage of direct costs)
  const totalOverhead = totalDirectCost * (inputs.overheadPercent / 100);
  const overheadPerUnit = totalOverhead / units;

  // Total cost
  const totalCostPerUnit = directCostPerUnit + overheadPerUnit;
  const totalBatchCost = totalCostPerUnit * units;

  // Pricing with profit margin
  // Retail Price = Cost / (1 - Margin%)
  // The margin is a share of the selling price, so 100% has no price and more would be negative
  const margin = Math.min(MAX_PROFIT_MARGIN, Math.max(0, inputs.targetProfitMargin)) / 100;
  const suggestedRetailPrice = totalCostPerUnit / (1 - margin);

  // Wholesale price (discounted from retail)
  const wholesalePrice = suggestedRetailPrice * (1 - inputs.wholesaleDiscount / 100);

  // Profit calculations
  const profitPerUnit = suggestedRetailPrice - totalCostPerUnit;
  const totalProfit = profitPerUnit * units;

  // Break-even (fixed costs / contribution margin)
  // For simplicity, treating labor + overhead as semi-fixed
  const fixedCosts = totalLaborCost + totalOverhead;
  const contributionMargin = suggestedRetailPrice - materialCostPerUnit - packagingPerUnit;
  const breakEvenUnits = contributionMargin > 0 ? Math.ceil(fixedCosts / contributionMargin) : 0;

  // Cost breakdown
  const costBreakdown = [
    {
      category: 'Materials',
      amount: Math.round(totalMaterialCost * 100) / 100,
      percent: (totalMaterialCost / totalBatchCost) * 100,
    },
    {
      category: 'Labor',
      amount: Math.round(totalLaborCost * 100) / 100,
      percent: (totalLaborCost / totalBatchCost) * 100,
    },
    {
      category: 'Packaging',
      amount: Math.round(packagingTotal * 100) / 100,
      percent: (packagingTotal / totalBatchCost) * 100,
    },
    {
      category: 'Overhead',
      amount: Math.round(totalOverhead * 100) / 100,
      percent: (totalOverhead / totalBatchCost) * 100,
    },
  ].filter((item) => item.amount > 0);

  return {
    totalMaterialCost: Math.round(totalMaterialCost * 100) / 100,
    materialCostPerUnit: Math.round(materialCostPerUnit * 100) / 100,
    totalLaborCost: Math.round(totalLaborCost * 100) / 100,
    laborCostPerUnit: Math.round(laborCostPerUnit * 100) / 100,
    totalOverhead: Math.round(totalOverhead * 100) / 100,
    overheadPerUnit: Math.round(overheadPerUnit * 100) / 100,
    packagingTotal: Math.round(packagingTotal * 100) / 100,
    totalCostPerUnit: Math.round(totalCostPerUnit * 100) / 100,
    totalBatchCost: Math.round(totalBatchCost * 100) / 100,
    suggestedRetailPrice: Math.round(suggestedRetailPrice * 100) / 100,
    wholesalePrice: Math.round(wholesalePrice * 100) / 100,
    wholesaleProfitPerUnit: Math.round((wholesalePrice - totalCostPerUnit) * 100) / 100,
    profitPerUnit: Math.round(profitPerUnit * 100) / 100,
    totalProfit: Math.round(totalProfit * 100) / 100,
    breakEvenUnits,
    costBreakdown,
  };
}

/**
 * Format currency
 */
export function formatCurrency(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

/**
 * Generate a unique ID for materials
 */
export function generateId(): string {
  return Math.random().toString(36).substring(2, 9);
}
