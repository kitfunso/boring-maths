/**
 * RentalPropertyRoiCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculateRentalPropertyROI } from '../../src/components/calculators/RentalPropertyROI/calculations';
import { getDefaultInputs } from '../../src/components/calculators/RentalPropertyROI/types';

describe('RentalPropertyRoiCalculator', () => {
  describe('calculateRentalPropertyROI', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateRentalPropertyROI(inputs);

      expect(result.currency).toBe('USD');
      expect(result.totalCashInvestment).toBe(69000);
      expect(result.downPayment).toBe(60000);
      expect(result.closingCosts).toBe(9000);
      expect(result.loanAmount).toBe(240000);
      expect(result.monthlyMortgagePayment).toBe(1597);
      expect(result.annualMortgagePayment).toBe(19161);
      expect(result.grossMonthlyRent).toBe(2000);
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.purchasePrice = 0;

      const result = calculateRentalPropertyROI(inputs);

      expect(result).toBeDefined();
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.purchasePrice = 30000000;

      const result = calculateRentalPropertyROI(inputs);

      expect(result).toBeDefined();
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateRentalPropertyROI(inputs);
      const result2 = calculateRentalPropertyROI(inputs);

      expect(result1).toEqual(result2);
    });

    it('counts stamp duty at the higher rates for a UK let', () => {
      const r = calculateRentalPropertyROI(getDefaultInputs('GBP'));
      // gov.uk higher rates from 1 April 2025: 125,000 x 5% + 100,000 x 7%
      expect(r.stampDuty).toBeCloseTo(13250, -1);
      expect(r.closingCosts).toBeCloseTo(13250 + 2250, -1);
      expect(r.totalCashInvestment).toBeCloseTo(45000 + 15500, -1);
    });

    it('charges no council tax to a UK landlord unless it is typed in', () => {
      const r = calculateRentalPropertyROI(getDefaultInputs('GBP'));
      expect(r.expenseBreakdown[0]).toMatchObject({ category: 'Property Taxes', annual: 0 });
    });

    it('breaks even at the occupancy it names when a manager takes a share', () => {
      const inputs = { ...getDefaultInputs(), monthlyRent: 3000, propertyManagementPercent: 10 };
      const { breakEvenOccupancy } = calculateRentalPropertyROI(inputs);
      const r = calculateRentalPropertyROI({ ...inputs, vacancyRate: 100 - breakEvenOccupancy });
      expect(Math.abs(r.monthlyCashFlow)).toBeLessThanOrEqual(2);
    });

    it('says a property above 100% break-even loses money when always let', () => {
      const r = calculateRentalPropertyROI(getDefaultInputs());
      expect(r.breakEvenOccupancy).toBe(106.1);
      expect(r.insights.join(' ')).toContain('loses money even when it is always let');
    });

    it('adds the loan paid down once in the 5-year return', () => {
      const r = calculateRentalPropertyROI(getDefaultInputs());
      const cash = r.fiveYearProjection.reduce((sum, y) => sum + y.cashFlow, 0);
      const last = r.fiveYearProjection[4];
      // equity gained over the 60,000 down payment is growth plus loan paid down
      expect(last.totalReturn).toBeCloseTo(cash + last.equity - 60000, -1);
    });
  });
});
