/**
 * LyeCalculator Calculator - Unit Tests
 */

import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import {
  calculateLye,
  getLyeConcentrationWarning,
  getRecipeWarnings,
} from '../../src/components/calculators/LyeCalculator/calculations';
import {
  getDefaultInputs,
  OILS,
  WATER_RATIOS,
} from '../../src/components/calculators/LyeCalculator/types';

describe('LyeCalculator', () => {
  it('does not open the page with burn first aid', () => {
    // The first FAQ answer is also the text under the page title.
    const page = readFileSync('src/pages/calculators/lye-calculator.astro', 'utf8');
    const questions = [...page.matchAll(/question: ['"](.+)['"],/g)].map((match) => match[1]);
    expect(questions[0]).toBe('What is superfat and why is it important?');
    expect(questions).toContain('What do I do if lye touches my skin?');
  });

  describe('calculateLye', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateLye(inputs);

      expect(result.totalOilWeight).toBe(28);
      expect(result.lyeAmount).toBeCloseTo(3.88, 2);
      expect(result.waterAmount).toBeCloseTo(7.75, 2);
      expect(result.totalBatchWeight).toBeCloseTo(39.63, 2);
      expect(result.superfatAmount).toBeCloseTo(1.4, 1);
      expect(result.lyeConcentration).toBeCloseTo(33.3, 1);
    });

    // 1 part lye in 1.5 parts water is 1 / 2.5 = 40%
    it('labels each water ratio with the strength that it gives', () => {
      for (const { value, label } of WATER_RATIOS) {
        const { lyeConcentration } = calculateLye({ ...getDefaultInputs(), waterRatio: value });
        const stated = label.match(/(\d+)% lye/);

        if (stated) expect(Number(stated[1])).toBe(Math.round(lyeConcentration));
      }
    });

    // Codex Stan 210 table 2, mg KOH per g of oil: https://www.fao.org/4/y2774E/y2774e04.htm
    it.each([
      ['pko', 230, 254],
      ['grapeseed', 188, 194],
      ['coconut', 248, 265],
      ['babassu', 245, 256],
      ['palm', 190, 209],
      ['corn', 187, 195],
      ['canola', 182, 193],
      ['soybean', 189, 195],
    ])('has a lye value for %s inside the Codex range', (oil, low, high) => {
      const koh = OILS.find((o) => o.value === oil)!.sapNaOH * 1402.5;

      expect(koh).toBeGreaterThanOrEqual(low);
      expect(koh).toBeLessThanOrEqual(high);
    });

    it.each([
      ['no oils', []],
      ['a cleared weight', [{ id: '1', oil: 'olive', weight: 0 }]],
      ['a negative weight', [{ id: '1', oil: 'olive', weight: -16 }]],
    ])('gives zeros and no advice for %s', (_name, oils) => {
      const result = calculateLye({ ...getDefaultInputs(), oils });

      expect([result.lyeAmount, result.waterAmount, result.lyeConcentration]).toEqual([0, 0, 0]);
      expect(getLyeConcentrationWarning(result.lyeConcentration)).toBeNull();
      expect(getRecipeWarnings(result.oilBreakdown, 5)).toEqual([]);
    });

    it.each([
      ['coconut', [6, 6, 18], 'Coconut oil over 30%'],
      ['olive', [9, 9, 0], '100% Olive oil'],
    ])('adds up two rows of %s before it gives advice', (oil, [first, second, rest], advice) => {
      const { oilBreakdown } = calculateLye({
        ...getDefaultInputs(),
        oils: [
          { id: '1', oil, weight: first },
          { id: '2', oil, weight: second },
          { id: '3', oil: 'sunflower', weight: rest },
        ],
      });

      expect(getRecipeWarnings(oilBreakdown, 5).join()).toContain(advice);
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.superfatPercent = 0;

      const result = calculateLye(inputs);

      expect(result).toBeDefined();
      expect(typeof result.totalOilWeight).toBe('number');
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.waterRatio = 200;

      const result = calculateLye(inputs);

      expect(result).toBeDefined();
      expect(typeof result.totalOilWeight).toBe('number');
      expect(isFinite(result.totalOilWeight)).toBe(true);
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateLye(inputs);
      const result2 = calculateLye(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
