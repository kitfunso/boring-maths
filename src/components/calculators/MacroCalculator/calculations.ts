/**
 * Macro Calculator Calculations
 *
 * Calculate BMR, TDEE, and macronutrient targets based on user inputs.
 */

import type { MacroCalculatorInputs, MacroCalculatorResult } from './types';
import { activityMultipliers, BODY_LIMITS, goalCalorieAdjustment, MIN_AGE } from './types';
import { loseWeightNote, loseWeightTarget, restingCalories } from '../../../lib/calorieFloor';

export function calculateMacros(inputs: MacroCalculatorInputs): MacroCalculatorResult {
  const {
    unitSystem,
    gender,
    age,
    weight,
    heightFeet,
    heightInches,
    activityLevel,
    goal,
    proteinRatio,
  } = inputs;

  // Convert to metric for calculations
  let weightKg: number;
  let heightCm: number;

  if (unitSystem === 'imperial') {
    weightKg = weight * 0.453592;
    heightCm = (heightFeet * 12 + heightInches) * 2.54;
  } else {
    weightKg = weight;
    heightCm = heightFeet; // In metric mode, heightFeet stores cm
  }

  const bmr = restingCalories(weightKg, heightCm, age, gender);

  // Calculate TDEE (Total Daily Energy Expenditure)
  const tdee = bmr * activityMultipliers[activityLevel];

  // Adjust calories based on goal
  let targetCalories = 0;
  if (goal === 'lose') targetCalories = loseWeightTarget(tdee, gender, age);
  else if (tdee > 0) targetCalories = tdee + goalCalorieAdjustment[goal];

  // Calculate protein based on body weight
  // proteinRatio is grams per lb (imperial) or grams per kg (metric)
  const protein = targetCalories > 0 ? weight * Math.max(0, proteinRatio) : 0;

  // Protein provides 4 calories per gram
  const proteinCalories = protein * 4;

  // Fat should be 25-35% of calories, we'll use 30% for balanced approach
  // Adjusted based on goal
  let fatPercent: number;
  if (goal === 'lose') {
    fatPercent = 0.25; // Lower fat when cutting
  } else if (goal === 'gain') {
    fatPercent = 0.3; // Moderate fat when bulking
  } else {
    fatPercent = 0.28; // Balanced for maintenance
  }

  const fatCalories = targetCalories * fatPercent;
  const fat = fatCalories / 9; // Fat provides 9 calories per gram

  // Remaining calories go to carbs
  const carbsCalories = targetCalories - proteinCalories - fatCalories;
  const carbs = carbsCalories / 4; // Carbs provide 4 calories per gram

  // Calculate actual percentages
  const percentOfTarget = (calories: number): number =>
    targetCalories > 0 ? (calories / targetCalories) * 100 : 0;

  return {
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    targetCalories: Math.round(targetCalories),
    protein: Math.round(protein),
    carbs: Math.max(0, Math.round(carbs)),
    fat: Math.round(fat),
    proteinCalories: Math.round(proteinCalories),
    carbsCalories: Math.max(0, Math.round(carbsCalories)),
    fatCalories: Math.round(fatCalories),
    proteinPercent: Math.round(percentOfTarget(proteinCalories)),
    carbsPercent: Math.max(0, Math.round(percentOfTarget(carbsCalories))),
    fatPercent: Math.round(percentOfTarget(fatCalories)),
    note:
      carbsCalories < -1
        ? 'Protein and fat alone are above your calorie target. Lower the protein target.'
        : goal === 'lose'
          ? loseWeightNote(tdee, gender, age)
          : null,
  };
}

/** The first body number that is empty or too small to give a real target, or null. */
export function findMissing(inputs: MacroCalculatorInputs): 'age' | 'weight' | 'height' | null {
  const limits = BODY_LIMITS[inputs.unitSystem];
  if (!(inputs.age >= MIN_AGE)) return 'age';
  if (!(inputs.weight >= limits.weight.min)) return 'weight';
  if (!(inputs.heightFeet >= limits.height.min)) return 'height';
  return null;
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(value);
}
