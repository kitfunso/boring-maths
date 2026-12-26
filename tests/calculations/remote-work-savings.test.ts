import { describe, it, expect } from 'vitest';
import { calculateRemoteWorkSavings } from '../../src/components/calculators/RemoteWorkSavingsCalculator/calculations';
import {
  getDefaultInputs,
  type RemoteWorkSavingsInputs,
} from '../../src/components/calculators/RemoteWorkSavingsCalculator/types';

describe('RemoteWorkSavingsCalculator', () => {
  describe('calculateRemoteWorkSavings', () => {
    it('should calculate with valid inputs', () => {
      const inputs: RemoteWorkSavingsInputs = {
        commuteType: 'car',
        commuteDistanceMiles: 20,
        commuteTimeMinutes: 30,
        officeDaysPerWeek: 5,
        weeksPerYear: 50,
        gasPricePerGallon: 3.5,
        vehicleMpg: 25,
        maintenanceCostPerMile: 0.08,
        parkingCostDaily: 10,
        tollsDaily: 0,
        transitCostDaily: 0,
        workLunchCostDaily: 15,
        homeLunchCostDaily: 8,
        workClothesBudgetMonthly: 100,
        dryCleaningMonthly: 50,
        coffeeAtWorkDaily: 5,
        hourlyRate: 35,
        includeEnvironmentalImpact: true,
        currency: 'USD',
      };

      const result = calculateRemoteWorkSavings(inputs);

      expect(result).toBeDefined();
      expect(result.annualSavings).toBeGreaterThan(0);
      expect(result.monthlySavings).toBeGreaterThan(0);
    });

    it('should produce consistent results', () => {
      const inputs: RemoteWorkSavingsInputs = {
        commuteType: 'car',
        commuteDistanceMiles: 30,
        commuteTimeMinutes: 45,
        officeDaysPerWeek: 5,
        weeksPerYear: 50,
        gasPricePerGallon: 4.0,
        vehicleMpg: 30,
        maintenanceCostPerMile: 0.08,
        parkingCostDaily: 15,
        tollsDaily: 0,
        transitCostDaily: 0,
        workLunchCostDaily: 12,
        homeLunchCostDaily: 6,
        workClothesBudgetMonthly: 150,
        dryCleaningMonthly: 75,
        coffeeAtWorkDaily: 4,
        hourlyRate: 40,
        includeEnvironmentalImpact: true,
        currency: 'USD',
      };

      const result1 = calculateRemoteWorkSavings(inputs);
      const result2 = calculateRemoteWorkSavings(inputs);

      expect(result1).toEqual(result2);
    });

    it('USD default commute: 7,200 miles is 5,040 lb of CO2', () => {
      const { environmental } = calculateRemoteWorkSavings(getDefaultInputs('USD'));
      expect(environmental.co2PoundsSavedAnnual).toBeCloseTo(5040, 0);
      expect(environmental.treesEquivalent).toBe(105);
    });

    it.each(['GBP', 'EUR'] as const)('%s uses the UK gallon for CO2', (currency) => {
      const { environmental } = calculateRemoteWorkSavings(getDefaultInputs(currency));
      // 257.14 UK gallons x 1.20095 US gallons x 19.6 lb
      expect(environmental.co2PoundsSavedAnnual).toBeCloseTo(6053, 0);
    });

    it('the fuel defaults outside the US are for a UK gallon', () => {
      // GOV.UK 148.3p and EU Weekly Oil Bulletin 1.732 EUR a litre, 21 December 2026
      const perLitre = (c: 'GBP' | 'EUR') => getDefaultInputs(c).gasPricePerGallon / 4.54609;
      expect(perLitre('GBP')).toBeCloseTo(1.483, 1);
      expect(perLitre('EUR')).toBeCloseTo(1.732, 1);
    });

    it.each([
      'commuteDistanceMiles',
      'gasPricePerGallon',
      'parkingCostDaily',
      'weeksPerYear',
      'commuteTimeMinutes',
      'coffeeAtWorkDaily',
    ] as const)('a negative %s counts as zero', (field) => {
      const inputs = getDefaultInputs('USD');
      expect(calculateRemoteWorkSavings({ ...inputs, [field]: -5 })).toEqual(
        calculateRemoteWorkSavings({ ...inputs, [field]: 0 })
      );
    });

    it('should produce finite outputs when numeric inputs are NaN (cleared fields)', () => {
      const inputs: RemoteWorkSavingsInputs = {
        commuteType: 'car',
        commuteDistanceMiles: NaN,
        commuteTimeMinutes: NaN,
        officeDaysPerWeek: NaN,
        weeksPerYear: NaN,
        gasPricePerGallon: NaN,
        vehicleMpg: NaN,
        maintenanceCostPerMile: NaN,
        parkingCostDaily: NaN,
        tollsDaily: NaN,
        transitCostDaily: NaN,
        workLunchCostDaily: NaN,
        homeLunchCostDaily: NaN,
        workClothesBudgetMonthly: NaN,
        dryCleaningMonthly: NaN,
        coffeeAtWorkDaily: NaN,
        hourlyRate: NaN,
        includeEnvironmentalImpact: true,
        currency: 'USD',
      };

      const result = calculateRemoteWorkSavings(inputs);

      expect(Number.isFinite(result.annualSavings)).toBe(true);
      expect(Number.isFinite(result.monthlySavings)).toBe(true);
      expect(Number.isFinite(result.effectiveRaise)).toBe(true);
      expect(Number.isFinite(result.hoursReclaimed)).toBe(true);
      expect(Number.isFinite(result.savings.totalTransportSavings)).toBe(true);
      expect(Number.isFinite(result.savings.totalLifestyleSavings)).toBe(true);
      expect(Number.isFinite(result.environmental.co2TonsSavedAnnual)).toBe(true);
      expect(Number.isFinite(result.time.valueOfTimeSaved)).toBe(true);
    });
  });
});
