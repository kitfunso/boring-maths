import { describe, it, expect } from 'vitest';
import { calculateEVvsGas } from '../../src/components/calculators/EVvsGasCalculator/calculations';
import {
  convertUnits,
  getDefaultInputs,
} from '../../src/components/calculators/EVvsGasCalculator/types';

describe('EV vs Gas calculator', () => {
  it('US default: 12,000 miles at 30 mpg and 3.50 a gallon', () => {
    const result = calculateEVvsGas(getDefaultInputs('USD'));

    expect(result.gasCosts.fuel).toBeCloseTo((12000 / 30) * 3.5 * 5, 6);
    expect(result.gasCosts.total).toBe(55500);
  });

  it.each(['USD', 'GBP'] as const)('%s starts with no purchase incentive', (currency) => {
    const inputs = getDefaultInputs(currency);
    expect(inputs.evTaxCredit).toBe(0);
    expect(calculateEVvsGas(inputs).evCosts.incentives).toBe(0);
    expect(calculateEVvsGas({ ...inputs, evTaxCredit: 7500 }).evCosts.incentives).toBe(-7500);
  });

  it.each([
    ['cheaper to buy, dearer to run', { evPrice: 30000, electricityRate: 1 }, 0],
    ['dearer to buy, dearer to run', { electricityRate: 1 }, -1],
    ['zero efficiency', { gasMpg: 0, evEfficiency: 0 }, null],
    ['zero years', { yearsOwnership: 0 }, null],
    ['negative distance', { annualMiles: -5000 }, null],
    ['very large', { annualMiles: 1e12, evPrice: 1e12 }, null],
  ])('%s gives a finite result', (_, change, breakEven) => {
    const result = calculateEVvsGas({ ...getDefaultInputs('USD'), ...change });

    if (breakEven !== null) expect(result.breakEvenYears).toBe(breakEven);
    const { evCosts, gasCosts, yearlyCostComparison, betterChoice, ...figures } = result;
    expect(['ev', 'gas', 'equal']).toContain(betterChoice);
    for (const row of [evCosts, gasCosts, figures, ...yearlyCostComparison]) {
      for (const value of Object.values(row)) expect(Number.isFinite(value)).toBe(true);
    }
    expect(evCosts.fuel).toBeGreaterThanOrEqual(0);
    expect(gasCosts.fuel).toBeGreaterThanOrEqual(0);
  });

  it('metric inputs are km, km/L and price per litre', () => {
    const result = calculateEVvsGas({
      ...getDefaultInputs('GBP'),
      annualMiles: 12000,
      gasMpg: 15,
      gasPerGallon: 1.45,
      yearsOwnership: 5,
    });

    // 12,000 km / 15 km/L = 800 L x 1.45 = 1,160 a year
    expect(result.gasCosts.fuel).toBeCloseTo(5800, 6);
  });

  it('GBP defaults are metric numbers: 45 UK mpg is about 16 km/L', () => {
    const d = getDefaultInputs('GBP');
    expect([d.useMetric, d.annualMiles, d.gasMpg, d.evEfficiency]).toEqual([true, 12000, 16, 6.4]);
  });

  it.each(['USD', 'GBP', 'EUR'] as const)('%s: the unit switch keeps the fuel cost', (currency) => {
    const start = getDefaultInputs(currency);
    const other = convertUnits(start, !start.useMetric);
    const before = calculateEVvsGas(start);
    const after = calculateEVvsGas(other);

    expect(other.useMetric).toBe(!start.useMetric);
    expect(after.gasCosts.fuel / before.gasCosts.fuel).toBeCloseTo(1, 1.5);
    expect(after.evCosts.fuel / before.evCosts.fuel).toBeCloseTo(1, 1.5);
    const lbs = (r: typeof before, metric: boolean) => r.co2Saved / (metric ? 0.453592 : 1);
    expect(lbs(after, other.useMetric) / lbs(before, start.useMetric)).toBeCloseTo(1, 1.3);
  });
});
