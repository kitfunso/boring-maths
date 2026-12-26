/**
 * ElectricityCost Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import {
  calculateElectricityCost,
  calculateHouseholdCost,
} from '../../src/components/calculators/ElectricityCost/calculations';
import {
  APPLIANCE_PRESETS,
  getDefaultInputs,
  type SelectedAppliance,
} from '../../src/components/calculators/ElectricityCost/types';
import { getDefaultInputs as getEvDefaults } from '../../src/components/calculators/EVvsGasCalculator/types';
import { getDefaultInputs as getChargingDefaults } from '../../src/components/calculators/EVChargingCostCalculator/types';
import { getDefaultInputs as getFuelDefaults } from '../../src/components/calculators/FuelCostCalculator/types';
import { getDefaultInputs as getRemoteWorkDefaults } from '../../src/components/calculators/RemoteWorkSavingsCalculator/types';
import { getDefaultInputs as getRoadTripDefaults } from '../../src/components/calculators/RoadTripCostCalculator/types';
import { getDefaultInputs as getSolarDefaults } from '../../src/components/calculators/SolarCalculator/types';

describe('ElectricityCostCalculator', () => {
  // USD: EIA average for 2026. EUR: Eurostat, first half of 2026. GBP: between the two Ofgem caps
  it.each([
    ['USD', 0.18],
    ['GBP', 0.3],
    ['EUR', 0.28],
  ] as const)('%s tools start from the same electricity rate of %d', (currency, rate) => {
    expect(getDefaultInputs(currency).ratePerKwh).toBe(rate);
    expect(getEvDefaults(currency).electricityRate).toBe(rate);
    expect(getSolarDefaults(currency).electricityRate).toBe(rate);
    if (currency === 'GBP') expect(getChargingDefaults().ratePence).toBe(rate * 100);
  });

  it.each([
    ['USD', 3.5, 3.5],
    ['GBP', 1.48, 6.73],
    ['EUR', 1.73, 7.86],
  ] as const)('%s tools start from the same petrol price', (currency, price, perGallon) => {
    const fuel = getFuelDefaults(currency);
    expect(fuel.fuelPrice / (fuel.fuelPriceUnit === 'pence-per-litre' ? 100 : 1)).toBe(price);
    expect(getEvDefaults(currency).gasPerGallon).toBe(price);
    expect(getRoadTripDefaults(currency).fuelPrice).toBe(price);
    expect(getRemoteWorkDefaults(currency).gasPricePerGallon).toBe(perGallon);
  });

  describe('calculateElectricityCost', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateElectricityCost(inputs);

      // 1000W * 4h/day = 4 kWh/day
      expect(result.kwhPerDay).toBe(4);
      // 4 kWh/day * 30 days = 120 kWh/month
      expect(result.kwhPerMonth).toBe(120);
      // 4 kWh/day * 365 days
      expect(result.kwhPerYear).toBe(1460);
      expect(result.costPerMonth).toBeGreaterThan(0);
      expect(result.costPerYear).toBeGreaterThan(0);
    });

    it.each([
      [31, 197],
      [30, 197],
      [29, 188],
    ])('a 150 W fridge, 24 h, %i days a month, at 0.15 costs %i a year', (days, expected) => {
      const fridge = { name: 'Fridge', watts: 150, hoursPerDay: 24 } as SelectedAppliance;

      expect(calculateHouseholdCost([fridge], days, 0.15, 'USD').totalCostPerYear).toBe(expected);
    });

    it.each([
      [-5, 0],
      [NaN, 0],
      [48, 24],
    ])('%d hours a day counts as %d', (typed, hoursPerDay) => {
      const heater = { name: 'Heater', watts: 1500 } as SelectedAppliance;
      const run = (hours: number) =>
        calculateHouseholdCost([{ ...heater, hoursPerDay: hours }], 30, 0.18, 'USD');

      expect(run(typed)).toEqual(run(hoursPerDay));
    });

    it('the fridge preset lands in the ENERGY STAR range of 290 to 440 kWh a year', () => {
      const { watts, typicalHoursPerDay } = APPLIANCE_PRESETS.find(
        (a) => a.name === 'Refrigerator'
      )!;
      const kwh = (watts / 1000) * typicalHoursPerDay * 365;

      expect(kwh).toBeGreaterThan(290);
      expect(kwh).toBeLessThan(441);
    });

    it('should handle edge case: zero watts', () => {
      const inputs = getDefaultInputs();
      inputs.watts = 0;

      const result = calculateElectricityCost(inputs);

      expect(result.kwhPerDay).toBe(0);
      expect(result.kwhPerMonth).toBe(0);
      expect(result.costPerMonth).toBe(0);
      expect(result.costPerYear).toBe(0);
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.watts = 100000;

      const result = calculateElectricityCost(inputs);

      expect(result.kwhPerDay).toBe(400);
      expect(result.kwhPerMonth).toBeGreaterThan(10000);
      expect(isFinite(result.costPerYear)).toBe(true);
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateElectricityCost(inputs);
      const result2 = calculateElectricityCost(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
