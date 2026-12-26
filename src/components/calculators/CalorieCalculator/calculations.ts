/**
 * Calorie/TDEE Calculator - Calculation Logic
 *
 * Uses Mifflin-St Jeor equation (most accurate for modern populations)
 */

import type { CalorieInputs, CalorieResult } from './types';
import { ACTIVITY_LEVELS, GOALS } from './types';
import { loseWeightNote, loseWeightTarget, restingCalories } from '../../../lib/calorieFloor';

/** Height in cm from the boxes of the chosen unit; an empty box counts as 0. */
export const heightInCm = (inputs: CalorieInputs): number =>
  inputs.unitSystem === 'metric'
    ? inputs.heightCm
    : (inputs.heightFeet * 12 + inputs.heightInches) * 2.54;

/**
 * Main calculation function
 */
export function calculateCalories(inputs: CalorieInputs): CalorieResult {
  const { unitSystem, gender, age, weightKg, weightLbs, activityLevel, goal } = inputs;

  // Convert to metric if needed
  const height = heightInCm(inputs);
  const weight = unitSystem === 'metric' ? weightKg : weightLbs * 0.453592;

  // Calculate BMR
  const bmr = Math.round(restingCalories(weight, height, age, gender));

  // Calculate TDEE
  const activityMultiplier =
    ACTIVITY_LEVELS.find((a) => a.value === activityLevel)?.multiplier || 1.55;
  const tdee = Math.round(bmr * activityMultiplier);

  // Apply goal adjustment
  const goalAdjustment = GOALS.find((g) => g.value === goal)?.adjustment || 0;
  const goalCalories =
    goal === 'lose' ? loseWeightTarget(tdee, gender, age) : tdee > 0 ? tdee + goalAdjustment : 0;

  // Calculate macros (simplified ranges)
  // Protein: 0.8-1g per lb bodyweight for active individuals
  const weightInLbs = tdee > 0 ? weight / 0.453592 : 0;
  const protein = {
    min: Math.round(weightInLbs * 0.7),
    max: Math.round(weightInLbs * 1.0),
  };

  // Fat: 25-35% of calories (9 cal/g)
  const fat = {
    min: Math.round((goalCalories * 0.25) / 9),
    max: Math.round((goalCalories * 0.35) / 9),
  };

  // Carbs take what is left, so the three ranges always fit the calorie target
  const carbsLeft = (proteinG: number, fatG: number): number =>
    Math.max(0, Math.round((goalCalories - proteinG * 4 - fatG * 9) / 4));
  const carbs = {
    min: carbsLeft(protein.max, fat.max),
    max: carbsLeft(protein.min, fat.min),
  };

  return {
    bmr,
    tdee,
    goalCalories,
    protein,
    carbs,
    fat,
    note: goal === 'lose' ? loseWeightNote(tdee, gender, age) : null,
  };
}

export function formatNumber(value: number): string {
  return value.toLocaleString('en-US');
}
