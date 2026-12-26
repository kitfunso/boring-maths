/**
 * Rent Affordability Calculator - Unit Tests
 */

import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { calculateRentAffordability } from '../../src/components/calculators/RentAffordabilityCalculator/calculations';
import type { RentAffordabilityInputs } from '../../src/components/calculators/RentAffordabilityCalculator/types';

// The figures below are the 2026 ones; rates-2027-*.test.ts covers the switch
beforeAll(() => {
  vi.setSystemTime(new Date('2026-12-24T12:00:00'));
});
afterAll(() => {
  vi.useRealTimers();
});

function makeInputs(overrides: Partial<RentAffordabilityInputs> = {}): RentAffordabilityInputs {
  return {
    currency: 'USD',
    monthlyIncome: 5000,
    incomeType: 'gross',
    existingDebts: 0,
    savingsGoalPercent: 20,
    includeUtilities: false,
    estimatedUtilities: 200,
    ...overrides,
  };
}

// $60,000 a year, single: 43,900 taxable after the 2026 standard deduction (irs.gov: "For single
// taxpayers ... the standard deduction rises to $16,100") pays 1,240 + 3,780, and FICA is 7.65%.
// 60,000 - 5,020 - 4,590 = 50,390 a year, 4,199.17 a month.
const NET_OF_5000 = 4199.17;

