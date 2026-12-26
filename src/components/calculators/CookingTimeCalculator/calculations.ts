/**
 * Cooking Time Calculator - Calculation Logic
 */

import type {
  CookingMethod,
  CookingTimeInputs,
  CookingTimeResult,
  Doneness,
  MeatType,
} from './types';
import { COOKING_DATA, DONENESS_MEATS, DONENESS_INTERNAL_TEMPS } from './types';

export const LBS_PER_KG = 2.20462;

const DONENESS_TIME_MULTIPLIER: Readonly<Record<Doneness, number>> = {
  rare: 0.75,
  'medium-rare': 0.85,
  medium: 1.0,
  'medium-well': 1.1,
  'well-done': 1.25,
};

/** USDA FSIS time for one bone-in breast half; a bird or a joint of poultry never needs less */
const MIN_POULTRY_MINUTES = 40;
const POULTRY_JOINTS: readonly MeatType[] = ['chicken-whole', 'turkey-breast'];

export function usesDoneness(meatType: MeatType, method: CookingMethod): boolean {
  return DONENESS_MEATS.includes(meatType) && method !== 'slow-cooker';
}

function fToC(f: number): number {
  return Math.round(((f - 32) * 5) / 9);
}

/** Whole birds by the USDA roasting timetable; heavier birds go on at its last rate */
function timetableMinutes(
  timetable: readonly (readonly [number, number])[],
  weightLbs: number
): number {
  const [maxLbs, maxMinutes] = timetable[timetable.length - 1];
  return (
    timetable.find(([upToLbs]) => weightLbs <= upToLbs)?.[1] ?? (weightLbs * maxMinutes) / maxLbs
  );
}

/**
 * Calculate cooking time and temperatures from inputs.
 */
export function calculateCookingTime(inputs: CookingTimeInputs): CookingTimeResult {
  const { meatType, weight, weightUnit, cookingMethod, doneness } = inputs;

  // Convert to pounds for calculation
  const weightLbs = weightUnit === 'kg' ? weight * LBS_PER_KG : weight;

  const data = COOKING_DATA[meatType][cookingMethod];

  // A slow cooker always runs to the safe minimum, so doneness applies to the other methods only
  const hasDoneness = usesDoneness(meatType, cookingMethod);

  // Determine internal temperature
  let internalTempF = data.internalTempF;
  if (hasDoneness) {
    internalTempF = DONENESS_INTERNAL_TEMPS[doneness];
  }

  // Adjust minutes per pound based on doneness for beef/lamb
  const multiplier = hasDoneness ? DONENESS_TIME_MULTIPLIER[doneness] : 1;
  let minutesPerPound = Math.round(data.minutesPerPound * multiplier);
  let totalMinutes = Math.max(1, Math.round(minutesPerPound * weightLbs));
  let minMinutes: number | undefined;

  if (data.timeRange) {
    [minMinutes, totalMinutes] = data.timeRange.map((m) => Math.round(m * multiplier));
  } else if (data.timetable && weightLbs > 0) {
    totalMinutes = Math.round(timetableMinutes(data.timetable, weightLbs));
    minutesPerPound = Math.round(totalMinutes / weightLbs);
  } else if (POULTRY_JOINTS.includes(meatType) && totalMinutes < MIN_POULTRY_MINUTES) {
    totalMinutes = MIN_POULTRY_MINUTES;
    if (weightLbs > 0) minutesPerPound = Math.round(totalMinutes / weightLbs);
  }
  const hours = totalMinutes / 60;

  const ovenTempF = data.ovenTempF;
  const ovenTempC = ovenTempF > 0 ? fToC(ovenTempF) : 0;

  // Build method-specific notes
  const notes: string[] = [...data.notes];

  if (hasDoneness) {
    notes.push(
      `Pull at ${internalTempF}F (${fToC(internalTempF)}C) internal; it ends near ${internalTempF + 5}-${internalTempF + 10}F after the rest.`
    );
  }

  return {
    totalMinutes,
    minMinutes,
    hours: Math.round(hours * 100) / 100,
    temperatureF: ovenTempF,
    temperatureC: ovenTempC,
    internalTempF,
    internalTempC: fToC(internalTempF),
    pullsEarly: hasDoneness,
    restingMinutes: data.restingMinutes,
    minutesPerPound,
    isSmallJoint: !data.timeRange && weightLbs < 2,
    notes,
  };
}

/**
 * Format total minutes as a human-readable time string.
 */
export function formatTime(totalMinutes: number): string {
  if (totalMinutes < 60) {
    return `${totalMinutes} min`;
  }
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (m === 0) {
    return `${h} hr`;
  }
  return `${h} hr ${m} min`;
}

/**
 * Format a result as one time, or as a range when the time does not follow the weight.
 */
export function formatResultTime(result: CookingTimeResult): string {
  const { minMinutes, totalMinutes } = result;
  if (minMinutes === undefined) return formatTime(totalMinutes);
  return totalMinutes < 60
    ? `${minMinutes}-${totalMinutes} min`
    : `${minMinutes / 60}-${totalMinutes / 60} hr`;
}
