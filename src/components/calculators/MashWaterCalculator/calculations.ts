/**
 * Mash Water Calculator Calculations
 * Strike water temperature and sparge volume calculations
 */

import type { MashWaterInputs, MashWaterResults } from './types';
import { tidyNumber } from '../../../lib/tidyNumber';

const LB_PER_KG = 2.20462;
const GAL_PER_LITER = 0.264172;

/**
 * Calculate strike water temperature
 * Formula: Strike Temp = ((R × (T2 - T1)) / R) + T2
 * Where R = ratio of water to grain (qt/lb), T1 = grain temp, T2 = target mash temp
 * Simplified: Strike = (0.2 / R) × (T2 - T1) + T2
 * The 0.2 is the thermal mass ratio of grain to water
 */
function calculateStrikeTemp(
  targetMashTemp: number,
  grainTemp: number,
  mashThickness: number
): number {
  // Strike water temp formula
  // The constant 0.2 represents grain's thermal mass relative to water
  const strikeTemp = (0.2 / mashThickness) * (targetMashTemp - grainTemp) + targetMashTemp;
  return strikeTemp;
}

/**
 * Convert temperature between F and C
 */
function convertTemp(
  temp: number,
  from: 'fahrenheit' | 'celsius',
  to: 'fahrenheit' | 'celsius'
): number {
  if (from === to) return temp;
  if (from === 'fahrenheit') return ((temp - 32) * 5) / 9;
  return (temp * 9) / 5 + 32;
}

/** The same brew in other units: 10 lb gives 4.536 kg, and the way back gives 10. */
export function convertMashUnits(
  inputs: MashWaterInputs,
  units: Partial<Pick<MashWaterInputs, 'weightUnit' | 'tempUnit' | 'volumeUnit'>>
): MashWaterInputs {
  const next = { ...inputs, ...units };
  const tidy = (value: number) => tidyNumber(value, 1e-4);
  if (next.weightUnit !== inputs.weightUnit) {
    const factor = next.weightUnit === 'kg' ? 1 / LB_PER_KG : LB_PER_KG;
    next.grainWeight = tidy(inputs.grainWeight * factor);
  }
  if (next.tempUnit !== inputs.tempUnit) {
    next.grainTemp = tidy(convertTemp(inputs.grainTemp, inputs.tempUnit, next.tempUnit));
    next.targetMashTemp = tidy(convertTemp(inputs.targetMashTemp, inputs.tempUnit, next.tempUnit));
  }
  if (next.volumeUnit !== inputs.volumeUnit) {
    const factor = next.volumeUnit === 'liters' ? 1 / GAL_PER_LITER : GAL_PER_LITER;
    next.preboilVolume = tidy(inputs.preboilVolume * factor);
    next.evaporationRate = tidy(inputs.evaporationRate * factor);
    next.equipmentLoss = tidy(inputs.equipmentLoss * factor);
  }
  return next;
}

/** What to ask for when the boxes cannot give a mash, or null. */
export function findMashProblem(
  inputs: MashWaterInputs,
  results: MashWaterResults
): { title: string; text: string } | null {
  if (inputs.grainWeight <= 0) {
    return { title: 'Enter your grain weight', text: 'The water for your mash shows here.' };
  }
  if (inputs.preboilVolume <= 0) {
    return { title: 'Enter your pre-boil volume', text: 'The water for your mash shows here.' };
  }
  if (Number.isNaN(inputs.grainTemp)) {
    return { title: 'Enter your grain temperature', text: 'The water for your mash shows here.' };
  }
  if (results.strikeWaterTemp === null || inputs.targetMashTemp <= inputs.grainTemp) {
    return {
      title: 'Enter your target mash temperature',
      text: 'Check the temperatures: the mash must be warmer than the grain.',
    };
  }
  if (results.strikeWaterTemp > (inputs.tempUnit === 'celsius' ? 100 : 212)) {
    return {
      title: 'This needs water above boiling point',
      text: 'Check the temperatures: lower the target temperature or use a thinner mash.',
    };
  }
  return null;
}

/**
 * Main mash water calculation
 */
