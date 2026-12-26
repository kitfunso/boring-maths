/** Singapore CPF Retirement Sum tests. 2026 figures per CPF Board: BRS 110200, FRS 220400 (2x BRS), ERS 440800 (4x BRS since 1 Jan 2025, was 3x before). Projection compounds annually, contribution added at year end. */

import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';
import { calculateCPFRetirementSum } from '../../src/components/calculators/SingaporeCPFRetirementSum/calculations';

beforeAll(() => vi.setSystemTime(new Date('2026-12-24T12:00:00')));
afterAll(() => vi.useRealTimers());

describe('SingaporeCPFRetirementSum', () => {
  describe('calculateCPFRetirementSum', () => {
    it('meets BRS exactly at 110,200 with shortfall to FRS of 110,200', () => {
      const result = calculateCPFRetirementSum({
        currentBalance: 110200,
        currentAge: 40,
        annualContribution: 0,
      });
      expect(result.meetsBRS).toBe(true);
      expect(result.meetsFRS).toBe(false);
      expect(result.shortfallToFRS).toBe(110200);
    });

    it('meets none of the sums at 50,000 and gives correct shortfalls to all three', () => {
      const result = calculateCPFRetirementSum({
        currentBalance: 50000,
        currentAge: 40,
        annualContribution: 0,
      });
      expect(result.meetsBRS).toBe(false);
      expect(result.shortfallToBRS).toBe(60200);
      expect(result.shortfallToFRS).toBe(170400);
      expect(result.shortfallToERS).toBe(390800);
    });

    it('meets all three sums at 500,000', () => {
      const result = calculateCPFRetirementSum({
        currentBalance: 500000,
        currentAge: 40,
        annualContribution: 0,
      });
      expect(result.meetsBRS).toBe(true);
      expect(result.meetsFRS).toBe(true);
      expect(result.meetsERS).toBe(true);
      expect(result.shortfallToERS).toBe(0);
    });

    it('projects age 45, balance 100000, contribution 10000/yr over 10 years to ~275289.16', () => {
      // balance_n = balance_(n-1) * 1.04 + 600 + 10000, run 10 times from 100000. The 600 is CPF's
      // extra 1% on the first 60000 of combined balances.
      const result = calculateCPFRetirementSum({
        currentBalance: 100000,
        currentAge: 45,
        annualContribution: 10000,
      });
      expect(result.yearsToProjection).toBe(10);
      expect(result.projectedBalanceAt55).toBeCloseTo(275289.16, 1);
    });

    // CPF Board: Ordinary Account 2.5%, Special Account 4%, extra 1% on 60000 combined of which at
    // most 20000 Ordinary, paid into Special
    it.each([
      [0, 275289.16], // all Special
      [100, 242557.85], // 100% Ordinary earns the extra on 20000, and that extra earns 4% + 1%
      [50, 261267.55],
    ])('with %d percent in the Ordinary Account projects %d', (ordinarySharePercent, projected) => {
      const result = calculateCPFRetirementSum({
        currentBalance: 100000,
        currentAge: 45,
        annualContribution: 10000,
        ordinarySharePercent,
      });
      expect(result.projectedBalanceAt55).toBeCloseTo(projected, 1);
    });

    it.each([
      [NaN, null, 55],
      [0, null, 55],
      [54.5, 60500, 1], // 50000 x 1.05 + 8000
      [55, null, 0],
    ])('age %d projects %s over %d years', (currentAge, projected, years) => {
      const result = calculateCPFRetirementSum({
        currentBalance: 50000,
        currentAge,
        annualContribution: 8000,
      });
      expect(result.projectedBalanceAt55).toBe(projected);
      expect(result.yearsToProjection).toBe(years);
    });

    it('returns no projection at age 60', () => {
      const result = calculateCPFRetirementSum({
        currentBalance: 300000,
        currentAge: 60,
        annualContribution: 8000,
      });
      expect(result.projectedBalanceAt55).toBeNull();
    });
  });
});
