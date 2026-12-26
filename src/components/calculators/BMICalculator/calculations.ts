/**
 * BMI Calculator - Calculation Logic
 *
 * BMI = weight (kg) / height (m)^2
 */

import type { BMIInputs, BMIResult, BMICategory, UnitSystem } from './types';
import { BMI_CATEGORIES } from './types';

function round(value: number, decimals: number = 1): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

/**
 * Convert imperial height to cm
 */
function feetInchesToCm(feet: number, inches: number): number {
  const totalInches = feet * 12 + inches;
  return totalInches * 2.54;
}

/**
 * Convert lbs to kg
 */
function lbsToKg(lbs: number): number {
  return lbs * 0.453592;
}

/**
 * Convert kg to lbs
 */
function kgToLbs(kg: number): number {
  return kg / 0.453592;
}

/** Fewer decimals can move a person into another BMI group: whole pounds made 25.0 a 24.8, "Normal". */
const SWITCH_DECIMALS = 3;

export function convertUnits(inputs: BMIInputs, unitSystem: UnitSystem): BMIInputs {
  if (unitSystem === inputs.unitSystem) return inputs;
  if (unitSystem === 'metric') {
    return {
      ...inputs,
      unitSystem,
      heightCm: round(feetInchesToCm(inputs.heightFeet, inputs.heightInches), 2),
      weightKg: round(lbsToKg(inputs.weightLbs), SWITCH_DECIMALS),
    };
  }
  const totalInches = round(inputs.heightCm / 2.54, SWITCH_DECIMALS);
  const heightFeet = Math.floor(totalInches / 12);
  return {
    ...inputs,
    unitSystem,
    heightFeet,
    heightInches: round(totalInches - heightFeet * 12, SWITCH_DECIMALS),
    weightLbs: round(kgToLbs(inputs.weightKg), SWITCH_DECIMALS),
  };
}

/**
 * Get BMI category from value
 */
function getCategory(bmi: number): BMICategory {
  for (const category of BMI_CATEGORIES) {
    if (bmi >= category.min && bmi < category.max) {
      return category;
    }
  }
  return BMI_CATEGORIES[BMI_CATEGORIES.length - 1];
}

/**
 * Calculate BMI and health metrics
 */
export function calculateBMI(inputs: BMIInputs): BMIResult {
  const { unitSystem, heightCm, heightFeet, heightInches, weightKg, weightLbs } = inputs;

  // Convert to metric for calculation
  let heightM: number;
  let weight: number;

  if (unitSystem === 'metric') {
    heightM = heightCm / 100;
    weight = weightKg;
  } else {
    heightM = feetInchesToCm(heightFeet, heightInches) / 100;
    weight = lbsToKg(weightLbs);
  }

  // Outside these limits a number is still being typed, or is in another unit
  if (!(heightM >= 1 && heightM <= 2.5 && weight >= 20 && weight <= 500)) {
    const limits =
      unitSystem === 'metric'
        ? '100 to 250 cm and 20 to 500 kg'
        : '3 ft 4 in to 8 ft 2 in and 45 to 1,100 lbs';
    return {
      message: `Enter your height and weight to see your BMI. This page takes ${limits}.`,
      bmi: 0,
      category: '',
      categoryColor: 'blue',
      healthyWeightRange: { min: 0, max: 0 },
      weightToHealthy: 0,
      isHealthy: false,
    };
  }

  // Get the category from the BMI on screen, or 25 could show as "Normal"
  const bmi = round(weight / (heightM * heightM), 1);
  const category = getCategory(bmi);

  // Calculate healthy weight range (BMI 18.5-24.9)
  const healthyMinKg = 18.5 * heightM * heightM;
  const healthyMaxKg = 24.9 * heightM * heightM;

  // Convert back to user's unit system
  let healthyMin: number;
  let healthyMax: number;
  let weightToHealthy = 0;
  const isNormal = category.name === 'Normal';

  if (unitSystem === 'metric') {
    healthyMin = round(healthyMinKg, 1);
    healthyMax = round(healthyMaxKg, 1);
    if (!isNormal && weight < healthyMinKg) {
      weightToHealthy = round(healthyMinKg - weight, 1);
    } else if (!isNormal && weight > healthyMaxKg) {
      weightToHealthy = round(weight - healthyMaxKg, 1);
    }
  } else {
    healthyMin = round(kgToLbs(healthyMinKg), 1);
    healthyMax = round(kgToLbs(healthyMaxKg), 1);
    if (!isNormal && weight < healthyMinKg) {
      weightToHealthy = round(kgToLbs(healthyMinKg - weight), 1);
    } else if (!isNormal && weight > healthyMaxKg) {
      weightToHealthy = round(kgToLbs(weight - healthyMaxKg), 1);
    }
  }

  return {
    message: null,
    bmi,
    category: category.name,
    categoryColor: category.color,
    healthyWeightRange: { min: healthyMin, max: healthyMax },
    weightToHealthy,
    isHealthy: isNormal,
  };
}