export function calculateMashWater(inputs: MashWaterInputs): MashWaterResults {
  // Work in imperial units internally (qt/lb, gallons, Fahrenheit)
  let grainWeight = Math.max(0, inputs.grainWeight);
  let grainTemp = inputs.grainTemp;
  let targetMashTemp = inputs.targetMashTemp;
  const grainAbsorption = inputs.grainAbsorption;
  let equipmentLoss = Math.max(0, inputs.equipmentLoss);
  let evaporationRate = Math.max(0, inputs.evaporationRate);
  let preboilVolume = Math.max(0, inputs.preboilVolume);

  // Convert to imperial if needed
  if (inputs.weightUnit === 'kg') {
    grainWeight = grainWeight * LB_PER_KG;
  }
  if (inputs.tempUnit === 'celsius') {
    grainTemp = convertTemp(grainTemp, 'celsius', 'fahrenheit');
    targetMashTemp = convertTemp(targetMashTemp, 'celsius', 'fahrenheit');
  }
  if (inputs.volumeUnit === 'liters') {
    equipmentLoss = equipmentLoss * GAL_PER_LITER;
    evaporationRate = evaporationRate * GAL_PER_LITER;
    preboilVolume = preboilVolume * GAL_PER_LITER;
  }

  // Water absorbed by grain
  const waterAbsorbedByGrain = grainWeight * grainAbsorption;

  // Without a sparge all the water goes in the mash, so the volume sets the thickness
  const strikeWaterVolume =
    inputs.spargeType === 'no-sparge'
      ? preboilVolume + waterAbsorbedByGrain + equipmentLoss
      : (grainWeight * inputs.mashThickness) / 4; // quarts to gallons
  const mashThickness =
    inputs.spargeType === 'no-sparge' && grainWeight > 0 && strikeWaterVolume > 0
      ? (strikeWaterVolume * 4) / grainWeight
      : inputs.mashThickness;

  // Calculate strike water temperature
  const strikeWaterTemp = calculateStrikeTemp(targetMashTemp, grainTemp, mashThickness);

  // Total mash volume (approximate - grain displacement)
  // Grain displaces about 0.08 gal/lb
  const grainDisplacement = grainWeight * 0.08;
  const totalMashVolume = strikeWaterVolume + grainDisplacement;

  // First runnings (after draining mash)
  const firstRunningsVolume = strikeWaterVolume - waterAbsorbedByGrain - equipmentLoss;

  // Calculate boil-off
  const boilOff = evaporationRate * (Math.max(0, inputs.boilTime) / 60);

  // Post-boil volume target
  const postBoilVolume = Math.max(0, preboilVolume - boilOff);

  // Sparge water needed
  let spargeWaterVolume = 0;
  let spargeWaterPerBatch = 0;

  if (inputs.spargeType !== 'no-sparge') {
    // Need enough to hit pre-boil target
    spargeWaterVolume = preboilVolume - firstRunningsVolume;
    spargeWaterVolume = Math.max(0, spargeWaterVolume);

    if (inputs.spargeType === 'batch' && inputs.batchSpargeCount > 0) {
      spargeWaterPerBatch = spargeWaterVolume / inputs.batchSpargeCount;
    }
  }

  // Total water needed
  const totalWaterNeeded = strikeWaterVolume + spargeWaterVolume;

  // Convert results back to user's units
  let resultStrikeTemp = strikeWaterTemp;
  let resultStrikeVolume = strikeWaterVolume;
  let resultMashVolume = totalMashVolume;
  let resultAbsorbed = waterAbsorbedByGrain;
  let resultFirstRunnings = Math.max(0, firstRunningsVolume);
  let resultSpargeVolume = spargeWaterVolume;
  let resultSpargePerBatch = spargeWaterPerBatch;
  let resultTotalWater = totalWaterNeeded;
  let resultPostBoil = postBoilVolume;

  if (inputs.tempUnit === 'celsius') {
    resultStrikeTemp = convertTemp(strikeWaterTemp, 'fahrenheit', 'celsius');
  }

  if (inputs.volumeUnit === 'liters') {
    resultStrikeVolume = strikeWaterVolume * 3.78541;
    resultMashVolume = totalMashVolume * 3.78541;
    resultAbsorbed = waterAbsorbedByGrain * 3.78541;
    resultFirstRunnings *= 3.78541;
    resultSpargeVolume = spargeWaterVolume * 3.78541;
    resultSpargePerBatch = spargeWaterPerBatch * 3.78541;
    resultTotalWater = totalWaterNeeded * 3.78541;
    resultPostBoil = postBoilVolume * 3.78541;
  }

  // An empty temperature box is not 0 degrees, and no mash is at 0
  const hasTemps = Number.isFinite(inputs.grainTemp) && inputs.targetMashTemp > 0;

  return {
    strikeWaterTemp: hasTemps ? Math.round(resultStrikeTemp * 10) / 10 : null,
    strikeWaterVolume: Math.round(resultStrikeVolume * 100) / 100,
    totalMashVolume: Math.round(resultMashVolume * 100) / 100,
    waterAbsorbedByGrain: Math.round(resultAbsorbed * 100) / 100,
    firstRunningsVolume: Math.round(resultFirstRunnings * 100) / 100,
    spargeWaterVolume: Math.round(resultSpargeVolume * 100) / 100,
    spargeWaterPerBatch: Math.round(resultSpargePerBatch * 100) / 100,
    totalWaterNeeded: Math.round(resultTotalWater * 100) / 100,
    postBoilVolume: Math.round(resultPostBoil * 100) / 100,
    mashThickness: Math.round(mashThickness * 1000) / 1000,
    tempUnit: inputs.tempUnit === 'celsius' ? '°C' : '°F',
    volumeUnit: inputs.volumeUnit === 'liters' ? 'L' : 'gal',
  };
}

/**
 * Format temperature with unit
 */
export function formatTemp(temp: number, unit: string): string {
  return `${temp}${unit}`;
}

/**
 * Format volume with unit
 */
export function formatVolume(volume: number, unit: string): string {
  return `${volume} ${unit}`;
}
