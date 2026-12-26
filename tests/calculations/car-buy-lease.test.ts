/**
 * CarBuyLeaseCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculateCarBuyLease } from '../../src/components/calculators/CarBuyLease/calculations';
import { getDefaultInputs } from '../../src/components/calculators/CarBuyLease/types';

describe('CarBuyLeaseCalculator', () => {
  describe('calculateCarBuyLease', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateCarBuyLease(inputs);

      expect(result.currency).toBe('USD');
      expect(result.buyMonthlyPayment).toBe(622);
      expect(result.buyTotalCost).toBe(40835);
      expect(result.buyResidualValue).toBe(15530);
      expect(result.buyNetCost).toBe(25305);
      // The payment that the user typed: 60 x 400, plus two deposits of 800
      expect(result.leaseMonthlyPayment).toBe(400);
      expect(result.leaseTotalCost).toBe(25600);
      expect(result.leaseExcessMileageFees).toBe(0);
    });

    it('counts the loan still owed when the car goes before the loan ends', () => {
      const result = calculateCarBuyLease({ ...getDefaultInputs(), yearsToOwn: 3 });

      // 24 payments of 622.25 left at 0.575% a month
      expect(result.buyLoanBalance).toBe(13912);
      expect(result.buyNetCost).toBe(result.buyTotalCost - result.buyResidualValue + 13912);
      expect(result.winner).toBe('lease');
      expect(calculateCarBuyLease(getDefaultInputs()).buyLoanBalance).toBe(0);
    });

    it.each([
      // years kept, lease months, deposits paid, excess miles a year over the allowance
      [3, 36, 1, 0],
      [4, 36, 2, 0],
      [6, 36, 2, 0],
      [5, 36, 2, 8000],
      [3, 48, 1, 8000],
    ])(
      '%i years on %i-month leases: %i deposits, %i excess miles',
      (years, term, deposits, over) => {
        const inputs = {
          ...getDefaultInputs(),
          yearsToOwn: years,
          leaseTermMonths: term,
          expectedAnnualMiles: 12000 + over,
        };
        const result = calculateCarBuyLease(inputs);

        const monthly = years * 12 * result.leaseMonthlyPayment;
        expect(result.leaseExcessMileageFees).toBe(years * over * 0.15);
        expect(result.leaseTotalCost).toBe(monthly + deposits * 800 + years * over * 0.15);
      }
    );

    it.each([
      ['deposit above the price', { vehiclePrice: 3000 }, 0, 3000],
      ['negative price', { vehiclePrice: -5000 }, 0, 0],
      ['exact price', { vehiclePrice: 3500 }, 0, 3500],
    ])('never lends below zero: %s', (_, change, payment, paid) => {
      const result = calculateCarBuyLease({ ...getDefaultInputs(), ...change });

      expect(result.buyMonthlyPayment).toBe(payment);
      expect(result.buyTotalCost).toBe(paid);
      expect(result.buyResidualValue).toBeGreaterThanOrEqual(0);
    });

    it.each([
      [5, 36, 12],
      [6, 36, 0],
      [2, 48, 24],
    ])(
      '%i years on %i-month leases leave %i months to pay',
      (yearsToOwn, leaseTermMonths, left) => {
        const inputs = { ...getDefaultInputs(), yearsToOwn, leaseTermMonths };
        expect(calculateCarBuyLease(inputs).leaseMonthsLeft).toBe(left);
      }
    );

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.vehiclePrice = 0;

      const result = calculateCarBuyLease(inputs);

      expect(result).toBeDefined();
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.vehiclePrice = 3500000;

      const result = calculateCarBuyLease(inputs);

      expect(result).toBeDefined();
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateCarBuyLease(inputs);
      const result2 = calculateCarBuyLease(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
