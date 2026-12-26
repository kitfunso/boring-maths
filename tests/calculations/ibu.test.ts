import { describe, it, expect } from 'vitest';
import { calculateIBU } from '../../src/components/calculators/IBUCalculator/calculations';
import type { IBUInputs, HopAddition } from '../../src/components/calculators/IBUCalculator/types';

describe('IbuCalculator', () => {
  describe('calculateIBU', () => {
    it('should calculate with valid inputs', () => {
      const hopAdditions: HopAddition[] = [
        {
          id: '1',
          hopName: 'Cascade',
          weight: 1,
          weightUnit: 'oz',
          alphaAcid: 5.5,
          boilTime: 60,
          form: 'pellet',
        },
        {
          id: '2',
          hopName: 'Centennial',
          weight: 1,
          weightUnit: 'oz',
          alphaAcid: 10,
          boilTime: 15,
          form: 'pellet',
        },
      ];

      const inputs: IBUInputs = {
        hopAdditions,
        batchSize: 5,
        batchUnit: 'gallons',
        originalGravity: 1.05,
        formula: 'tinseth',
      };

      const result = calculateIBU(inputs);

      expect(result).toBeDefined();
      expect(result.totalIBU).toBeGreaterThan(0);
      expect(result.ibuByAddition).toHaveLength(2);
    });

    const oneOunce: IBUInputs = {
      hopAdditions: [
        {
          id: '1',
          hopName: 'Cascade',
          weight: 1,
          weightUnit: 'oz',
          alphaAcid: 5.5,
          boilTime: 60,
          form: 'whole',
        },
      ],
      batchSize: 5,
      batchUnit: 'gallons',
      originalGravity: 1.05,
      formula: 'tinseth',
    };

    // 5.5% x utilization x 7490 / 5 gal. Rager 60 min: 18.11 + 13.86 x tanh(1.515) = 30.7%
    it.each([
      ['tinseth', 60, 1.05, 19, 23.1],
      ['rager', 60, 1.05, 25.3, 30.7],
      ['rager', 60, 1.08, 22, 26.7],
      ['rager', 20, 1.05, 8.5, 10.4],
      ['rager', 0, 1.05, 0, 0],
      ['garetz', 60, 1.05, 16.3, 21.1],
      ['garetz', 5, 1.05, 0, 0],
    ] as const)('%s at %d min and OG %d gives %d IBU', (formula, boilTime, og, ibu, util) => {
      const result = calculateIBU({
        ...oneOunce,
        formula,
        originalGravity: og,
        hopAdditions: [{ ...oneOunce.hopAdditions[0], boilTime }],
      });

      expect(result.totalIBU).toBeCloseTo(ibu, 0);
      expect(result.ibuByAddition[0].utilization).toBeCloseTo(util, 0);
    });

    it.each([
      { batchSize: 0 },
      { batchSize: -5 },
      { originalGravity: 0 },
      { originalGravity: 1055 },
    ])('gives a finite, plausible bitterness for %o', (edge) => {
      for (const formula of ['tinseth', 'rager', 'garetz'] as const) {
        const { totalIBU } = calculateIBU({ ...oneOunce, ...edge, formula });

        expect(totalIBU).toBeGreaterThanOrEqual(0);
        expect(totalIBU).toBeLessThan(60);
      }
    });

    it('should produce consistent results', () => {
      const hopAdditions: HopAddition[] = [
        {
          id: '1',
          hopName: 'Cascade',
          weight: 1,
          weightUnit: 'oz',
          alphaAcid: 5.5,
          boilTime: 60,
          form: 'pellet',
        },
      ];

      const inputs: IBUInputs = {
        hopAdditions,
        batchSize: 5,
        batchUnit: 'gallons',
        originalGravity: 1.05,
        formula: 'tinseth',
      };

      const result1 = calculateIBU(inputs);
      const result2 = calculateIBU(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
