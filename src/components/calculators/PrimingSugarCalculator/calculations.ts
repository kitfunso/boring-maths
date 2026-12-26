/**
 * Priming Sugar Calculator Calculations
 * Based on standard carbonation formulas
 */

import type { PrimingSugarInputs, PrimingSugarResults } from './types';
import { SUGAR_TYPES, RESIDUAL_CO2_TABLE } from './types';

/**
 * Get residual CO2 from temperature
 * Uses linear interpolation between table values
 */
function getResidualCO2(tempF: number): number {
  // Clamp to table range
  const clampedTemp = Math.max(32, Math.min(80, tempF));

  // Find surrounding values
  const lowerTemp = Math.floor(clampedTemp / 2) * 2;
  const upperTemp = lowerTemp + 2;

  const lowerCO2 = RESIDUAL_CO2_TABLE[lowerTemp] || 0.85;
  const upperCO2 = RESIDUAL_CO2_TABLE[upperTemp] || 0.85;

  // Linear interpolation
  const fraction = (clampedTemp - lowerTemp) / 2;
  return lowerCO2 + (upperCO2 - lowerCO2) * fraction;
}

/**
 * Convert temperature to Fahrenheit
 */
function toFahrenheit(temp: number, unit: 'fahrenheit' | 'celsius'): number {
  if (unit === 'celsius') {
    return (temp * 9) / 5 + 32;
  }
  return temp;
}

/**
 * Calculate priming sugar amount
 */
export function calculatePrimingSugar(inputs: PrimingSugarInputs): PrimingSugarResults {
  // Convert to standard units (liters, Fahrenheit)
  let volumeLiters = Math.max(0, inputs.batchVolume);
  if (inputs.volumeUnit === 'gallons') {
    volumeLiters *= 3.78541;
  }

  const tempF = toFahrenheit(inputs.beerTemp, inputs.tempUnit);

  // Get residual CO2 based on beer temperature
  const residualCO2 = getResidualCO2(tempF);

  // Calculate additional CO2 needed
  const addedCO2 = Math.max(0, inputs.targetCO2 - residualCO2);

  // Get sugar factor
  const sugarType = SUGAR_TYPES.find((s) => s.value === inputs.sugarType);
  const gramsPerLiterVol = sugarType?.gramsPerLiterVol || 4.0;

  // Calculate sugar needed (grams)
  // Formula: grams = liters × volumes_needed × grams_per_liter_vol
  const sugarGrams = volumeLiters * addedCO2 * gramsPerLiterVol;

  // A 12 US fl oz bottle holds 0.3549 L
  const gramsPerBottle = 0.3549 * addedCO2 * gramsPerLiterVol;

  // Calculate alternatives
  const sugarAlternatives = SUGAR_TYPES.filter((s) => s.value !== inputs.sugarType)
    .slice(0, 4)
    .map((s) => ({
      name: s.label,
      amount: Math.round(volumeLiters * addedCO2 * s.gramsPerLiterVol * 10) / 10,
      unit: 'g',
    }));

  // Generate warnings
  const warnings: string[] = [];

  const isBottled = inputs.containerType === 'bottle';

  // BYO: "Ordinary beer bottles are designed for use with beers with up to about 3.0 volumes"
  // https://byo.com/?p=10311
  if (isBottled && inputs.targetCO2 > 3.0) {
    warnings.push(
      'Above 3.0 volumes an ordinary beer bottle can burst - use heavy Belgian or champagne bottles'
    );
  }

  if (isBottled && inputs.targetCO2 > 4.0) {
    warnings.push('Very high CO2 - risk of bottle bombs, consider Belgian bottles');
  }

  if (addedCO2 <= 0) {
    warnings.push('Beer already has sufficient CO2 at this temperature');
  }

  if (tempF > 70) {
    warnings.push(
      'Chilling the beer now does not put CO₂ back - keep the warmest temperature here'
    );
  }

  if (inputs.containerType === 'keg') {
    warnings.push('For kegs, consider force carbonating instead of priming');
  }

  return {
    // Always grams, so the amount can be compared with the alternatives; the page adds ounces.
    sugarAmount: Math.round(sugarGrams * 10) / 10,
    sugarUnit: 'g',
    sugarPerBottle: Math.round(gramsPerBottle * 100) / 100,
    bottleUnit: 'g',
    residualCO2: Math.round(residualCO2 * 100) / 100,
    addedCO2: Math.round(addedCO2 * 100) / 100,
    totalCO2: Math.round(inputs.targetCO2 * 100) / 100,
    sugarAlternatives,
    warnings,
  };
}

/**
 * Format CO2 volumes
 */
export function formatCO2(volumes: number): string {
  return `${volumes.toFixed(2)} vol`;
}
