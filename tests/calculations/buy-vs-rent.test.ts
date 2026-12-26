/**
 * BuyVsRentCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import {
  calculateBuyVsRent,
  mainHomeDuty,
} from '../../src/components/calculators/BuyVsRent/calculations';
import {
  getDefaultInputs,
  type BuyVsRentInputs,
} from '../../src/components/calculators/BuyVsRent/types';

describe('BuyVsRentCalculator', () => {
  describe('calculateBuyVsRent', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateBuyVsRent(inputs);

      expect(result.currency).toBe('USD');
      expect(result.downPayment).toBe(80000);
      expect(result.loanAmount).toBe(320000);
      expect(result.monthlyMortgage).toBe(2023);
      expect(result.monthlyOwnershipCost).toBe(2781);
      expect(result.closingCosts).toBe(12000);
      expect(result.initialRent).toBe(2000);
      expect(result.monthlyRentCost).toBe(2017);
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.homePrice = 0;

      const result = calculateBuyVsRent(inputs);

      expect(result).toBeDefined();
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.homePrice = 40000000;

      const result = calculateBuyVsRent(inputs);

      expect(result).toBeDefined();
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateBuyVsRent(inputs);
      const result2 = calculateBuyVsRent(inputs);

      expect(result1).toEqual(result2);
    });

    const usd = (overrides: Partial<BuyVsRentInputs> = {}) =>
      calculateBuyVsRent({ ...getDefaultInputs('USD'), propertyTaxRate: 0.012, ...overrides });

    it('takes the cost of selling off the home equity', () => {
      const r = usd();
      const last = r.yearlyBreakdown[9];
      // 6% of 400,000 x 1.03^10 = 537,567
      expect(last.homeEquity - r.finalComparison.buyingNetWorth).toBeCloseTo(32254, -1);
      expect(r.finalComparison.winner).toBe('rent');
    });

    it('counts no tax saving unless the user asks for it', () => {
      expect(usd().totalCosts.buying.taxSavings).toBe(0);
    });

    it('deducts interest on the first $750,000 of the loan only', () => {
      const r = usd({ homePrice: 2000000, includeTaxBenefits: true });
      const first = r.yearlyBreakdown[0];
      expect(first.taxSavings).toBeCloseTo(first.interestPaid * (750000 / 1600000) * 0.22, -1);
    });

    it('charges the first year the monthly cost that the screen shows', () => {
      const r = usd();
      // 400,000 at 1.2% tax and 1% upkeep; the rise in value comes at the end of the year
      expect(r.yearlyBreakdown[0].propertyTax).toBe(4800);
      expect(r.yearlyBreakdown[0].maintenance).toBe(4000);
      expect(r.yearlyBreakdown[0].totalBuyingCost / 12).toBeCloseTo(r.monthlyOwnershipCost, -1);
      // Own month by month sum: 234,029 against 302,684
      expect(r.finalComparison.difference).toBeCloseTo(-68655, -1);
    });

    it('names no break-even year when renting is ahead at the end', () => {
      const inputs = { homeAppreciation: 0.05, rentIncrease: 0, sellingCostsPercent: 0.02 };
      expect(usd({ ...inputs, stayDuration: 10 }).breakEvenYear).toBe(4);
      const long = usd({ ...inputs, stayDuration: 20 });
      expect(long.finalComparison.winner).toBe('rent');
      expect(long.breakEvenYear).toBeNull();
    });

    it('stops the mortgage payment when the loan is paid', () => {
      const r = usd({ mortgageTerm: 15, stayDuration: 20 });
      expect(r.yearlyBreakdown[14].remainingMortgage).toBe(0);
      expect(r.yearlyBreakdown[15].mortgagePayment).toBe(0);
    });

    it('lets the buyer invest when owning is cheaper than renting', () => {
      const r = usd({ monthlyRent: 3000 });
      const last = r.yearlyBreakdown[9];
      expect(last.buyerInvestmentValue).toBeGreaterThan(60000);
      expect(r.finalComparison.buyingNetWorth).toBeCloseTo(
        last.homeEquity - last.homeValue * 0.06 + last.buyerInvestmentValue,
        -1
      );
    });

    it('has cost rows that add up to the total', () => {
      const { totalOutOfPocket, taxSavings, ...rows } = usd({ includeTaxBenefits: true }).totalCosts
        .buying;
      const sum = Object.values(rows).reduce((a, b) => a + b, 0) - taxSavings;
      expect(Math.abs(sum - totalOutOfPocket)).toBeLessThan(5);
    });

    // gov.uk: 2% from 125,001 and 5% from 250,001; first-time buyers pay 0% to 300,000,
    // 5% to 500,000 and the normal rates above that
    it.each([
      [300000, 5000, 0],
      [500000, 15000, 10000],
      [500001, 15000, 15000],
      [1000000, 43750, 43750],
    ])('a UK home of %i pays %i stamp duty, a first-time buyer %i', (homePrice, duty, first) => {
      const r = calculateBuyVsRent({ ...getDefaultInputs('GBP'), homePrice });
      expect(mainHomeDuty(homePrice, 'first-time')).toBeCloseTo(first, -1);
      expect(r.stampDuty).toBeCloseTo(duty, -1);
      expect(r.closingCosts).toBeCloseTo(homePrice * 0.01 + duty, -1);
    });

    it('starts UK selling costs at 2%, and 6% elsewhere', () => {
      expect(getDefaultInputs('GBP').sellingCostsPercent).toBe(0.02);
      expect(getDefaultInputs('USD').sellingCostsPercent).toBe(0.06);
      // Own month by month sum for 300,000 against 1,500 rent: 232,151 against 133,766
      const r = calculateBuyVsRent(getDefaultInputs('GBP'));
      expect(r.finalComparison.difference).toBeCloseTo(98385, -1);
    });

    it('leaves council tax out for the UK, where tenants pay it too', () => {
      expect(calculateBuyVsRent(getDefaultInputs('GBP')).totalCosts.buying.propertyTax).toBe(0);
    });

    it('charges year 1 tax and maintenance on the price paid', () => {
      const [first] = usd().yearlyBreakdown;
      expect(first.propertyTax).toBe(4800);
      expect(first.maintenance).toBe(4000);
      expect(usd().finalComparison.difference).toBe(-68655);
    });

    it('does not argue for renting when buying wins', () => {
      const r = calculateBuyVsRent(getDefaultInputs('GBP'));
      expect(r.finalComparison.winner).toBe('buy');
      expect(r.recommendation.considerations.join()).not.toContain('make renting');
    });

    it('gives finite figures while the term box is empty', () => {
      expect(Number.isFinite(usd({ mortgageTerm: 0 }).finalComparison.difference)).toBe(true);
    });
  });
});
