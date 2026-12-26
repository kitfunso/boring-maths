/** Subscription Audit: tracks subscriptions with usage ratings to flag keep/review/cancel candidates and estimate savings, for USD/GBP/EUR. */

import type { Currency } from '../../../lib/regions';

export type BillingFrequency = 'weekly' | 'monthly' | 'quarterly' | 'yearly';

/** Usage rating: how often you actually use the subscription. */
export type UsageRating = 'daily' | 'weekly' | 'monthly' | 'rarely' | 'never';

export type SubscriptionCategory =
  | 'streaming'
  | 'music'
  | 'gaming'
  | 'software'
  | 'news'
  | 'fitness'
  | 'food'
  | 'shopping'
  | 'cloud'
  | 'other';

export interface Subscription {
  id: string;
  name: string;
  cost: number;
  frequency: BillingFrequency;
  category: SubscriptionCategory;
  usage: UsageRating;
  essential: boolean;
}

export interface SubscriptionAuditInputs {
  currency: Currency;

  subscriptions: Subscription[];

  /** User's estimated monthly spend (for comparison) */
  estimatedMonthlySpend: number;
}

export interface AnalyzedSubscription extends Subscription {
  /** Monthly cost (normalized) */
  monthlyCost: number;

  yearlyCost: number;

  /** Cost per use (based on usage rating); null when it is never used */
  costPerUse: number | null;

  recommendation: 'keep' | 'review' | 'cancel';

  reason: string;
}

export interface CategoryBreakdown {
  category: SubscriptionCategory;
  label: string;
  count: number;
  monthlyTotal: number;
  yearlyTotal: number;
  percentage: number;
}

export interface SubscriptionAuditResult {
  currency: Currency;

  totalMonthly: number;

  totalYearly: number;

  estimateComparison: {
    estimated: number;
    actual: number;
    difference: number;
    percentageOff: number;
  };

  analyzedSubscriptions: AnalyzedSubscription[];

  categoryBreakdown: CategoryBreakdown[];

  potentialSavings: {
    monthly: number;
    yearly: number;
    subscriptionsToCancel: number;
    subscriptionsToReview: number;
  };

  summary: {
    totalSubscriptions: number;
    essentialCount: number;
    nonEssentialCount: number;
    averagePerSubscription: number;
    costPerDay: number;
  };
}

export const CATEGORY_LABELS: Record<SubscriptionCategory, string> = {
  streaming: 'Streaming (Video)',
  music: 'Music & Audio',
  gaming: 'Gaming',
  software: 'Software & Apps',
  news: 'News & Media',
  fitness: 'Fitness & Health',
  food: 'Food & Delivery',
  shopping: 'Shopping & Memberships',
  cloud: 'Cloud Storage',
  other: 'Other',
};

/** US list prices without adverts, from the service's own page where it could be read (2026-12-24). */
export const COMMON_SUBSCRIPTIONS: Array<{
  name: string;
  cost: number;
  /** UK list price; without one, pounds are converted from dollars. */
  gbp?: number;
  frequency: BillingFrequency;
  category: SubscriptionCategory;
}> = [
  { name: 'Netflix', cost: 19.99, gbp: 13.99, frequency: 'monthly', category: 'streaming' },
  { name: 'Spotify', cost: 12.99, gbp: 12.99, frequency: 'monthly', category: 'music' },
  { name: 'Amazon Prime', cost: 139, gbp: 95, frequency: 'yearly', category: 'shopping' },
  { name: 'Disney+', cost: 21.49, gbp: 11.99, frequency: 'monthly', category: 'streaming' },
  { name: 'HBO Max', cost: 18.49, frequency: 'monthly', category: 'streaming' },
  { name: 'YouTube Premium', cost: 15.99, frequency: 'monthly', category: 'streaming' },
  { name: 'Apple Music', cost: 11.99, gbp: 11.99, frequency: 'monthly', category: 'music' },
  { name: 'iCloud+', cost: 2.99, frequency: 'monthly', category: 'cloud' },
  { name: 'Google One', cost: 2.99, frequency: 'monthly', category: 'cloud' },
  { name: 'Dropbox', cost: 11.99, frequency: 'monthly', category: 'cloud' },
  { name: 'Microsoft 365', cost: 99.99, frequency: 'yearly', category: 'software' },
  { name: 'Adobe Creative Cloud', cost: 54.99, frequency: 'monthly', category: 'software' },
  { name: 'Gym Membership', cost: 40, frequency: 'monthly', category: 'fitness' },
  { name: 'Peloton', cost: 49.99, frequency: 'monthly', category: 'fitness' },
  { name: 'NYT Digital', cost: 32.5, frequency: 'monthly', category: 'news' },
  { name: 'Xbox Game Pass Ultimate', cost: 22.99, frequency: 'monthly', category: 'gaming' },
  { name: 'PlayStation Plus', cost: 79.99, frequency: 'yearly', category: 'gaming' },
  { name: 'DoorDash DashPass', cost: 9.99, frequency: 'monthly', category: 'food' },
  { name: 'Costco Membership', cost: 65, frequency: 'yearly', category: 'shopping' },
];

export function presetPrice(preset: { cost?: number; gbp?: number }, currency: Currency): number {
  if (currency === 'GBP' && preset.gbp !== undefined) return preset.gbp;
  const multiplier = currency === 'GBP' ? 0.8 : currency === 'EUR' ? 0.92 : 1;
  return Math.round((preset.cost ?? 0) * multiplier * 100) / 100;
}

export function generateId(): string {
  return Math.random().toString(36).substring(2, 9);
}

export function createSubscription(partial?: Partial<Subscription>): Subscription {
  return {
    id: generateId(),
    name: '',
    cost: 0,
    frequency: 'monthly',
    category: 'other',
    usage: 'monthly',
    essential: false,
    ...partial,
  };
}

export function getDefaultInputs(currency: Currency = 'USD'): SubscriptionAuditInputs {
  const preset = (name: string, use: Pick<Subscription, 'usage' | 'essential'>): Subscription => {
    const { gbp, ...template } = COMMON_SUBSCRIPTIONS.find((s) => s.name === name)!;
    const cost = presetPrice({ cost: template.cost, gbp }, currency);
    return createSubscription({ ...template, ...use, cost });
  };

  return {
    currency,
    subscriptions: [
      preset('Netflix', { usage: 'weekly', essential: false }),
      preset('Spotify', { usage: 'daily', essential: true }),
      preset('Amazon Prime', { usage: 'weekly', essential: false }),
    ],
    estimatedMonthlySpend: presetPrice({ cost: 30 }, currency),
  };
}

export const DEFAULT_INPUTS: SubscriptionAuditInputs = getDefaultInputs('USD');
