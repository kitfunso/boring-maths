/**
 * SaaS Metrics Calculator - Calculation Logic
 */

import { formatCurrency } from '../../../lib/regions';
import type { SaaSMetricsInputs, SaaSMetricsResult, HealthScore, GrowthProjection } from './types';
import { BENCHMARKS } from './types';

/** Lifetime is counted for 10 years at most, so a lower churn never gives a lower LTV. */
const MAX_LIFETIME_MONTHS = 120;

export function calculateSaaSMetrics(inputs: SaaSMetricsInputs): SaaSMetricsResult {
  const { currency, customers, arpu, churnRate, growthRate, cac, grossMargin, monthlyOpex } =
    inputs;

  // Core metrics
  const mrr = customers * arpu;
  const arr = mrr * 12;

  // LTV = ARPU * Gross Margin / Churn Rate (monthly)
  const monthlyChurnDecimal = churnRate / 100;
  const avgCustomerLifetimeMonths = Math.min(MAX_LIFETIME_MONTHS, 1 / monthlyChurnDecimal);
  const ltv = arpu * (grossMargin / 100) * avgCustomerLifetimeMonths;

  // LTV:CAC Ratio
  const ltvCacRatio = cac > 0 ? ltv / cac : 0;

  // CAC Payback (months)
  const monthlyGrossProfit = arpu * (grossMargin / 100);
  const cacPaybackMonths = monthlyGrossProfit > 0 ? cac / monthlyGrossProfit : 999;

  // Net Revenue Retention (simplified - assumes no expansion revenue)
  // NRR = (1 - churn) * 100
  const netRevenueRetention = (1 - monthlyChurnDecimal) * 100;

  // Quick Ratio = New MRR / Churned MRR; without churn there is no ratio, and the screen shows n/a
  const newMrr = mrr * (growthRate / 100);
  const churnedMrr = mrr * monthlyChurnDecimal;
  const quickRatio = churnedMrr > 0 ? newMrr / churnedMrr : 0;

  // Burn Rate
  const grossProfit = mrr * (grossMargin / 100);
  const netIncome = grossProfit - monthlyOpex;
  const burnRate = netIncome < 0 ? Math.abs(netIncome) : 0;

  // Magic Number = Net New ARR / Sales & Marketing Spend, both for the same month
  const netNewArr = (newMrr - churnedMrr) * 12;
  const salesSpend = customers * (growthRate / 100) * cac;
  const magicNumber = salesSpend > 0 ? netNewArr / salesSpend : 0;

  // Rule of 40 = Growth Rate + Profit Margin
  const profitMargin = mrr > 0 ? (netIncome / mrr) * 100 : 0;
  const annualGrowthRate = (Math.pow(1 + growthRate / 100 - monthlyChurnDecimal, 12) - 1) * 100; // net of churn, compounded
  const ruleOf40 = mrr > 0 ? annualGrowthRate + profitMargin : 0;

  // Health Scores
  const healthScores: HealthScore[] = [];

  // LTV:CAC Score (no ratio and no payback without an acquisition cost)
  if (cac > 0) {
    healthScores.push({
      metric: 'LTV:CAC Ratio',
      value: `${ltvCacRatio.toFixed(2)}x`,
      benchmark: '>3x is healthy',
      score: getScore(ltvCacRatio, BENCHMARKS.ltvCacRatio, true),
      insight:
        ltvCacRatio >= 3
          ? 'Strong unit economics'
          : ltvCacRatio >= 2
            ? 'Acceptable but room for improvement'
            : 'Acquisition costs too high relative to customer value',
    });

    // CAC Payback Score
    healthScores.push({
      metric: 'CAC Payback',
      value: monthlyGrossProfit > 0 ? `${Math.round(cacPaybackMonths)} months` : 'Never',
      benchmark: '<12 months ideal',
      score: getScore(cacPaybackMonths, BENCHMARKS.cacPaybackMonths, false),
      insight:
        cacPaybackMonths <= 12
          ? 'Efficient customer acquisition'
          : cacPaybackMonths <= 18
            ? 'Acceptable payback period'
            : 'Consider reducing CAC or increasing ARPU',
    });
  }

  // Churn Score
  healthScores.push({
    metric: 'Monthly Churn',
    value: `${churnRate}%`,
    benchmark: '<5% for B2B SaaS',
    score: getScore(churnRate, BENCHMARKS.churnRate, false),
    insight:
      churnRate <= 3
        ? 'Excellent retention'
        : churnRate <= 5
          ? 'Healthy retention rate'
          : 'High churn - focus on customer success',
  });

  // Gross Margin Score
  healthScores.push({
    metric: 'Gross Margin',
    value: `${grossMargin}%`,
    benchmark: '>70% for SaaS',
    score: getScore(grossMargin, BENCHMARKS.grossMargin, true),
    insight:
      grossMargin >= 75
        ? 'Strong software margins'
        : grossMargin >= 60
          ? 'Acceptable margins'
          : 'Margins below typical SaaS - review costs',
  });

  // Quick Ratio Score (new over lost has no value when nothing is lost)
  if (churnedMrr > 0) {
    healthScores.push({
      metric: 'Quick Ratio',
      value: `${quickRatio.toFixed(1)}`,
      benchmark: '>2 is sustainable',
      score: getScore(quickRatio, BENCHMARKS.quickRatio, true),
      insight:
        quickRatio >= 4
          ? 'Rapid healthy growth'
          : quickRatio >= 2
            ? 'Sustainable growth'
            : 'Growth not outpacing churn enough',
    });
  } else if (newMrr > 0) {
    healthScores.push({
      metric: 'Quick Ratio',
      value: 'No churn',
      benchmark: '>2 is sustainable',
      score: 'excellent',
      insight: 'You grow and lose no customers',
    });
  }

  // Rule of 40 Score
  healthScores.push({
    metric: 'Rule of 40',
    value: `${Math.round(ruleOf40)}%`,
    benchmark: '>40% is target',
    score: getScore(ruleOf40, BENCHMARKS.ruleOf40, true),
    insight:
      ruleOf40 >= 40
        ? 'Meeting investor expectations'
        : ruleOf40 >= 20
          ? 'Below benchmark but acceptable for growth stage'
          : 'Below healthy SaaS metrics',
  });

  // Calculate projections
  const projections: GrowthProjection[] = [];
  let projCustomers = customers;
  let cumulativeRevenue = 0;

  for (let month = 1; month <= 12; month++) {
    // Apply growth and churn
    // Fractions carry over, so a small business still grows or shrinks; only the display is rounded.
    projCustomers *= 1 + growthRate / 100 - monthlyChurnDecimal;

    const projMrr = projCustomers * arpu;
    cumulativeRevenue += projMrr;

    projections.push({
      month,
      customers: Math.round(projCustomers),
      mrr: Math.round(projMrr),
      arr: Math.round(projMrr * 12),
      cumulativeRevenue: Math.round(cumulativeRevenue),
    });
  }

  // Overall health rating
  const scores = healthScores.map((h) => h.score);
  const excellentCount = scores.filter((s) => s === 'excellent').length;
  const warningCount = scores.filter((s) => s === 'warning').length;
  const poorCount = scores.filter((s) => s === 'poor').length;

  let overallHealth: 'excellent' | 'good' | 'warning' | 'poor';
  if (poorCount >= 2) {
    overallHealth = 'poor';
  } else if (warningCount >= 2 || poorCount >= 1) {
    overallHealth = 'warning';
  } else if (excellentCount >= 3) {
    overallHealth = 'excellent';
  } else {
    overallHealth = 'good';
  }

  // Generate insights
  const insights: string[] = [];

  if (cac > 0 && ltvCacRatio < 3) {
    insights.push(
      `To reach 3x LTV:CAC, either reduce CAC to ${formatCurrency(ltv / 3, currency)} or increase LTV to ${formatCurrency(cac * 3, currency)}`
    );
  }

  if (churnRate > 5) {
    const retainedCustomers = 100 * Math.pow(1 - monthlyChurnDecimal, 12);
    insights.push(
      `At ${churnRate}% monthly churn, you lose ${Math.round(100 - retainedCustomers)}% of customers per year`
    );
  }

  if (netIncome < 0) {
    insights.push(
      `Currently burning ${formatCurrency(burnRate, currency)}/month.` +
        (monthlyGrossProfit > 0
          ? ` You need ${Math.ceil(Number((burnRate / monthlyGrossProfit).toFixed(6)))} more customers to break even.`
          : ' More customers cannot cover it without a gross profit per customer.')
    );
  } else {
    insights.push(
      `Profitable! Generating ${formatCurrency(netIncome, currency)}/month in net income.`
    );
  }

  const endOfYearMrr = projections[11]?.mrr || mrr;
  const growthMultiple = mrr > 0 ? endOfYearMrr / mrr : 0;
  insights.push(
    `Projected 12-month MRR: ${formatCurrency(endOfYearMrr, currency)} (${growthMultiple.toFixed(1)}x today's MRR)`
  );

  return {
    currency,
    mrr: Math.round(mrr),
    arr: Math.round(arr),
    ltv: Math.round(ltv),
    ltvCacRatio: Math.round(ltvCacRatio * 100) / 100,
    cacPaybackMonths: Math.round(cacPaybackMonths * 10) / 10,
    netRevenueRetention: Math.round(netRevenueRetention * 10) / 10,
    quickRatio: Math.round(quickRatio * 10) / 10,
    burnRate: Math.round(burnRate),
    magicNumber: Math.round(magicNumber * 100) / 100,
    ruleOf40: Math.round(ruleOf40),
    healthScores,
    projections,
    overallHealth,
    insights,
  };
}

function getScore(
  value: number,
  benchmarks: { excellent: number; good: number; warning: number; poor: number },
  higherIsBetter: boolean
): 'excellent' | 'good' | 'warning' | 'poor' {
  if (higherIsBetter) {
    if (value >= benchmarks.excellent) return 'excellent';
    if (value >= benchmarks.good) return 'good';
    if (value >= benchmarks.warning) return 'warning';
    return 'poor';
  } else {
    if (value <= benchmarks.excellent) return 'excellent';
    if (value <= benchmarks.good) return 'good';
    if (value <= benchmarks.warning) return 'warning';
    return 'poor';
  }
}
