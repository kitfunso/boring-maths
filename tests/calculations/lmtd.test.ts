/**
 * LmtdCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculateLMTD } from '../../src/components/calculators/LMTDCalculator/calculations';
import { getDefaultInputs } from '../../src/components/calculators/LMTDCalculator/types';

describe('LmtdCalculator', () => {
  it('shows no negative capacity ratio when the hot side heats up', () => {
    const result = calculateLMTD({ ...getDefaultInputs(), hotInlet: 0 });

    expect(result.isValid).toBe(false);
    expect(result.heatCapacityRatio).toBe(0);
  });

  describe('calculateLMTD', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateLMTD(inputs);

      expect(result.lmtd).toBeCloseTo(69.52, 2);
      expect(result.correctedLMTD).toBeCloseTo(69.52, 2);
      expect(result.correctionFactor).toBe(1);
      expect(result.deltaT1).toBe(80);
      expect(result.deltaT2).toBe(60);
      expect(result.effectiveness).toBeCloseTo(0.5, 1);
      expect(result.heatCapacityRatio).toBeCloseTo(1.5, 1);
      // 60 / 69.52; the counter-flow formula gives the same: 3 x ln((1 - 0.5 x 2/3) / (1 - 0.5))
      expect(result.ntu).toBeCloseTo(0.863, 2);
    });

    // F from the closed formulas in the Clarkson University ChE 330 notes (F1-2 and F2-4)
    // and their R = 1 limit in WIT Press HT06032FU1
    it.each([
      ['1 shell, R = 1.5', { coldOutlet: 70, shellPasses: 1 }, 0.91],
      ['1 shell, R = 1', { coldOutlet: 90, shellPasses: 1 }, 0.802],
      ['2 shells, R = 1.5', { coldOutlet: 70, shellPasses: 2 }, 0.979],
      ['2 shells, R = 1', { coldOutlet: 90, shellPasses: 2 }, 0.957],
      ['1 shell and 1 tube pass', { coldOutlet: 90, shellPasses: 1, tubePasses: 1 }, 1],
    ])('corrects shell and tube: %s', (_case, change, factor) => {
      const inputs = { ...getDefaultInputs(), flowArrangement: 'shellAndTube' as const, ...change };

      expect(calculateLMTD(inputs).correctionFactor).toBeCloseTo(factor, 2);
    });

    it('never puts F above 1 or below 0', () => {
      for (const flowArrangement of ['shellAndTube', 'crossflow'] as const) {
        for (const shellPasses of [1, 2, 3, 4]) {
          for (let coldOutlet = 31; coldOutlet < 150; coldOutlet++) {
            const inputs = { ...getDefaultInputs(), flowArrangement, shellPasses, coldOutlet };
            const { correctionFactor } = calculateLMTD(inputs);

            expect(correctionFactor).toBeLessThanOrEqual(1);
            expect(correctionFactor).toBeGreaterThanOrEqual(0);
          }
        }
      }
    });

    const hardDuty = { hotInlet: 100, hotOutlet: 50, coldInlet: 20, coldOutlet: 65 };

    it('says that one shell cannot do a duty that two shells can', () => {
      const shell = { ...getDefaultInputs(), ...hardDuty, flowArrangement: 'shellAndTube' as const };

      const one = calculateLMTD(shell);
      expect(one.isValid).toBe(false);
      expect(one.validationMessage).toContain('use more shell passes');
      expect(calculateLMTD({ ...shell, shellPasses: 2 }).isValid).toBe(true);
    });

    it('gives a number for the same duty in cross-flow', () => {
      const result = calculateLMTD({
        ...getDefaultInputs(),
        ...hardDuty,
        flowArrangement: 'crossflow',
      });

      expect(result.isValid).toBe(true);
      expect(result.correctionFactor).toBeCloseTo(0.8, 1);
    });

    it.each([
      ['a cold outlet above the hot inlet', { coldOutlet: 160 }],
      ['a hot outlet equal to the cold inlet', { hotOutlet: 30 }],
      ['no shell pass', { flowArrangement: 'shellAndTube' as const, shellPasses: 0 }],
    ])('names the fault for %s', (_case, change) => {
      const result = calculateLMTD({ ...getDefaultInputs(), ...change });

      expect(result.isValid).toBe(false);
      expect(result.validationMessage).toMatch(/must be/);
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.hotInlet = 0;

      const result = calculateLMTD(inputs);

      expect(result).toBeDefined();
      expect(typeof result.lmtd).toBe('number');
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.hotInlet = 15000;

      const result = calculateLMTD(inputs);

      expect(result).toBeDefined();
      expect(typeof result.lmtd).toBe('number');
      expect(isFinite(result.lmtd)).toBe(true);
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateLMTD(inputs);
      const result2 = calculateLMTD(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
