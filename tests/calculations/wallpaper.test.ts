import { describe, it, expect } from 'vitest';
import calculateWallpaperCalculator from '../../src/components/calculators/WallpaperCalculator/calculations';
import {
  getDefaultInputs,
  type WallpaperCalculatorInputs,
} from '../../src/components/calculators/WallpaperCalculator/types';

const make = (overrides: Partial<WallpaperCalculatorInputs>): WallpaperCalculatorInputs => ({
  ...getDefaultInputs(),
  ...overrides,
});

describe('calculateWallpaperCalculator', () => {
  it('matches the spec worked example: 16m perimeter, 2.4m height, no repeat -> 31 drops, 4/roll, 8 rolls', () => {
    const result = calculateWallpaperCalculator(
      make({
        roomPerimeter: 16,
        wallHeight: 2.4,
        rollLength: 10.05,
        rollWidth: 0.53,
        patternRepeat: 0,
        unit: 'm',
      })
    );
    // 16 / 0.53 = 30.19 -> ceil 31
    expect(result.dropsNeeded).toBe(31);
    // floor(10.05 / 2.4) = floor(4.18) = 4
    expect(result.dropsPerRoll).toBe(4);
    // ceil(31 / 4) = ceil(7.75) = 8
    expect(result.rolls).toBe(8);
    expect(result.rollsWithSpare).toBe(9);
  });

  it('derives perimeter from length + width when perimeter is 0', () => {
    // 4 x 4 room -> perimeter = 2*(4+4) = 16
    const result = calculateWallpaperCalculator(
      make({
        roomPerimeter: 0,
        roomLength: 4,
        roomWidth: 4,
        wallHeight: 2.4,
        rollLength: 10.05,
        rollWidth: 0.53,
        patternRepeat: 0,
        unit: 'm',
      })
    );
    expect(result.perimeterMeters).toBe(16);
    expect(result.dropsNeeded).toBe(31);
    expect(result.rolls).toBe(8);
  });

  it('reduces usable drops per roll when a pattern repeat is added', () => {
    // 2.4 + 0.1 trim = 2.5 -> 4 repeats of 0.64 = 2.56 -> floor(10.05 / 2.56) = 3
    const result = calculateWallpaperCalculator(
      make({
        roomPerimeter: 16,
        wallHeight: 2.4,
        rollLength: 10.05,
        rollWidth: 0.53,
        patternRepeat: 0.64,
        unit: 'm',
      })
    );
    expect(result.effectiveDropLength).toBe(2.56);
    expect(result.dropsPerRoll).toBe(3);
    // ceil(31 / 3) = ceil(10.33) = 11
    expect(result.rolls).toBe(11);
  });

  it('converts feet to metres before computing', () => {
    // perimeter 52.49ft ~ 16m. With 8ft height (2.4384m) and a 33ft x 1.74ft roll (~10.06m x 0.53m).
    const result = calculateWallpaperCalculator(
      make({
        roomPerimeter: 52.49,
        wallHeight: 8,
        rollLength: 33,
        rollWidth: 1.74,
        patternRepeat: 0,
        unit: 'ft',
      })
    );
    // perimeter: 52.49 * 0.3048 = 15.999... -> rounded 16
    expect(result.perimeterMeters).toBe(16);
    // rollWidth 1.74ft = 0.5304m -> 16 / 0.5304 = 30.16 -> ceil 31
    expect(result.dropsNeeded).toBe(31);
    // Screwfix guide: "Working Height=Wall Height +10cm"
    // rollLength 33ft = 10.0584m, 2.4384m + 0.1m trim -> floor(10.0584/2.5384)=floor(3.96)=3
    expect(result.dropsPerRoll).toBe(3);
    expect(result.rolls).toBe(11);
  });

  it.each([
    [2.4, 0, 4], // 4 x 2.5 m = 10.0 m
    [2.5, 0, 3], // 4 x 2.6 m = 10.4 m, longer than the roll
    [2.5, 0.05, 3], // a repeat below 10 cm does not replace the trim
    [2.5, 0.53, 3], // Screwfix example: 2.6 m rounds up to 5 repeats, 2.65 m
    [2.4, 0.25, 4], // exactly 10 repeats, 2.5 m
    [2.72, 0.64, 3], // 5 repeats, 3.2 m
    [2.65, 0.68, 2], // 5 repeats, 3.4 m
    [3.25, 0, 3], // 3 x 3.35 m is the whole roll
  ])(
    'cuts trimmed drops: %s m wall, %s m repeat -> %s a roll',
    (wallHeight, patternRepeat, drops) => {
      expect(calculateWallpaperCalculator(make({ wallHeight, patternRepeat })).dropsPerRoll).toBe(
        drops
      );
    }
  );

  it('flags rollTooShort when one drop is longer than one roll', () => {
    // 5.1 m rounds up to one repeat of 11 m > rollLength 10.05 -> dropsPerRoll 0
    const result = calculateWallpaperCalculator(
      make({
        roomPerimeter: 16,
        wallHeight: 5,
        rollLength: 10.05,
        rollWidth: 0.53,
        patternRepeat: 11,
        unit: 'm',
      })
    );
    expect(result.dropsPerRoll).toBe(0);
    expect(result.rolls).toBe(0);
    expect(result.rollTooShort).toBe(true);
    expect(result.isInvalid).toBe(false);
  });

  it('asks for the roll width instead of answering 0 rolls', () => {
    const result = calculateWallpaperCalculator(make({ roomPerimeter: 16, rollWidth: 0 }));

    expect(result.isInvalid).toBe(true);
  });

  it('is NaN-safe and flags invalid when measurements are missing or non-finite', () => {
    const result = calculateWallpaperCalculator(
      make({
        roomPerimeter: 0,
        roomLength: 0,
        roomWidth: 0,
        wallHeight: Number.NaN,
        unit: 'm',
      })
    );
    expect(result.isInvalid).toBe(true);
    expect(Number.isFinite(result.rolls)).toBe(true);
    expect(result.rolls).toBe(0);
    expect(result.dropsNeeded).toBe(0);
  });
});
