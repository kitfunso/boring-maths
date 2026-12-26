/**
 * Macro Calculator Types
 *
 * Calculate daily macronutrient needs based on body metrics and goals.
 */

export type Gender = 'male' | 'female';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
export type Goal = 'lose' | 'maintain' | 'gain';
export type UnitSystem = 'imperial' | 'metric';

export interface MacroCalculatorInputs {
  unitSystem: UnitSystem;
  gender: Gender;
  age: number;
  weight: number; // lbs or kg
  heightFeet: number; // feet (imperial) or cm (metric)
  heightInches: number; // inches (imperial only)
  activityLevel: ActivityLevel;
  goal: Goal;
  proteinRatio: number; // grams per lb/kg of body weight
}

export interface MacroCalculatorResult {
  bmr: number;
  tdee: number;
  targetCalories: number;
  protein: number; // grams
  carbs: number; // grams
  fat: number; // grams
  proteinCalories: number;
  carbsCalories: number;
  fatCalories: number;
  proteinPercent: number;
  carbsPercent: number;
  fatPercent: number;
  note: string | null; // Why the targets are not the plain sum
}

export const activityMultipliers: Record<ActivityLevel, number> = {
  sedentary: 1.2, // Little or no exercise
  light: 1.375, // Light exercise 1-3 days/week
  moderate: 1.55, // Moderate exercise 3-5 days/week
  active: 1.725, // Heavy exercise 6-7 days/week
  very_active: 1.9, // Very heavy exercise, physical job
};

export const activityLabels: Record<ActivityLevel, string> = {
  sedentary: 'Sedentary (little exercise)',
  light: 'Light (1-3 days/week)',
  moderate: 'Moderate (3-5 days/week)',
  active: 'Very Active (6-7 days/week)',
  very_active: 'Extra Active (physical job)',
};

export const goalLabels: Record<Goal, string> = {
  lose: 'Lose Weight',
  maintain: 'Maintain Weight',
  gain: 'Build Muscle',
};

export const goalCalorieAdjustment: Record<Goal, number> = {
  lose: -500, // 500 calorie deficit
  maintain: 0,
  gain: 300, // 300 calorie surplus for lean gains
};

export const MIN_AGE = 15;

/** Limits of the boxes: lb, ft and g/lb, or kg, cm and g/kg. */
export const BODY_LIMITS = {
  imperial: {
    weight: { min: 50, max: 500 },
    height: { min: 3, max: 8 },
    protein: { min: 0.5, max: 2 },
  },
  metric: {
    weight: { min: 23, max: 227 },
    height: { min: 100, max: 250 },
    protein: { min: 1, max: 4.4 },
  },
} as const;

export function getDefaultInputs(): MacroCalculatorInputs {
  return {
    unitSystem: 'imperial',
    gender: 'male',
    age: 30,
    weight: 180,
    heightFeet: 5,
    heightInches: 10,
    activityLevel: 'moderate',
    goal: 'maintain',
    proteinRatio: 0.8, // 0.8g per lb of bodyweight
  };
}
