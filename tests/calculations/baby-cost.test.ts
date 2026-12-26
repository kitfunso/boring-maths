/**
 * BabyCostCalculator Calculator - Unit Tests
 */

import { describe, it, expect, afterAll, beforeAll, vi } from 'vitest';
import { calculateBabyCost } from '../../src/components/calculators/BabyCost/calculations';
import { getDefaultInputs } from '../../src/components/calculators/BabyCost/types';

beforeAll(() => vi.setSystemTime(new Date('2026-12-24T12:00:00')));
afterAll(() => vi.useRealTimers());

describe('BabyCostCalculator', () => {
  describe('calculateBabyCost', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateBabyCost(inputs);

      expect(result.currency).toBe('USD');
      expect(result.totalFirstYearCost).toBe(39542);
      expect(result.monthlyAverage).toBe(3295);
      expect(result.childcareCost).toBe(7500);
      expect(result.feedingCost).toBe(1700);
      expect(result.diaperCost).toBe(1050);
      expect(result.healthcareCost).toBe(7500);
      expect(result.gearCost).toBe(4900);
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.childcareMonths = 0;

      const result = calculateBabyCost(inputs);

      expect(result).toBeDefined();
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.childcareMonths = 600;

      const result = calculateBabyCost(inputs);

      expect(result).toBeDefined();
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateBabyCost(inputs);
      const result2 = calculateBabyCost(inputs);

      expect(result1).toEqual(result2);
    });

    it.each([
      // on a $15,000 bill: the deductible first, then the coinsurance on the rest
      [0, 0.2, 3000],
      [2000, 0.2, 4600],
      [5000, 0.2, 7000],
      [15000, 0.2, 15000],
      [20000, 0.2, 15000],
    ])('deductible %i at coinsurance %f makes the delivery cost %i', (deductible, copay, cost) => {
      const result = calculateBabyCost({ ...getDefaultInputs(), deductible, copayPercent: copay });
      const health = result.categories.find((c) => c.name === 'Healthcare');

      expect(health?.breakdown?.[0].cost).toBe(cost);
    });

    it('starts the UK form at statutory maternity pay with nursery after the leave', () => {
      const inputs = getDefaultInputs('GBP');
      const weekly = inputs.primaryEarnerSalary / 52;
      // GOV.UK, read 2026-12-24: 90% for 6 weeks, then £194.32 for the next 33 weeks
      const share = (weekly * 0.9 * 6 + 194.32 * 33) / (weekly * 39);

      expect(inputs.paidLeavePercent).toBeCloseTo(share, 2);
      expect(inputs.maternityLeaveWeeks + (inputs.childcareMonths * 52) / 12).toBe(52);
    });

    it('counts doctor visits when there is no insurance', () => {
      const result = calculateBabyCost({ ...getDefaultInputs(), hasHealthInsurance: false });
      expect(result.healthcareCost).toBe(15500); // 15,000 bill + 500 visits
    });

    it('names the premium in the health line and the leave as pay before tax', () => {
      const { categories } = calculateBabyCost(getDefaultInputs());
      const text = (name: string) => categories.find((c) => c.name === name)?.description;

      expect(text('Healthcare')).toContain('$2,400 premium increase');
      expect(text('Lost Income')).toContain('before tax');
    });

    it('states the nanny saving in money for the months chosen', () => {
      const { savingsOpportunities } = calculateBabyCost({
        ...getDefaultInputs('GBP'),
        childcareType: 'nanny',
        childcareMonths: 6,
      });
      expect(savingsOpportunities[0]).toBe('Daycare could save £8,000 over 6 months vs a nanny');
    });
  });
});
