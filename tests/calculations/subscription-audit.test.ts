import { describe, it, expect } from 'vitest';
import { analyzeSubscriptions } from '../../src/components/calculators/SubscriptionAudit/calculations';
import {
  createSubscription,
  getDefaultInputs,
} from '../../src/components/calculators/SubscriptionAudit/types';
import type {
  SubscriptionAuditInputs,
  Subscription,
} from '../../src/components/calculators/SubscriptionAudit/types';

describe('SubscriptionAuditCalculator', () => {
  describe('analyzeSubscriptions', () => {
    it('should calculate with valid inputs', () => {
      const subscriptions: Subscription[] = [
        {
          id: '1',
          name: 'Netflix',
          cost: 15.99,
          frequency: 'monthly',
          category: 'streaming',
          usage: 'weekly',
          essential: false,
        },
        {
          id: '2',
          name: 'Spotify',
          cost: 9.99,
          frequency: 'monthly',
          category: 'music',
          usage: 'daily',
          essential: true,
        },
        {
          id: '3',
          name: 'Adobe CC',
          cost: 52.99,
          frequency: 'monthly',
          category: 'software',
          usage: 'daily',
          essential: true,
        },
      ];

      const inputs: SubscriptionAuditInputs = {
        currency: 'USD',
        subscriptions,
        estimatedMonthlySpend: 80,
      };

      const result = analyzeSubscriptions(inputs);

      expect(result).toBeDefined();
      expect(result.totalMonthly).toBeGreaterThan(0);
      expect(result.totalYearly).toBeGreaterThan(0);
      expect(result.categoryBreakdown).toBeDefined();
    });

    it('should produce consistent results', () => {
      const subscriptions: Subscription[] = [
        {
          id: '1',
          name: 'Netflix',
          cost: 15.99,
          frequency: 'monthly',
          category: 'streaming',
          usage: 'weekly',
          essential: false,
        },
      ];

      const inputs: SubscriptionAuditInputs = {
        currency: 'USD',
        subscriptions,
        estimatedMonthlySpend: 20,
      };

      const result1 = analyzeSubscriptions(inputs);
      const result2 = analyzeSubscriptions(inputs);

      expect(result1).toEqual(result2);
    });
  });


    const audit = (sub: Partial<Subscription>, currency: 'USD' | 'GBP' = 'USD') =>
      analyzeSubscriptions({
        currency,
        subscriptions: [createSubscription({ name: 'x', ...sub })],
        estimatedMonthlySpend: 30,
      });

    it('names the cost per use in the chosen currency', () => {
      const { reason } = audit({ cost: 32 }, 'GBP').analyzedSubscriptions[0];
      expect(reason).toContain('£32.00');
    });

    it('gives a service that is never used no cost per use', () => {
      expect(audit({ cost: 15.49, usage: 'never' }).analyzedSubscriptions[0].costPerUse).toBeNull();
    });

    it('a weekly bill used weekly costs one bill per use, and 52 bills a year', () => {
      const result = audit({ cost: 9.5, frequency: 'weekly', usage: 'weekly' });
      expect(result.analyzedSubscriptions[0].costPerUse).toBeCloseTo(9.5, 6);
      expect(result.analyzedSubscriptions[0].recommendation).toBe('keep');
      expect(result.totalYearly).toBe(494);
    });

    it('cost per day is the yearly cost over 365 days', () => {
      expect(audit({ cost: 365, frequency: 'yearly' }).summary.costPerDay).toBe(1);
    });

    // Netflix UK Standard £13.99 and Spotify UK £12.99, read on their own pages 2026-12-24
    it('starts pound users from the UK list price where it is known', () => {
      const cost = Object.fromEntries(
        getDefaultInputs('GBP').subscriptions.map((s) => [s.name, s.cost])
      );
      expect(cost.Netflix).toBe(13.99);
      expect(cost.Spotify).toBe(12.99);
      expect(cost['Amazon Prime']).toBe(95);
    });
});