describe('RentAffordabilityCalculator', () => {
  describe('30% Rule', () => {
    it('calculates 30% of gross income', () => {
      const result = calculateRentAffordability(makeInputs());
      // 5000 * 0.3 = 1500
      expect(result.maxRent30Percent.maxRent).toBe(1500);
      expect(result.maxRent30Percent.isAffordable).toBe(true);
    });

    it('subtracts utilities when included', () => {
      const result = calculateRentAffordability(
        makeInputs({ includeUtilities: true, estimatedUtilities: 200 })
      );
      // 5000 * 0.3 - 200 = 1300
      expect(result.maxRent30Percent.maxRent).toBe(1300);
    });
  });

  describe('50/30/20 Rule', () => {
    it('calculates needs budget minus debts', () => {
      // needs = 4199.17 * 0.5
      const result = calculateRentAffordability(makeInputs());
      expect(result.maxRent50_30_20.maxRent).toBeCloseTo(NET_OF_5000 / 2, 1);
      expect(result.maxRent50_30_20.isAffordable).toBe(true);
    });

    it('subtracts debts from needs budget', () => {
      const result = calculateRentAffordability(makeInputs({ existingDebts: 500 }));
      expect(result.maxRent50_30_20.maxRent).toBeCloseTo(NET_OF_5000 / 2 - 500, 1);
    });

    it('subtracts utilities from needs budget', () => {
      const result = calculateRentAffordability(
        makeInputs({ includeUtilities: true, estimatedUtilities: 300 })
      );
      expect(result.maxRent50_30_20.maxRent).toBeCloseTo(NET_OF_5000 / 2 - 300, 1);
    });

    it('floors at zero when debts exceed needs', () => {
      const result = calculateRentAffordability(makeInputs({ existingDebts: 2200 }));
      expect(result.maxRent50_30_20.maxRent).toBe(0);
      expect(result.maxRent50_30_20.isAffordable).toBe(false);
    });
  });

  describe('28/36 DTI Rule', () => {
    it('calculates housing at 28% of gross', () => {
      const result = calculateRentAffordability(makeInputs());
      // 5000 * 0.28 = 1400, min(1400, 5000*0.36 - 0) = min(1400, 1800) = 1400
      expect(result.maxRent28_36.maxRent).toBe(1400);
    });

    it('is constrained by total DTI at 36% with debts', () => {
      const result = calculateRentAffordability(makeInputs({ existingDebts: 800 }));
      // housing28 = 5000 * 0.28 = 1400
      // totalDebt36 = 5000 * 0.36 - 800 = 1800 - 800 = 1000
      // min(1400, 1000) = 1000
      expect(result.maxRent28_36.maxRent).toBe(1000);
    });
  });

  describe('Recommendation', () => {
    it('uses the most conservative rule', () => {
      const result = calculateRentAffordability(makeInputs());
      // 30%: 1500, 50/30/20: 2099.59, 28/36: 1400
      // min = 1400
      expect(result.recommendedMax).toBe(1400);
    });

    it('never goes below zero', () => {
      const result = calculateRentAffordability(makeInputs({ existingDebts: 5000 }));
      expect(result.recommendedMax).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Budget Breakdown', () => {
    it('splits net income 50/30/20', () => {
      const result = calculateRentAffordability(makeInputs());
      expect(result.budgetBreakdown.needs).toBeCloseTo(NET_OF_5000 * 0.5, 1);
      expect(result.budgetBreakdown.wants).toBeCloseTo(NET_OF_5000 * 0.3, 1);
      expect(result.budgetBreakdown.savings).toBeCloseTo(NET_OF_5000 * 0.2, 1);
    });
  });

  describe('Net income mode', () => {
    it('treats input as net income directly', () => {
      const result = calculateRentAffordability(
        makeInputs({ monthlyIncome: 3600, incomeType: 'net' })
      );
      // Net = 3600, so needs = 1800, wants = 1080, savings = 720
      expect(result.budgetBreakdown.needs).toBe(1800);
      expect(result.effectiveIncome).toBe(3600);
    });

    it('estimates gross from net for 30% and DTI rules', () => {
      const result = calculateRentAffordability(
        makeInputs({ monthlyIncome: NET_OF_5000, incomeType: 'net' })
      );
      // 30% and 28% of 5000
      expect(result.maxRent30Percent.maxRent).toBeCloseTo(1500, 0);
      expect(result.recommendedMax).toBeCloseTo(1400, 0);
    });

    it('uses UK Income Tax and National Insurance for pounds', () => {
      // 18,000 a year: (18,000 - 12,570) x (20% + 8%) = 1,520.40, so 1,373.30 a month
      const result = calculateRentAffordability(
        makeInputs({ currency: 'GBP', monthlyIncome: 1373.3, incomeType: 'net' })
      );
      expect(result.recommendedMax).toBeCloseTo(1500 * 0.28, 0);
    });

    it.each(['USD', 'GBP', 'EUR'] as const)('%s gross and net entry agree', (currency) => {
      const gross = calculateRentAffordability(makeInputs({ currency, monthlyIncome: 9000 }));
      const net = calculateRentAffordability(
        makeInputs({ currency, monthlyIncome: gross.effectiveIncome, incomeType: 'net' })
      );
      expect(net.recommendedMax).toBeCloseTo(gross.recommendedMax, 0);
    });
  });

  describe('Remaining after rent', () => {
    it('calculates remaining income after rent and debts', () => {
      const result = calculateRentAffordability(makeInputs({ existingDebts: 200 }));
      // 28/36 stays the lowest rule: min(1400, 1800 - 200) = 1400
      expect(result.remainingAfterRent).toBeCloseTo(NET_OF_5000 - 1400 - 200, 1);
    });

    it('names the gap when the savings goal does not fit', () => {
      const result = calculateRentAffordability(
        makeInputs({ monthlyIncome: 3600, incomeType: 'net', savingsGoalPercent: 80 })
      );
      expect(result.savingsAfterRent).toBe(0);
      expect(result.savingsShortfall).toBeCloseTo(2880 - result.remainingAfterRent, 1);
      expect(result.savingsShortfall).toBeGreaterThan(0);
    });
  });

  describe('Currency support', () => {
    it('works with GBP', () => {
      const result = calculateRentAffordability(
        makeInputs({ currency: 'GBP', monthlyIncome: 4000 })
      );
      // 4000 * 0.3 = 1200
      expect(result.maxRent30Percent.maxRent).toBe(1200);
    });

    it('works with EUR', () => {
      const result = calculateRentAffordability(
        makeInputs({ currency: 'EUR', monthlyIncome: 4000 })
      );
      // 4000 * 0.3 = 1200
      expect(result.maxRent30Percent.maxRent).toBe(1200);
    });
  });
});
