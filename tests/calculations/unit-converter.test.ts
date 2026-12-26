import { describe, it, expect } from 'vitest';
import {
  convert,
  getAllConversions,
} from '../../src/components/calculators/UnitConverter/calculations';
import type { UnitConverterInputs } from '../../src/components/calculators/UnitConverter/types';

describe('UnitConverterCalculator', () => {
  describe('convert', () => {
    it('should convert length units', () => {
      const inputs: UnitConverterInputs = {
        category: 'length',
        value: 1,
        fromUnit: 'm',
        toUnit: 'ft',
      };

      const result = convert(inputs);

      expect(result.value).toBeGreaterThan(3);
      expect(result.value).toBeLessThan(4);
    });

    it('should convert temperature units', () => {
      const inputs: UnitConverterInputs = {
        category: 'temperature',
        value: 0,
        fromUnit: 'c',
        toUnit: 'f',
      };

      const result = convert(inputs);

      expect(result.value).toBe(32);
    });

    it('should produce consistent results', () => {
      const inputs: UnitConverterInputs = {
        category: 'weight',
        value: 100,
        fromUnit: 'kg',
        toUnit: 'lb',
      };

      const result1 = convert(inputs);
      const result2 = convert(inputs);

      expect(result1.value).toBe(result2.value);
    });
  });

  it.each([
    ['length', 1, 'mi', 'ft', '5,280'],
    ['length', 1, 'mi', 'in', '63,360'],
    ['area', 1, 'acre', 'sqft', '43,560'],
    ['area', 1, 'acre', 'sqyd', '4,840'],
    ['volume', 1, 'gal', 'floz', '128'],
    ['volume', 1, 'gal', 'l', '3.7854'],
    ['weight', 1, 'st', 'lb', '14'],
    ['speed', 1, 'knots', 'kph', '1.852'],
    ['weight', 1, 'mg', 'st', '1.5747e-7'],
    ['weight', 1, 'mg', 'lb', '2.2046e-6'],
    ['area', 1, 'sqft', 'sqkm', '9.2903e-8'],
    ['temperature', -459.67, 'f', 'k', '0'],
    ['length', 0, 'mi', 'ft', '0'],
    ['length', -1, 'mi', 'ft', '-5,280'],
  ] as const)('%s: %s %s in %s is %s', (category, value, fromUnit, toUnit, expected) => {
    expect(convert({ category, value, fromUnit, toUnit }).formatted).toBe(expected);
  });

  it('says that the small volumes are US sizes', () => {
    const labels = getAllConversions(1, 'l', 'volume').map((c) => c.label);
    expect(labels.filter((label) => label.endsWith('(US)'))).toHaveLength(5);
  });
});
