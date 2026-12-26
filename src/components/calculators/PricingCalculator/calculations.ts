/**
 * Pricing Calculator - Calculation Logic
 */

import { formatCurrency } from '../../../lib/regions';
import type { PricingInputs, PricingResult, PricingAnalysis } from './types';

const toCents = (value: number): number => Math.round(value * 100) / 100;

export function calculatePricing(inputs: PricingInputs): PricingResult {
  const {
    currency,
    productCost,
    overheadPerUnit,
    desiredMargin,
    competitorPrice,
    perceivedValue,
    expectedUnitSales,
    monthlyFixedCosts,
    strategy,
  } = inputs;

  const totalUnitCost = productCost + overheadPerUnit;

  // Overhead per unit is a share of the fixed costs, so it sets the price but is not taken off profit again.
  const fixedCosts =
    monthlyFixedCosts > 0 ? monthlyFixedCosts : overheadPerUnit * expectedUnitSales;
  const profitAt = (price: number) => (price - productCost) * expectedUnitSales - fixedCosts;

  // Cost-Plus Pricing: Cost / (1 - margin)
  const costPlusPrice = toCents(totalUnitCost / (1 - desiredMargin));
  const costPlusMargin = costPlusPrice - totalUnitCost;
  const costPlusProfit = profitAt(costPlusPrice);

  const costPlusAnalysis: PricingAnalysis = {
    strategy: 'Cost-Plus',
    price: costPlusPrice,
    margin: Math.round(costPlusMargin * 100) / 100,
    marginPercent: Math.round(desiredMargin * 100),
    monthlyProfit: Math.round(costPlusProfit),
    pros: [
      'Guarantees desired profit margin',
      'Simple to calculate and explain',
      'Covers all costs predictably',
    ],
    cons: [
      'Ignores customer willingness to pay',
      'May leave money on the table',
      "Doesn't consider competition",
    ],
  };

  // Value-Based Pricing: Based on perceived value
  const valueBasedPrice = toCents(perceivedValue * 0.7); // Typically 60-80% of perceived value
  const valueBasedMargin = valueBasedPrice - totalUnitCost;
  const valueBasedMarginPercent = valueBasedPrice > 0 ? valueBasedMargin / valueBasedPrice : 0;
  const valueBasedProfit = profitAt(valueBasedPrice);

  const valueBasedAnalysis: PricingAnalysis = {
    strategy: 'Value-Based',
    price: valueBasedPrice,
    margin: Math.round(valueBasedMargin * 100) / 100,
    marginPercent: Math.round(valueBasedMarginPercent * 100),
    monthlyProfit: Math.round(valueBasedProfit),
    pros: [
      'Maximizes revenue potential',
      'Aligns price with customer value',
      'Works well for differentiated products',
    ],
    cons: [
      'Requires accurate value research',
      'Harder to justify to customers',
      'Risk of overpricing',
    ],
  };

  // Competitive Pricing: Match or undercut competition
  const competitivePrice = toCents(competitorPrice * 0.95); // 5% below competition
  const competitiveMargin = competitivePrice - totalUnitCost;
  const competitiveMarginPercent = competitivePrice > 0 ? competitiveMargin / competitivePrice : 0;
  const competitiveProfit = profitAt(competitivePrice);

  const competitiveAnalysis: PricingAnalysis = {
    strategy: 'Competitive',
    price: competitivePrice,
    margin: Math.round(competitiveMargin * 100) / 100,
    marginPercent: Math.round(competitiveMarginPercent * 100),
    monthlyProfit: Math.round(competitiveProfit),
    pros: [
      'Easy for customers to compare',
      'Prevents price-based competition loss',
      'Quick to implement',
    ],
    cons: [
      'May not cover costs if competitors are wrong',
      'Race to the bottom risk',
      'Ignores your unique value',
    ],
  };

  // Select recommended price based on strategy
  let recommendedPrice: number;

  switch (strategy) {
    case 'value_based':
      recommendedPrice = valueBasedAnalysis.price;
      break;
    case 'competitive':
      recommendedPrice = competitiveAnalysis.price;
      break;
    default:
      recommendedPrice = costPlusAnalysis.price;
  }

  // Ensure price covers costs
  const floorPrice = toCents(totalUnitCost * 1.1); // 10% minimum margin
  const insights: string[] = [];
  if (recommendedPrice < floorPrice) {
    insights.push(
      `Your ${strategy.replace('_', '-')} strategy gives ${formatCurrency(recommendedPrice, currency, 2)}. That is under your floor of 10% above cost, so the price shown is the floor of ${formatCurrency(floorPrice, currency, 2)}`
    );
    recommendedPrice = floorPrice;
  }

  const recommendedMargin = recommendedPrice - totalUnitCost;
  const recommendedMarginPercent =
    recommendedPrice > 0 ? (recommendedMargin / recommendedPrice) * 100 : 0;

  // Break-even analysis
  const contributionMargin = recommendedPrice - productCost;
  // toFixed drops float dust, so a whole answer is not rounded up to one more unit.
  const unitsToCover = (amount: number) =>
    Math.ceil(Number((amount / contributionMargin).toFixed(6)));
  const breakEvenUnits = contributionMargin > 0 ? unitsToCover(fixedCosts) : 0;
  const breakEvenRevenue = breakEvenUnits * recommendedPrice;

  // Profitability projections
  const monthlyRevenue = recommendedPrice * expectedUnitSales;
  const monthlyProfit = profitAt(recommendedPrice);
  const annualProfit = monthlyProfit * 12;

  // Units needed for target profit (assume target = fixed costs)
  const targetProfit = fixedCosts; // Double the fixed costs as target
  const unitsForTargetProfit = contributionMargin > 0 ? unitsToCover(fixedCosts + targetProfit) : 0;

  // Price range
  const priceRange = {
    floor: floorPrice,
    target: Math.round(recommendedPrice * 100) / 100,
    ceiling: Math.round(perceivedValue * 0.85 * 100) / 100,
  };

  // Generate insights
  if (perceivedValue > 0 && recommendedPrice > perceivedValue) {
    insights.push(
      `This price is above the ${formatCurrency(perceivedValue, currency, 2)} that you say customers would pay`
    );
  }

  if (competitorPrice > 0 && recommendedPrice > competitorPrice * 1.2) {
    insights.push(
      'Your price is 20%+ above competitors - ensure you communicate unique value clearly'
    );
  } else if (recommendedPrice < competitorPrice * 0.8) {
    insights.push(
      "You're priced 20%+ below competition - consider if you're leaving money on the table"
    );
  }

  if (recommendedMarginPercent < 20) {
    insights.push(
      'Warning: Your margin is below 20% - look for ways to reduce costs or increase price'
    );
  } else if (recommendedMarginPercent > 60) {
    insights.push('Strong margin! Consider if volume would increase at a lower price point');
  }

  if (expectedUnitSales < breakEvenUnits) {
    insights.push(
      `You need ${breakEvenUnits - expectedUnitSales} more sales to break even at this price`
    );
  } else if (breakEvenUnits > 0) {
    const safetyMargin = ((expectedUnitSales - breakEvenUnits) / breakEvenUnits) * 100;
    insights.push(`You have a ${Math.round(safetyMargin)}% safety margin above break-even`);
  }

  if (valueBasedAnalysis.price > costPlusAnalysis.price * 1.3) {
    insights.push(
      'Large gap between cost-plus and value-based - customers may pay more than you think'
    );
  }

  return {
    currency,
    recommendedPrice: Math.round(recommendedPrice * 100) / 100,
    recommendedMargin: Math.round(recommendedMargin * 100) / 100,
    recommendedMarginPercent: Math.round(recommendedMarginPercent * 10) / 10,
    strategies: {
      costPlus: costPlusAnalysis,
      valueBased: valueBasedAnalysis,
      competitive: competitiveAnalysis,
    },
    breakEvenUnits,
    breakEvenRevenue: Math.round(breakEvenRevenue),
    monthlyRevenue: Math.round(monthlyRevenue),
    monthlyProfit: Math.round(monthlyProfit),
    annualProfit: Math.round(annualProfit),
    unitsForTargetProfit,
    priceRange,
    insights,
  };
}
