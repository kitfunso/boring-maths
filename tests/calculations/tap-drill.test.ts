/**
 * TapDrill Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculateTapDrill } from '../../src/components/calculators/TapDrillCalculator/calculations';
import {
  IMPERIAL_THREADS,
  METRIC_THREADS,
} from '../../src/components/calculators/TapDrillCalculator/types';
import type {
  TapDrillInputs,
  TapDrillResults,
} from '../../src/components/calculators/TapDrillCalculator/types';

function tapDrill(inputs: TapDrillInputs): TapDrillResults {
  const found = calculateTapDrill(inputs);
  if (!found) throw new Error(`no result for ${inputs.threadSize}`);
  return found;
}

describe('TapDrillCalculator', () => {
  // BS 328 sizes: 0.05 mm steps below 3 mm, 0.1 mm below 14 mm, 0.25 mm from 14 mm
  it.each([
    ['M1.6', '1.25mm'],
    ['M2', '1.6mm'],
    ['M2.5', '2.05mm'],
    ['M5', '4.2mm'],
    ['M12', '10.3mm'],
    ['M16', '14.0mm'],
    ['M18', '15.5mm'],
    ['M20', '17.5mm'],
    ['M24', '21.0mm'],
    ['M30', '26.5mm'],
  ])('names a drill that is made for %s: %s', (threadSize, drill) => {
    const result = tapDrill({ threadType: 'metric', threadSize, threadPercentage: 75 });

    expect(result.closestDrill).toBe(drill);
  });

  it.each([
    ['imperial', '1/4-20', 75],
    ['imperial', '8-32', 69],
    ['imperial', '1-64', 67],
    ['metric', 'M20', 77],
  ] as const)('gives the real thread of the named drill for %s %s: %i percent', (type, size, percent) => {
    const result = tapDrill({ threadType: type, threadSize: size, threadPercentage: 75 });

    expect(result.actualThreadPercentage).toBe(percent);
  });

  it('warns when the hole is smaller than the basic minor diameter', () => {
    const at = (threadPercentage: number) =>
      tapDrill({ threadType: 'imperial', threadSize: '1/4-20', threadPercentage });

    expect(at(75).isHoleTooSmall).toBe(false);
    expect(at(80).isHoleTooSmall).toBe(false);
    expect(at(100).isHoleTooSmall).toBe(true);
  });

  it('gives no warning for any thread at 75%', () => {
    const flagged = [
      ...IMPERIAL_THREADS.map((t) => ['imperial', t.value] as const),
      ...METRIC_THREADS.map((t) => ['metric', t.value] as const),
    ].filter(
      ([threadType, threadSize]) =>
        tapDrill({ threadType, threadSize, threadPercentage: 75 }).isHoleTooSmall
    );

    expect(flagged).toEqual([]);
  });

  describe('calculateTapDrill', () => {
    it('should calculate tap drill for 1/4-20 thread', () => {
      const inputs: TapDrillInputs = {
        threadType: 'imperial',
        threadSize: '1/4-20',
        threadPercentage: 75,
      };

      const result = tapDrill(inputs);

      // Handbook: 0.250 - 0.75 x 1.299/20 = 0.2013" -> #7 drill (0.201")
      expect(result.tapDrillSize).toBeCloseTo(0.2013, 3);
      expect(result.closestDrill).toBe('#7');
      expect(result.majorDiameter).toBeCloseTo(0.25, 2);
    });

    it('should calculate tap drill for metric M6', () => {
      const inputs: TapDrillInputs = {
        threadType: 'metric',
        threadSize: 'M6',
        threadPercentage: 75,
      };

      const result = tapDrill(inputs);

      // Handbook: 6 - 0.75 x 1.299 x 1.0 = 5.03mm -> standard 5.0mm drill
      expect(result.tapDrillSize).toBeCloseTo(5.03, 2);
      expect(result.closestDrill).toBe('5.0mm');
      expect(result.majorDiameter).toBe(6);
    });

    it('should vary drill size with thread percentage', () => {
      const low: TapDrillInputs = {
        threadType: 'imperial',
        threadSize: '1/4-20',
        threadPercentage: 50,
      };

      const high: TapDrillInputs = {
        threadType: 'imperial',
        threadSize: '1/4-20',
        threadPercentage: 90,
      };

      const lowResult = tapDrill(low);
      const highResult = tapDrill(high);

      // Higher thread % needs a smaller hole (smaller drill)
      expect(highResult.tapDrillSize).toBeLessThan(lowResult.tapDrillSize);
    });

    it('should produce consistent results', () => {
      const inputs: TapDrillInputs = {
        threadType: 'imperial',
        threadSize: '1/4-20',
        threadPercentage: 75,
      };

      const result1 = calculateTapDrill(inputs);
      const result2 = calculateTapDrill(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
