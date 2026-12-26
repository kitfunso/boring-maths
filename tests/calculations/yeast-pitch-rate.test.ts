import { describe, it, expect } from 'vitest';
import { calculateYeastPitchRate } from '../../src/components/calculators/YeastPitchRateCalculator/calculations';
import type { YeastPitchRateInputs } from '../../src/components/calculators/YeastPitchRateCalculator/types';

describe('YeastPitchRateCalculator', () => {
  describe('calculateYeastPitchRate', () => {
    it('should calculate with valid inputs', () => {
      const inputs: YeastPitchRateInputs = {
        batchVolume: 5,
        volumeUnit: 'gallons',
        originalGravity: 1.05,
        yeastFormat: 'dry',
        packagesAvailable: 1,
        yeastAge: 0,
        cellsPerPackage: 200,
        starterVolume: 0,
        useStarter: false,
        starterType: 'simple',
        beerType: 'ale',
      };

      const result = calculateYeastPitchRate(inputs);

      expect(result).toBeDefined();
      expect(result.cellsNeeded).toBeGreaterThan(0);
      expect(result.pitchRate).toBeGreaterThan(0);
    });

    const onePack: YeastPitchRateInputs = {
      batchVolume: 5,
      volumeUnit: 'gallons',
      originalGravity: 1.05,
      yeastFormat: 'liquid',
      packagesAvailable: 1,
      yeastAge: 0,
      cellsPerPackage: 100,
      starterVolume: 1,
      useStarter: false,
      starterType: 'stir-plate',
      beerType: 'ale',
    };

    // Liquid yeast loses 21% per month (0.7% per day), harvested slurry about 50% per month
    it.each([
      ['liquid', 0, 100, 2],
      ['liquid', 30, 79, 3],
      ['liquid', 60, 58, 4],
      ['liquid', 90, 37, 5],
      ['liquid', 180, 0, 0],
      ['slurry', 14, 77, 3],
      ['dry', 365, 96, 2],
    ] as const)('%s yeast of %d days is %d%% alive', (yeastFormat, yeastAge, viability, packs) => {
      const result = calculateYeastPitchRate({ ...onePack, yeastFormat, yeastAge });

      expect(result.viability).toBe(viability);
      expect(result.packagesNeeded).toBe(packs);
    });

    // 100 g extract per liter; Braukaiser: 1.4 B/g stirred, 0.4 B/g not agitated, none above 3.5 B/g
    it.each([
      ['stir-plate', 1, 1, 240],
      ['stir-plate', 1, 2, 380],
      ['stir-plate', 1, 4, 660],
      ['stir-plate', 2, 1, 299], // 2 B/g: 200 + 100 x (2.33 - 1.34)
      ['stir-plate', 4, 1, 400],
      ['shaken', 3, 1, 332], // 3 B/g: the stir plate limit, 300 + 100 x (2.33 - 2.01)
      ['simple', 3, 1, 332],
      ['simple', 1, 1, 140],
      ['shaken', 1, 1, 160],
      ['simple', 0, 1, 0],
    ] as const)(
      'grows a %s starter from %d packs in %d L to %d billion cells',
      (starterType, packagesAvailable, starterVolume, total) => {
        const result = calculateYeastPitchRate({
          ...onePack,
          useStarter: true,
          starterType,
          packagesAvailable,
          starterVolume,
        });

        expect(result.totalCellsWithStarter).toBe(total);
        expect(result.starterCellsProduced).toBeGreaterThanOrEqual(0);
      }
    );

    it.each([
      ['ale', 1.075, 0.75],
      ['ale', 1.076, 1],
      ['lager', 1.095, 2],
    ] as const)('sets the %s target at OG %d to %d', (beerType, originalGravity, target) => {
      const result = calculateYeastPitchRate({ ...onePack, beerType, originalGravity });

      expect(result.targetPitchRate).toBe(target);
    });

    it.each([0, -5])('does not call a batch of %d gallons well pitched', (batchVolume) => {
      const result = calculateYeastPitchRate({ ...onePack, batchVolume });

      expect(result.pitchRate).toBe(0);
      expect(result.isPitchRateAdequate).toBe(false);
      expect(result.warnings).toContain('Enter a batch volume above 0');
    });

    it.each([true, false])(
      'dead yeast gets one warning and no starter advice, starter %s',
      (useStarter) => {
        const result = calculateYeastPitchRate({
          ...onePack,
          beerType: 'lager',
          originalGravity: 1.08,
          yeastAge: 180,
          starterVolume: 0.5,
          useStarter,
        });

        expect(result.warnings).toEqual(['No live cells left. Use fresh yeast.']);
        expect(result.recommendations).toEqual([]);
      }
    );

    it('gives advice for the starter and the beer that you have', () => {
      const shaken = { useStarter: true, starterType: 'shaken', starterVolume: 0.5 } as const;
      expect(calculateYeastPitchRate({ ...onePack, ...shaken }).recommendations).toContain(
        'Use a larger starter or more packages'
      );

      const lager = { batchVolume: 4.5, beerType: 'lager', packagesAvailable: 3 } as const;
      const advice = calculateYeastPitchRate({ ...onePack, ...lager }).recommendations.join();
      expect(advice).toContain('Slightly under target (5%)');
      expect(advice).not.toContain('ales');
    });

    it('should handle different beer types', () => {
      const inputsAle: YeastPitchRateInputs = {
        batchVolume: 5,
        volumeUnit: 'gallons',
        originalGravity: 1.05,
        yeastFormat: 'dry',
        packagesAvailable: 1,
        yeastAge: 0,
        cellsPerPackage: 200,
        starterVolume: 0,
        useStarter: false,
        starterType: 'simple',
        beerType: 'ale',
      };

      const inputsLager: YeastPitchRateInputs = {
        batchVolume: 5,
        volumeUnit: 'gallons',
        originalGravity: 1.05,
        yeastFormat: 'dry',
        packagesAvailable: 2,
        yeastAge: 0,
        cellsPerPackage: 200,
        starterVolume: 0,
        useStarter: false,
        starterType: 'simple',
        beerType: 'lager',
      };

      const resultAle = calculateYeastPitchRate(inputsAle);
      const resultLager = calculateYeastPitchRate(inputsLager);

      expect(resultAle).toBeDefined();
      expect(resultLager).toBeDefined();
      expect(resultLager.cellsNeeded).toBeGreaterThan(resultAle.cellsNeeded);
    });

    it('should produce consistent results', () => {
      const inputs: YeastPitchRateInputs = {
        batchVolume: 5,
        volumeUnit: 'gallons',
        originalGravity: 1.06,
        yeastFormat: 'liquid',
        packagesAvailable: 2,
        yeastAge: 30,
        cellsPerPackage: 100,
        starterVolume: 0,
        useStarter: false,
        starterType: 'simple',
        beerType: 'ale',
      };

      const result1 = calculateYeastPitchRate(inputs);
      const result2 = calculateYeastPitchRate(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
