import { describe, it, expect } from 'vitest';
import {
  calculateBodyFat,
  convertUnits,
} from '../../src/components/calculators/BodyFatCalculator/calculations';
import {
  getDefaultInputs,
  type BodyFatInputs,
} from '../../src/components/calculators/BodyFatCalculator/types';

const run = (over: Partial<BodyFatInputs>) => calculateBodyFat({ ...getDefaultInputs(), ...over });

describe('calculateBodyFat', () => {
  // Cells of Tables 2 and 3 of the Navy "Guide 4, Body Composition Assessment" (January 2016), in inches:
  // https://dcp.psc.gov/ccmis/pdf_docs/Body%20Composition%20Assessment%20(BCA)%202016.pdf
  it.each([
    ['male', 70, 36, 16, 0, 19],
    ['male', 72, 40, 16, 0, 25],
    ['female', 64, 29.5, 13, 38, 29],
    ['female', 60, 32, 13, 41, 38],
  ] as const)('matches the Navy table for a %s of %d in', (sex, height, waist, neck, hip, pct) => {
    const inches = { heightFeet: 0, heightInches: height, waistInches: waist, neckInches: neck };
    const cm = { heightCm: height * 2.54, waistCm: waist * 2.54, neckCm: neck * 2.54 };
    const imperial = run({ unitSystem: 'imperial', sex, ...inches, hipInches: hip });
    const metric = run({ unitSystem: 'metric', sex, ...cm, hipCm: hip * 2.54 });
    expect(Math.round(imperial.bodyFatPct)).toBe(pct);
    expect(metric.bodyFatPct).toBe(imperial.bodyFatPct);
  });

  it('gives 17.0% for the default man and 27.2% for the same sizes as a woman', () => {
    expect(run({})).toMatchObject({ bodyFatPct: 17, category: 'Fitness' });
    expect(run({ sex: 'female' })).toMatchObject({ bodyFatPct: 27.2, category: 'Average' });
  });

  it('gives 29.7% for a woman of 165 cm in both unit modes', () => {
    const woman = { sex: 'female', heightCm: 165, waistCm: 75, neckCm: 33, hipCm: 100 } as const;
    expect(run(woman).bodyFatPct).toBe(29.7);
    const inches = convertUnits({ ...getDefaultInputs(), ...woman }, 'imperial');
    expect(calculateBodyFat(inches).bodyFatPct).toBe(29.7);
  });

  it.each([
    ['empty waist', { waistCm: 0 }],
    ['waist and neck swapped', { waistCm: 38, neckCm: 85 }],
    ['waist equal to neck', { waistCm: 38 }],
    ['empty height', { heightCm: 0 }],
    ['negative height', { heightCm: -175 }],
    ['not a number', { neckCm: NaN }],
    ['empty hip', { sex: 'female', waistCm: 30, hipCm: 0 }],
  ] as [string, Partial<BodyFatInputs>][])('gives no result for: %s', (_name, over) => {
    expect(run(over)).toMatchObject({ valid: false, bodyFatPct: 0, category: '' });
  });

  it('calls a very lean woman Essential Fat, not Average', () => {
    const r = run({ sex: 'female', waistCm: 60, neckCm: 32, hipCm: 80 });
    expect(r).toMatchObject({ bodyFatPct: 7.8, category: 'Essential Fat' });
  });

  it('keeps the same body when the unit changes', () => {
    const cm = { ...getDefaultInputs(), heightCm: 182.8, waistCm: 100, neckCm: 40, hipCm: 105 };
    const inches = convertUnits(cm, 'imperial');
    expect(inches).toMatchObject({ heightFeet: 6, heightInches: 0, waistInches: 39.4 });
    expect(calculateBodyFat(inches).bodyFatPct).toBeCloseTo(calculateBodyFat(cm).bodyFatPct, 0);
    expect(convertUnits(inches, 'metric')).toMatchObject({ waistCm: 100.1, neckCm: 39.9 });
  });
});
