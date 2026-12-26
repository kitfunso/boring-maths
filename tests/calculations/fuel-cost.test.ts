import { describe, expect, it } from 'vitest';
import { calculateFuelCost } from '../../src/components/calculators/FuelCostCalculator/calculations';
import {
  changeDistanceUnit,
  changeFuelPriceUnit,
  getDefaultInputs,
} from '../../src/components/calculators/FuelCostCalculator/types';

const cost = (inputs: Parameters<typeof calculateFuelCost>[0]) =>
  calculateFuelCost(inputs).totalCost;

describe('FuelCostCalculator', () => {
  it.each([
    ['GBP', 8.41], // 50 / 40 UK gallons x 4.54609 x 1.48
    ['USD', 5.83], // 50 / 30 US gallons x 3.50
    ['EUR', 9.69], // 80 km x 7 / 100 x 1.73
  ] as const)('%s default trip costs %d', (currency, expected) => {
    expect(cost(getDefaultInputs(currency))).toBe(expected);
  });

  it.each([
    ['GBP', 'km', 7.06],
    ['USD', 'km', 7.84],
    ['EUR', 'miles', 40.35],
  ] as const)('%s: the switch to %s converts the car to %d', (currency, unit, efficiency) => {
    const start = getDefaultInputs(currency);
    const switched = changeDistanceUnit(start, unit);

    expect(switched.efficiency).toBeCloseTo(efficiency, 2);
    expect(Math.abs(cost(switched) - cost(start))).toBeLessThan(0.02);
    expect(changeDistanceUnit(switched, start.distanceUnit).efficiency).toBeCloseTo(
      start.efficiency,
      1
    );
  });

  it.each([
    ['USD', 'pounds-per-litre', 0.925],
    ['GBP', 'pounds-per-litre', 1.48],
    ['GBP', 'per-gallon', 6.73],
    ['EUR', 'per-gallon', 7.86],
  ] as const)('%s: the switch to %s converts the price to %d', (currency, unit, price) => {
    const start = getDefaultInputs(currency);
    const switched = changeFuelPriceUnit(start, unit);

    expect(switched.fuelPrice).toBe(price);
    expect(Math.abs(cost(switched) - cost(start))).toBeLessThan(0.02);
  });

  it('a round trip doubles the distance and the cost', () => {
    const start = getDefaultInputs('USD');
    const result = calculateFuelCost({ ...start, roundTrip: true });
    expect(result.effectiveDistance).toBe(100);
    expect(result.totalCost).toBe(11.67);
  });

  it('keeps tenths of a penny in the cost per mile', () => {
    expect(calculateFuelCost(getDefaultInputs('GBP')).costPerMile).toBe(0.168);
  });

  it.each([
    ['no mpg', { efficiency: 0 }],
    ['negative mpg', { efficiency: -40 }],
    ['empty mpg', { efficiency: NaN }],
    ['no distance', { distance: 0 }],
    ['negative distance', { distance: -50 }],
    ['negative price', { fuelPrice: -3 }],
  ])('%s costs nothing', (_, change) => {
    const result = calculateFuelCost({ ...getDefaultInputs('USD'), ...change });
    expect(result.totalCost).toBe(0);
    expect(result.costPerMile).toBe(0);
    expect(Number.isFinite(result.fuelNeededLitres)).toBe(true);
  });

  it('an empty efficiency stays 0 when the unit changes', () => {
    const empty = { ...getDefaultInputs('GBP'), efficiency: 0 };
    expect(changeDistanceUnit(empty, 'km').efficiency).toBe(0);
  });
});
