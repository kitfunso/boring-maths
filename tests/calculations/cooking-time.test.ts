/**
 * Cooking Time Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import {
  calculateCookingTime,
  formatResultTime,
  formatTime,
} from '../../src/components/calculators/CookingTimeCalculator/calculations';
import {
  AVAILABLE_METHODS,
  COOKING_DATA,
  DONENESS_MEATS,
} from '../../src/components/calculators/CookingTimeCalculator/types';
import type {
  CookingTimeInputs,
  MeatType,
} from '../../src/components/calculators/CookingTimeCalculator/types';

const MEATS = Object.keys(AVAILABLE_METHODS) as MeatType[];

describe('CookingTimeCalculator', () => {
  describe('calculateCookingTime', () => {
    it('calculates oven time for whole chicken correctly', () => {
      const inputs: CookingTimeInputs = {
        meatType: 'chicken-whole',
        weight: 5,
        weightUnit: 'lbs',
        cookingMethod: 'oven',
        doneness: 'medium',
      };

      const result = calculateCookingTime(inputs);

      // foodsafety.gov roasting chart: 5 to 7 lb take 2 to 2 1/4 hours at 350F
      expect(result.totalMinutes).toBe(120);
      expect(result.temperatureF).toBe(350);
      expect(result.internalTempF).toBe(165);
      expect(result.restingMinutes).toBe(15);
      expect(result.minutesPerPound).toBe(24);
    });

    it('calculates slow cooker time for pork roast', () => {
      const inputs: CookingTimeInputs = {
        meatType: 'pork-roast',
        weight: 4,
        weightUnit: 'lbs',
        cookingMethod: 'slow-cooker',
        doneness: 'medium',
      };

      const result = calculateCookingTime(inputs);

      // Oregon State Extension: "Cover and cook on LOW for 8 to 9 hours or until the pork shreds"
      expect(formatResultTime(result)).toBe('8-10 hr');
      expect(result.temperatureF).toBe(0); // slow cooker has no oven temp
      expect(result.internalTempF).toBe(145);
    });

    it('adjusts time for beef doneness', () => {
      const base: CookingTimeInputs = {
        meatType: 'beef-roast',
        weight: 5,
        weightUnit: 'lbs',
        cookingMethod: 'oven',
        doneness: 'medium',
      };

      const mediumResult = calculateCookingTime(base);

      const rareResult = calculateCookingTime({ ...base, doneness: 'rare' });
      const wellDoneResult = calculateCookingTime({ ...base, doneness: 'well-done' });

      // Rare should take less time than medium
      expect(rareResult.totalMinutes).toBeLessThan(mediumResult.totalMinutes);
      // Well-done should take more time than medium
      expect(wellDoneResult.totalMinutes).toBeGreaterThan(mediumResult.totalMinutes);

      // foodsafety.gov roasting chart: bone-in rib roast, 23 to 25 minutes per lb to 145F
      expect(mediumResult.totalMinutes).toBe(125);

      // Check internal temperatures
      expect(rareResult.internalTempF).toBe(125);
      expect(mediumResult.internalTempF).toBe(145);
      expect(wellDoneResult.internalTempF).toBe(160);
    });

    it('converts kg to lbs correctly', () => {
      const lbsInput: CookingTimeInputs = {
        meatType: 'salmon',
        weight: 2.2,
        weightUnit: 'lbs',
        cookingMethod: 'oven',
        doneness: 'medium',
      };

      const kgInput: CookingTimeInputs = {
        meatType: 'salmon',
        weight: 1,
        weightUnit: 'kg',
        cookingMethod: 'oven',
        doneness: 'medium',
      };

      const lbsResult = calculateCookingTime(lbsInput);
      const kgResult = calculateCookingTime(kgInput);

      // 1 kg = 2.20462 lbs, so results should be very close
      expect(Math.abs(lbsResult.totalMinutes - kgResult.totalMinutes)).toBeLessThanOrEqual(1);
    });

    it('calculates air fryer time for chicken breast', () => {
      const inputs: CookingTimeInputs = {
        meatType: 'chicken-breast',
        weight: 1.5,
        weightUnit: 'lbs',
        cookingMethod: 'air-fryer',
        doneness: 'medium',
      };

      const result = calculateCookingTime(inputs);

      // The time is for one piece, however many cook side by side
      expect(formatResultTime(result)).toBe('15-20 min');
      expect(result.temperatureF).toBe(380);
      expect(result.internalTempF).toBe(165);
      expect(result.restingMinutes).toBe(5);
    });

    it('calculates grill time for lamb chops', () => {
      const inputs: CookingTimeInputs = {
        meatType: 'lamb-chops',
        weight: 2,
        weightUnit: 'lbs',
        cookingMethod: 'grill',
        doneness: 'medium-rare',
      };

      const result = calculateCookingTime(inputs);

      // USDA: chops 1 to 1.5 inches thick, 7 to 11 minutes to 145F; times 0.85 for medium-rare
      expect(result.internalTempF).toBe(135);
      expect(formatResultTime(result)).toBe('6-9 min');
      expect(result.restingMinutes).toBe(5);
    });

    it('handles ham reheating correctly', () => {
      const inputs: CookingTimeInputs = {
        meatType: 'ham',
        weight: 10,
        weightUnit: 'lbs',
        cookingMethod: 'oven',
        doneness: 'medium',
      };

      const result = calculateCookingTime(inputs);

      // USDA FSIS ham chart: 18 min/lb is in the range for whole, half and spiral-cut hams
      expect(result.totalMinutes).toBe(180);
      expect(result.notes.join(' ')).toContain('or to 165°F for any other cooked ham');
      expect(result.internalTempF).toBe(140); // pre-cooked ham
      expect(result.temperatureF).toBe(325);
    });

    it('handles turkey whole correctly', () => {
      const inputs: CookingTimeInputs = {
        meatType: 'turkey-whole',
        weight: 15,
        weightUnit: 'lbs',
        cookingMethod: 'oven',
        doneness: 'medium',
      };

      const result = calculateCookingTime(inputs);

      // USDA roasting timetable at 325F, unstuffed: 14 to 18 lb take 3 3/4 to 4 1/4 hours
      // https://extension.illinois.edu/turkey/traditional-roast-turkey-unstuffed
      expect(result.totalMinutes).toBe(255);
      expect(result.hours).toBe(4.25);
      expect(result.internalTempF).toBe(165);
      expect(result.restingMinutes).toBe(30);
    });

    it('provides method-specific notes', () => {
      const inputs: CookingTimeInputs = {
        meatType: 'beef-roast',
        weight: 5,
        weightUnit: 'lbs',
        cookingMethod: 'oven',
        doneness: 'medium',
      };

      const result = calculateCookingTime(inputs);

      expect(result.notes.length).toBeGreaterThan(0);
    });

    it('returns Celsius conversions', () => {
      const inputs: CookingTimeInputs = {
        meatType: 'chicken-whole',
        weight: 4,
        weightUnit: 'lbs',
        cookingMethod: 'oven',
        doneness: 'medium',
      };

      const result = calculateCookingTime(inputs);

      // 350F = ~177C
      expect(result.temperatureC).toBe(177);
      // 165F = ~74C
      expect(result.internalTempC).toBe(74);
    });

    it('handles very small weights without returning zero', () => {
      const inputs: CookingTimeInputs = {
        meatType: 'salmon',
        weight: 0.25,
        weightUnit: 'lbs',
        cookingMethod: 'air-fryer',
        doneness: 'medium',
      };

      const result = calculateCookingTime(inputs);

      // 0.25 * 14 = 3.5 -> rounds to 4
      expect(result.totalMinutes).toBeGreaterThanOrEqual(1);
    });

    it('calculates oven time for lamb shoulder correctly', () => {
      const inputs: CookingTimeInputs = {
        meatType: 'lamb-shoulder',
        weight: 4,
        weightUnit: 'lbs',
        cookingMethod: 'oven',
        doneness: 'medium',
      };

      const result = calculateCookingTime(inputs);

      // 4 lbs * 28 min/lb = 112 min
      expect(result.totalMinutes).toBe(112);
      expect(result.temperatureF).toBe(325);
      expect(result.internalTempF).toBe(145);
      expect(result.restingMinutes).toBe(20);
    });

    it('calculates slow cooker time for lamb shoulder', () => {
      const inputs: CookingTimeInputs = {
        meatType: 'lamb-shoulder',
        weight: 4,
        weightUnit: 'lbs',
        cookingMethod: 'slow-cooker',
        doneness: 'medium',
      };

      const result = calculateCookingTime(inputs);

      // American Lamb Board, slow cooker shoulder roast: "Low: 8-10 hours"
      expect(formatResultTime(result)).toBe('8-10 hr');
      expect(result.temperatureF).toBe(0);
      expect(result.internalTempF).toBe(145);
    });

    it('adjusts lamb shoulder time and internal temp for doneness', () => {
      const base: CookingTimeInputs = {
        meatType: 'lamb-shoulder',
        weight: 5,
        weightUnit: 'lbs',
        cookingMethod: 'oven',
        doneness: 'medium',
      };

      const mediumResult = calculateCookingTime(base);
      const rareResult = calculateCookingTime({ ...base, doneness: 'rare' });
      const wellDoneResult = calculateCookingTime({ ...base, doneness: 'well-done' });

      expect(rareResult.totalMinutes).toBeLessThan(mediumResult.totalMinutes);
      expect(wellDoneResult.totalMinutes).toBeGreaterThan(mediumResult.totalMinutes);
      expect(rareResult.internalTempF).toBe(125);
      expect(wellDoneResult.internalTempF).toBe(160);
    });

    it('calculates oven time for rack of lamb correctly', () => {
      const inputs: CookingTimeInputs = {
        meatType: 'lamb-rack',
        weight: 1.5,
        weightUnit: 'lbs',
        cookingMethod: 'oven',
        doneness: 'medium-rare',
      };

      const result = calculateCookingTime(inputs);

      // 12 min/lb medium base * 0.85 (medium-rare) = 10.2 -> 10 min/lb, inside the
      // American Lamb Board's 9-12 min/lb med-rare range. 1.5 lbs * 10 = 15 min.
      expect(result.internalTempF).toBe(135);
      expect(result.totalMinutes).toBe(15);
      expect(result.restingMinutes).toBe(5);
    });

    it('calculates grill time for rack of lamb correctly', () => {
      const inputs: CookingTimeInputs = {
        meatType: 'lamb-rack',
        weight: 2,
        weightUnit: 'lbs',
        cookingMethod: 'grill',
        doneness: 'medium',
      };

      const result = calculateCookingTime(inputs);

      // 12 min/lb (medium) * 2 lbs = 24 min
      expect(result.totalMinutes).toBe(24);
      expect(result.temperatureF).toBe(450);
      expect(result.internalTempF).toBe(145);
    });

    it.each([
      ['chicken-whole', '6-8 hr'],
      ['beef-roast', '8-10 hr'],
      ['pork-roast', '8-10 hr'],
      ['lamb-leg', '8-10 hr'],
      ['turkey-breast', '5-8 hr'],
      ['ham', '4-6 hr'],
    ] as const)('gives the hours on LOW for a slow cooker: %s', (meatType, time) => {
      const result = calculateCookingTime({
        meatType,
        weight: 4,
        weightUnit: 'lbs',
        cookingMethod: 'slow-cooker',
        doneness: 'medium',
      });

      expect(formatResultTime(result)).toBe(time);
    });

    // USDA FSIS "Kitchen Companion": one bone-in breast half (6 to 8 oz) needs 30 to 40 minutes at 350 F
    it.each([
      ['chicken-whole', 'oven', 0.375, 90], // the roasting chart starts at 1½ hours
      ['chicken-whole', 'grill', 1, 40],
      ['turkey-breast', 'oven', 0.375, 40],
      ['turkey-breast', 'grill', 1, 40],
    ] as const)(
      'never gives poultry less time than one bone-in breast: %s, %s, %s lb',
      (meatType, cookingMethod, weight, minutes) => {
        const inputs = { meatType, cookingMethod, weight, weightUnit: 'lbs', doneness: 'medium' };

        expect(calculateCookingTime(inputs as CookingTimeInputs).totalMinutes).toBe(minutes);
      }
    );

    it.each([
      ['pork-roast', 0.375, 'lbs', true],
      ['ham', 0.8, 'kg', true],
      ['beef-roast', 2, 'lbs', false],
      ['pork-chops', 0.375, 'lbs', false], // chops have a fixed time
    ] as const)(
      'flags a joint below the USDA charts: %s, %s %s',
      (meatType, weight, unit, small) => {
        const inputs = { meatType, weight, weightUnit: unit, cookingMethod: 'oven' } as const;
        expect(calculateCookingTime({ ...inputs, doneness: 'medium' }).isSmallJoint).toBe(small);
      }
    );

    // USDA FSIS "Ham and Food Safety": "Reheat cooked hams packaged in USDA-inspected plants to 140 F and all others to 165 F."
    it.each(AVAILABLE_METHODS.ham)('names both ham temperatures: %s', (cookingMethod) => {
      const { notes } = calculateCookingTime({
        meatType: 'ham',
        weight: 8,
        weightUnit: 'lbs',
        cookingMethod,
        doneness: 'medium',
      });

      expect(notes).toContain(
        'Reheat to 140°F in its original packing, or to 165°F for any other cooked ham.'
      );
    });

    it.each(['beef-roast', 'lamb-leg', 'lamb-shoulder'] as const)(
      'never offers a rare slow cooker %s',
      (meatType) => {
        const result = calculateCookingTime({
          meatType,
          weight: 3,
          weightUnit: 'lbs',
          cookingMethod: 'slow-cooker',
          doneness: 'rare',
        });

        expect(result.internalTempF).toBe(145);
        expect(result.pullsEarly).toBe(false);
      }
    );

    it.each([
      ['pork-chops', 'grill', '8-12 min'],
      ['chicken-breast', 'grill', '12-16 min'],
      ['chicken-breast', 'oven', '20-30 min'],
      ['salmon', 'grill', '10-12 min'],
    ] as const)('times one and four %s on the %s the same', (meatType, cookingMethod, time) => {
      const forWeight = (weight: number) =>
        formatResultTime(
          calculateCookingTime({
            meatType,
            weight,
            weightUnit: 'lbs',
            cookingMethod,
            doneness: 'medium',
          })
        );

      expect(forWeight(0.5)).toBe(time);
      expect(forWeight(2)).toBe(time);
    });

    it.each([
      [3, 'lbs', 90],
      [1.8, 'kg', 90],
      [7, 'lbs', 135],
      [8, 'lbs', 154],
    ] as const)('roasts a %s %s chicken by the USDA chart', (weight, weightUnit, minutes) => {
      const result = calculateCookingTime({
        meatType: 'chicken-whole',
        weight,
        weightUnit,
        cookingMethod: 'oven',
        doneness: 'medium',
      });

      expect(result.totalMinutes).toBe(minutes);
    });

    it('roasts a 24 lb turkey for 5 hours, and a heavier one for longer', () => {
      const forWeight = (weight: number) =>
        calculateCookingTime({
          meatType: 'turkey-whole',
          weight,
          weightUnit: 'lbs',
          cookingMethod: 'oven',
          doneness: 'medium',
        }).totalMinutes;

      expect(forWeight(24)).toBe(300);
      expect(forWeight(25)).toBeGreaterThan(300);
    });

    it('says where a joint ends when it is pulled early', () => {
      const { notes, pullsEarly } = calculateCookingTime({
        meatType: 'beef-roast',
        weight: 4,
        weightUnit: 'lbs',
        cookingMethod: 'oven',
        doneness: 'medium',
      });

      expect(pullsEarly).toBe(true);
      expect(notes.join(' ')).toContain('Pull at 145F (63C) internal; it ends near 150-155F');
    });
  });

  describe('new lamb cuts data shape', () => {
    it('marks lamb shoulder and rack as doneness meats', () => {
      expect(DONENESS_MEATS).toContain('lamb-shoulder');
      expect(DONENESS_MEATS).toContain('lamb-rack');
    });

    it('only offers oven and grill for rack of lamb (per American Lamb Board guidance)', () => {
      expect(AVAILABLE_METHODS['lamb-rack']).toEqual(['oven', 'grill']);
    });

    it('offers oven, slow-cooker, and grill for lamb shoulder', () => {
      expect(AVAILABLE_METHODS['lamb-shoulder']).toEqual(['oven', 'slow-cooker', 'grill']);
    });
  });

  it.each(MEATS.filter((meat) => AVAILABLE_METHODS[meat].includes('slow-cooker')))(
    'tells the cook to thaw the meat before slow cooking (%s)',
    (meat) => {
      expect(COOKING_DATA[meat]['slow-cooker'].notes.join(' ')).toMatch(/\bthaw\b/i);
    }
  );

  describe('formatTime', () => {
    it('formats minutes under 60', () => {
      expect(formatTime(45)).toBe('45 min');
    });

    it('formats exact hours', () => {
      expect(formatTime(120)).toBe('2 hr');
    });

    it('formats hours and minutes', () => {
      expect(formatTime(100)).toBe('1 hr 40 min');
    });

    it('formats single minute', () => {
      expect(formatTime(1)).toBe('1 min');
    });
  });
});
