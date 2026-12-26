import { describe, it, expect } from 'vitest';
import { loseWeightNote, signedGap } from '../../src/lib/calorieFloor';
import { calculateCalories } from '../../src/components/calculators/CalorieCalculator/calculations';
import { getDefaultInputs as calorieDefaults } from '../../src/components/calculators/CalorieCalculator/types';
import { calculateTDEE } from '../../src/components/calculators/TDEECalculator/calculations';
import { getDefaultInputs as tdeeDefaults } from '../../src/components/calculators/TDEECalculator/types';
import { calculateMacros } from '../../src/components/calculators/MacroCalculator/calculations';
import { getDefaultInputs as macroDefaults } from '../../src/components/calculators/MacroCalculator/types';

type Sex = 'male' | 'female';

/** The same sedentary body through the three tools. */
function loseTargets(sex: Sex, age: number, feet: number, inches: number, lbs: number) {
  const height = { heightFeet: feet, heightInches: inches };
  const rest = { unitSystem: 'imperial', activityLevel: 'sedentary', age, ...height } as const;
  const calorie = { ...calorieDefaults(), ...rest, gender: sex, weightLbs: lbs };
  const macro = { ...macroDefaults(), ...rest, gender: sex, weight: lbs };
  return [
    calculateCalories({ ...calorie, goal: 'lose' }).goalCalories,
    calculateTDEE({ ...tdeeDefaults(), ...rest, sex, weightLbs: lbs }).goalCalories.lose,
    calculateMacros({ ...macro, goal: 'lose' }).targetCalories,
  ];
}

describe('weight loss calorie floor', () => {
  it.each([
    ['held at 1,200 for a woman (TDEE 1,464)', 'female', 45, 5, 4, 130, 1200],
    ['held at 1,500 for a man (TDEE 1,845)', 'male', 30, 5, 6, 140, 1500],
    ['never above maintenance (TDEE 995)', 'female', 80, 4, 11, 100, 995],
  ] as [string, Sex, number, number, number, number, number][])(
    'is the same in all three tools: %s',
    (_name, sex, age, feet, inches, lbs, expected) => {
      for (const target of loseTargets(sex, age, feet, inches, lbs)) {
        expect(Math.abs(target - expected)).toBeLessThanOrEqual(1);
      }
    }
  );

  it.each([
    [16, 0, 'Talk to a doctor before you cut calories'],
    [17, 0, 'Talk to a doctor before you cut calories'],
    [18, 500, null],
  ])('shows a user of %s a cut of %s calories in all three tools', (age, cut, note) => {
    const calorie = calculateCalories({ ...calorieDefaults(), age, goal: 'lose' });
    const macro = calculateMacros({ ...macroDefaults(), age, goal: 'lose' });
    const tdee = calculateTDEE({ ...tdeeDefaults(), age });

    expect(calorie.tdee - calorie.goalCalories).toBe(cut);
    expect(macro.tdee - macro.targetCalories).toBe(cut);
    expect(tdee.tdee - tdee.goalCalories.lose).toBe(cut);
    for (const text of [calorie.note, macro.note, tdee.loseNote]) {
      if (note) expect(text).toContain(note);
      else expect(text).toBeNull();
    }
  });

  it('leaves the full 500 deficit alone at the edge of the floor', () => {
    expect(loseWeightNote(1700, 'female', 30)).toBeNull();
    expect(loseWeightNote(1699, 'female', 30)).toContain('1,200');
    expect(loseWeightNote(1500, 'male', 30)).toContain('doctor');
    expect(signedGap(1200, 1464)).toBe('-264');
    expect(signedGap(2933, 2633)).toBe('+300');
  });

  it('does not raise a maintenance target to the floor', () => {
    const small = {
      gender: 'female',
      age: 80,
      heightFeet: 4,
      heightInches: 11,
      weight: 100,
    } as const;
    const inputs = { ...macroDefaults(), ...small, activityLevel: 'sedentary' as const };
    expect(calculateMacros(inputs).targetCalories).toBe(995);
  });

  it('gives macro ranges that fit the calorie target for a heavy person', () => {
    const heavy = {
      age: 30,
      heightFeet: 5,
      heightInches: 9,
      weightLbs: 200,
      goal: 'lose',
    } as const;
    const r = calculateCalories({ ...calorieDefaults(), ...heavy, activityLevel: 'sedentary' });
    const middle = (range: { min: number; max: number }) => (range.min + range.max) / 2;
    const total = middle(r.protein) * 4 + middle(r.carbs) * 4 + middle(r.fat) * 9;
    expect(Math.abs(total - r.goalCalories)).toBeLessThanOrEqual(10);
  });

  it('says so when protein and fat alone pass the target', () => {
    const inputs = { ...macroDefaults(), weight: 300, proteinRatio: 2, goal: 'lose' as const };
    expect(calculateMacros(inputs).note).toContain('Lower the protein target');
  });

  it.each([0, -70, NaN])('gives zeros, never a negative, for a weight of %s', (weight) => {
    const calorie = calculateCalories({ ...calorieDefaults(), weightLbs: weight, goal: 'gain' });
    const macro = calculateMacros({ ...macroDefaults(), weight, goal: 'gain' });
    const tdee = calculateTDEE({ ...tdeeDefaults(), weightKg: weight });
    expect([calorie.goalCalories, calorie.protein.max, calorie.carbs.max]).toEqual([0, 0, 0]);
    expect([macro.targetCalories, macro.protein, macro.carbs, macro.fatPercent]).toEqual([
      0, 0, 0, 0,
    ]);
    expect(tdee.goalCalories).toEqual({ lose: 0, maintain: 0, gain: 0 });
  });
});
