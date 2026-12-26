/** Typed negatives and zeros in the travel and life calculators: no NaN, no Infinity, no negative cost. */

import { describe, it, expect } from 'vitest';
import { calculateBabyCost } from '../../src/components/calculators/BabyCost/calculations';
import { getDefaultInputs as babyDefaults } from '../../src/components/calculators/BabyCost/types';
import { calculateCoffeeSpend } from '../../src/components/calculators/CoffeeSpendCalculator/calculations';
import { getDefaultInputs as coffeeDefaults } from '../../src/components/calculators/CoffeeSpendCalculator/types';
import { calculateCostPerWear } from '../../src/components/calculators/CostPerWearCalculator/calculations';
import { getDefaultInputs as wearDefaults } from '../../src/components/calculators/CostPerWearCalculator/types';
import { calculateMovingCost } from '../../src/components/calculators/MovingCost/calculations';
import { getDefaultInputs as movingDefaults } from '../../src/components/calculators/MovingCost/types';
import { calculatePetCost } from '../../src/components/calculators/PetCost/calculations';
import { getDefaultInputs as petDefaults } from '../../src/components/calculators/PetCost/types';
import { calculateStreamingValue } from '../../src/components/calculators/StreamingValueCalculator/calculations';
import { analyzeSubscriptions } from '../../src/components/calculators/SubscriptionAudit/calculations';
import { createSubscription } from '../../src/components/calculators/SubscriptionAudit/types';
import { calculateVacationBudget } from '../../src/components/calculators/VacationBudget/calculations';
import { getDefaultInputs as vacationDefaults } from '../../src/components/calculators/VacationBudget/types';

/** A comparison may fall below zero. */
const SIGNED = new Set(['savingsVsAlternative', 'difference', 'percentageOff', 'yearlySavings']);

function badNumbers(value: unknown, path = ''): string[] {
  if (typeof value === 'number') {
    const signed = SIGNED.has(path.split('.').pop() ?? '') || /savingsOver\d+Years$/.test(path);
    return !Number.isFinite(value) || (value < 0 && !signed) ? [`${path} = ${value}`] : [];
  }
  if (value === null || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([key, v]) => badNumbers(v, `${path}.${key}`));
}

const streaming = ({ price, hours }: { price: number; hours: number }) =>
  calculateStreamingValue({
    subscriptions: [
      { name: 'A', monthlyPrice: price, hoursWatchedPerMonth: hours, enabled: true },
      { name: 'B', monthlyPrice: 10, hoursWatchedPerMonth: 5, enabled: true },
    ],
  });

const subscriptions = ({ cost, estimate }: { cost: number; estimate: number }) =>
  analyzeSubscriptions({
    currency: 'USD',
    subscriptions: [createSubscription({ id: 'a', cost })],
    estimatedMonthlySpend: estimate,
  });

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const CALCULATORS: [string, (inputs: any) => unknown, object][] = [
  ['moving', calculateMovingCost, movingDefaults()],
  ['vacation', calculateVacationBudget, vacationDefaults()],
  ['baby', calculateBabyCost, babyDefaults()],
  ['pet', calculatePetCost, petDefaults()],
  ['cost per wear', calculateCostPerWear, wearDefaults()],
  ['coffee', calculateCoffeeSpend, coffeeDefaults()],
  ['streaming', streaming, { price: 10, hours: 5 }],
  ['subscriptions', subscriptions, { cost: 10, estimate: 30 }],
];

describe('travel and life calculators at the edges', () => {
  it.each(CALCULATORS)(
    '%s: every number box takes 0, a negative and a huge number',
    (_n, run, d) => {
      const fields = Object.entries(d).filter(([, v]) => typeof v === 'number');
      expect(fields.length).toBeGreaterThan(0);
      for (const [field] of fields) {
        for (const value of [0, -1, -500, 1e9]) {
          expect(badNumbers(run({ ...d, [field]: value })), `${field} ${value}`).toEqual([]);
        }
        // a negative number gives the result of 0, not a discount
        expect(run({ ...d, [field]: -500 }), field).toEqual(run({ ...d, [field]: 0 }));
      }
    }
  );
});
