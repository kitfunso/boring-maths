import { describe, it, expect } from 'vitest';
import { calculateFIRE } from '../../src/components/calculators/FIRECalculator/calculations';
import {
  getDefaultInputs,
  type FIRECalculatorInputs,
} from '../../src/components/calculators/FIRECalculator/types';

describe('FireCalculator', () => {
  describe('calculateFIRE', () => {
    it('should calculate with valid inputs', () => {
      const inputs: FIRECalculatorInputs = {
        currentAge: 30,
        currentSavings: 50000,
        annualIncome: 96000,
        annualExpenses: 48000,
        monthlySavings: 4000,
        targetRetirementAge: 50,
        desiredRetirementExpenses: 48000,
        expectedReturn: 0.07,
        inflationRate: 0.025,
        safeWithdrawalRate: 0.04,
        riskProfile: 'moderate',
        currency: 'USD',
      };

      const result = calculateFIRE(inputs);

      expect(result).toBeDefined();
      expect(result.fireNumbers.regular).toBeGreaterThan(0);
      expect(result.yearsToFIRE).toBeGreaterThan(0);
      expect(result.ageAtFIRE).toBeGreaterThan(inputs.currentAge);
    });

    it('should produce consistent results', () => {
      const inputs: FIRECalculatorInputs = {
        currentAge: 35,
        currentSavings: 100000,
        annualIncome: 120000,
        annualExpenses: 60000,
        monthlySavings: 5000,
        targetRetirementAge: 55,
        desiredRetirementExpenses: 60000,
        expectedReturn: 0.07,
        inflationRate: 0.025,
        safeWithdrawalRate: 0.04,
        riskProfile: 'moderate',
        currency: 'USD',
      };

      const result1 = calculateFIRE(inputs);
      const result2 = calculateFIRE(inputs);

      expect(result1).toEqual(result2);
    });

    const usd = (overrides: Partial<FIRECalculatorInputs> = {}) =>
      calculateFIRE({ ...getDefaultInputs('USD'), ...overrides });

    it.each(['USD', 'GBP', 'EUR'] as const)('%s Coast FIRE pot reaches the target at 65', (c) => {
      const inputs = getDefaultInputs(c);
      const r = calculateFIRE(inputs);
      const real = r.assumptions.realReturn;
      const grown = r.coastFIREAmount * Math.pow(1 + real, 65 - r.coastFIREAge!);
      // The age is rounded to a whole year, so allow half a year of growth.
      expect(Math.abs(grown / r.totalNeeded - 1)).toBeLessThan(0.025);
    });

    it('Coast FIRE on the defaults is age 50 with about $633,000', () => {
      const r = usd();
      expect(r.coastFIREAge).toBe(50);
      expect(r.coastFIREAmount).toBeGreaterThan(630000);
      expect(r.coastFIREAmount).toBeLessThan(637000);
    });

    it('has no Coast FIRE age from 65 on', () => {
      expect(usd({ currentAge: 65 }).coastFIREAge).toBeNull();
      expect(usd({ currentAge: 70 }).coastFIREAge).toBeNull();
    });

    it('asks for more than the income when the target is out of reach', () => {
      // 1,125,000 less 50,000 grown 5 years, over the 5-year annuity factor 5.40371
      const r = usd({ currentAge: 45, targetRetirementAge: 50 });
      expect(r.savingsRate.requiredMonthlySavings).toBe(16416);
      expect(r.savingsRate.requiredRateForTarget).toBeCloseTo(262.7, 1);
      expect(r.savingsRate.monthlyShortfall).toBe(14916);
    });

    it('moves the target age past the current age', () => {
      const r = usd({ currentAge: 55, targetRetirementAge: 50 });
      expect(r.targetAge).toBe(56);
      expect(r.savingsRate.requiredRateForTarget).toBeGreaterThan(0);
    });

    it('lets growth alone reach the target when nothing is invested', () => {
      const r = usd({ monthlySavings: 0 });
      // ln(1,125,000 / 50,000) / ln(1.07 / 1.03)
      expect(r.yearsToFIRE).toBeCloseTo(81.7, 0);
      expect(r.projections.length).toBeLessThan(120);
    });

    it('says never, with a finite table, when the target is out of reach', () => {
      const r = usd({ currentSavings: 0, monthlySavings: 50 });
      expect(r.yearsToFIRE).toBe(Infinity);
      expect(r.projections).toHaveLength(51);
      expect(r.totalContributions).toBe(0);
    });

    it.each([
      ['no income', { annualIncome: 0 }],
      ['no spending', { desiredRetirementExpenses: 0 }],
      ['no return after inflation', { expectedReturn: 0.03 }],
    ])('gives finite figures with %s', (_name, overrides) => {
      const r = usd(overrides);
      for (const value of [
        r.savingsRate.currentRate,
        r.savingsRate.requiredRateForTarget,
        r.savingsRate.monthlyShortfall,
        r.currentProgress,
        r.totalContributions,
        r.totalGrowth,
      ]) {
        expect(Number.isFinite(value)).toBe(true);
      }
    });
  });
});
