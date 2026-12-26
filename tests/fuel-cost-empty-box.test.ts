import { describe, expect, it } from 'vitest';
import { calculateFuelCost } from '../src/components/calculators/FuelCostCalculator/calculations';
import { getDefaultInputs } from '../src/components/calculators/FuelCostCalculator/types';

describe('fuel cost with no usable efficiency', () => {
  it.each([0, -5])('gives 0, not an infinite or negative cost, at %s mpg', (efficiency) => {
    const result = calculateFuelCost({ ...getDefaultInputs('GBP'), efficiency });
    expect(result.totalCost).toBe(0);
    expect(result.fuelNeededLitres).toBe(0);
    expect(result.costPerMile).toBe(0);
  });
});
