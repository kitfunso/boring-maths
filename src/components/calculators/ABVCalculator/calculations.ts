/**
 * ABV Calculator - Calculation Logic
 */

import type { ABVInputs, ABVResult } from './types';

export const MIN_SAMPLE_TEMP_F = 32;

export function calculateABV(inputs: ABVInputs): ABVResult {
  const { temperatureCorrection, measurementTemp, finalMeasurementTemp, calibrationTemp } = inputs;
  let { originalGravity, finalGravity } = inputs;

  // Temperature correction if enabled
  if (temperatureCorrection) {
    originalGravity = correctGravity(originalGravity, measurementTemp, calibrationTemp);
    finalGravity = correctGravity(finalGravity, finalMeasurementTemp, calibrationTemp);
  }

  if (
    !(originalGravity > 1 && originalGravity <= 1.25 && finalGravity >= 0.97) ||
    finalGravity > originalGravity
  ) {
    return {
      valid: false,
      abv: 0,
      usesHighGravity: false,
      abvStandard: 0,
      abvHighGravity: 0,
      abw: 0,
      apparentAttenuation: 0,
      realAttenuation: 0,
      calories: 0,
      caloriesPerServing: 0,
      extractLeft: 0,
      originalPlato: 0,
      finalPlato: 0,
      correctedOriginalGravity: originalGravity,
      correctedFinalGravity: finalGravity,
    };
  }

  // Better above OG 1.080: https://byo.com/articles/calculating-alcohol/
  const abvHighGravity =
    ((76.08 * (originalGravity - finalGravity)) / (1.775 - originalGravity)) *
    (finalGravity / 0.794);

  // Standard ABV formula: (OG - FG) × 131.25
  const abvStandard = (originalGravity - finalGravity) * 131.25;

  const usesHighGravity = originalGravity > 1.08;
  const abv = usesHighGravity ? abvHighGravity : abvStandard;

  // ABW (Alcohol by Weight) = ABV × 0.79336
  const abw = abv * 0.79336;

  // Convert to Plato
  const originalPlato = sgToPlato(originalGravity);
  const finalPlato = sgToPlato(finalGravity);

  // Apparent Attenuation = (OG - FG) / (OG - 1) × 100
  const apparentAttenuation = ((originalGravity - finalGravity) / (originalGravity - 1)) * 100;

  // Real Attenuation (accounts for alcohol being lighter than water)
  // RE = 0.1808 × OE + 0.8192 × AE (where OE = original extract, AE = apparent extract)
  const realExtract = 0.1808 * originalPlato + 0.8192 * finalPlato;
  const realAttenuation = ((originalPlato - realExtract) / originalPlato) * 100;

  // Extract left in the drink, g/L: real extract is grams per 100 g, so times density
  const extractLeft = Math.max(0, realExtract * finalGravity * 10);

  // Kcal per 100 mL = (6.9 × ABW + 4 × (RE - 0.1)) × FG, then × 3.55 for a 12oz (355 mL) serving
  // https://byo.com/articles/counting-calories-carbs/
  const caloriesPer100ml = (6.9 * abw + 4 * Math.max(0, realExtract - 0.1)) * finalGravity;
  const caloriesPerServing = Math.round(caloriesPer100ml * 3.55);
  const calories = Math.round(((caloriesPer100ml * 3.55) / 12) * 100) / 100; // per oz

  return {
    valid: true,
    abv: Math.round(abv * 100) / 100,
    usesHighGravity,
    abvStandard: Math.round(abvStandard * 100) / 100,
    abvHighGravity: Math.round(abvHighGravity * 100) / 100,
    abw: Math.round(abw * 100) / 100,
    apparentAttenuation: Math.round(apparentAttenuation * 10) / 10,
    realAttenuation: Math.round(realAttenuation * 10) / 10,
    calories,
    caloriesPerServing,
    extractLeft: Math.round(extractLeft * 10) / 10,
    originalPlato: Math.round(originalPlato * 10) / 10,
    finalPlato: Math.round(finalPlato * 10) / 10,
    correctedOriginalGravity: originalGravity,
    correctedFinalGravity: finalGravity,
  };
}

// Temperature correction for hydrometer readings
function correctGravity(sg: number, measuredTemp: number, calibrationTemp: number): number {
  // Under freezing means an empty or half-typed box, not a sample
  if (!(measuredTemp >= MIN_SAMPLE_TEMP_F && calibrationTemp >= MIN_SAMPLE_TEMP_F)) return sg;

  // Formula for temperature correction
  const correction =
    0.00130346 -
    0.000134722124 * measuredTemp +
    0.00000204052596 * Math.pow(measuredTemp, 2) -
    0.00000000232820948 * Math.pow(measuredTemp, 3);

  const calibrationCorrection =
    0.00130346 -
    0.000134722124 * calibrationTemp +
    0.00000204052596 * Math.pow(calibrationTemp, 2) -
    0.00000000232820948 * Math.pow(calibrationTemp, 3);

  return sg + (correction - calibrationCorrection);
}

// Convert Specific Gravity to Plato
function sgToPlato(sg: number): number {
  // More accurate conversion formula
  return -1 * 616.868 + 1111.14 * sg - 630.272 * Math.pow(sg, 2) + 135.997 * Math.pow(sg, 3);
}

export function formatPercent(value: number): string {
  return `${value.toFixed(1)}%`;
}

export function formatABV(value: number): string {
  return `${value.toFixed(2)}%`;
}

export function getABVCategory(abv: number): { label: string; color: string } {
  if (abv < 3.5) return { label: 'Session Strength', color: 'text-blue-400' };
  if (abv < 5.5) return { label: 'Standard Strength', color: 'text-green-400' };
  if (abv < 8) return { label: 'Strong', color: 'text-yellow-400' };
  if (abv < 12) return { label: 'Very Strong', color: 'text-orange-400' };
  return { label: 'Wine Strength', color: 'text-red-400' };
}

export function getAttenuationRating(attenuation: number): { label: string; color: string } {
  if (attenuation < 65) return { label: 'Low (sweet finish)', color: 'text-purple-400' };
  if (attenuation < 75) return { label: 'Medium', color: 'text-green-400' };
  if (attenuation < 85) return { label: 'High (dry finish)', color: 'text-yellow-400' };
  return { label: 'Very High (very dry)', color: 'text-orange-400' };
}
