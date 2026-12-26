/**
 * Pace Calculator - Calculation Logic
 *
 * Pure functions for pace, time, and distance calculations.
 * Conversion: 1 mile = 1.609344 km
 */

import { tidyNumber } from '../../../lib/tidyNumber';
import {
  RACE_DISTANCES,
  type DistanceUnit,
  type PaceCalculatorInputs,
  type PaceCalculatorResult,
} from './types';

const KM_PER_MILE = 1.609344;

/** Switch the unit and keep the run: 10 km at 5:00 per km is 6.2137 miles at 8:02.8 per mile. */
export function convertUnits(
  inputs: PaceCalculatorInputs,
  distanceUnit: DistanceUnit
): PaceCalculatorInputs {
  if (distanceUnit === inputs.distanceUnit) return inputs;
  const factor = distanceUnit === 'miles' ? KM_PER_MILE : 1 / KM_PER_MILE;
  // A tenth of a second keeps a marathon time the same after the change
  const pace = Math.round((inputs.paceMinutes * 60 + inputs.paceSeconds) * factor * 10) / 10;
  const paceMinutes = Math.floor(pace / 60);
  return {
    ...inputs,
    distanceUnit,
    distance: tidyNumber(inputs.distance / factor),
    paceMinutes,
    paceSeconds: Number((pace - paceMinutes * 60).toFixed(1)),
  };
}

/**
 * Format total seconds into HH:MM:SS or MM:SS string
 */
function formatTime(totalSeconds: number): string {
  if (!isFinite(totalSeconds) || totalSeconds < 0) return '--:--';
  // Round first, or 59.9 seconds shows as ":60"
  const total = Math.round(totalSeconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}

/**
 * Format pace as MM:SS per unit
 */
function formatPace(secondsPerUnit: number): string {
  if (!isFinite(secondsPerUnit) || secondsPerUnit <= 0) return '--:--';
  const total = Math.round(secondsPerUnit);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

/**
 * Calculate pace, time, or distance based on mode
 */
export function calculatePace(inputs: PaceCalculatorInputs): PaceCalculatorResult {
  const { mode, distanceUnit, distance, hours, minutes, seconds, paceMinutes, paceSeconds } =
    inputs;

  const invalid: PaceCalculatorResult = {
    valid: false,
    pacePerKm: '--:--',
    pacePerMile: '--:--',
    speedKmh: '--',
    speedMph: '--',
    totalTime: '--:--',
    totalDistance: '--',
    totalDistanceUnit: distanceUnit,
    splits: [],
  };

  let distanceKm: number;
  let totalSeconds: number;
  let paceSecondsPerKm: number;

  if (mode === 'pace') {
    // Calculate pace from distance + time
    if (!(distance > 0)) return invalid;
    totalSeconds = hours * 3600 + minutes * 60 + seconds;
    if (totalSeconds <= 0) return invalid;

    distanceKm = distanceUnit === 'miles' ? distance * KM_PER_MILE : distance;
    paceSecondsPerKm = totalSeconds / distanceKm;
  } else if (mode === 'time') {
    // Calculate time from distance + pace
    if (!(distance > 0)) return invalid;
    const paceTotal = paceMinutes * 60 + paceSeconds;
    if (paceTotal <= 0) return invalid;

    distanceKm = distanceUnit === 'miles' ? distance * KM_PER_MILE : distance;
    // Pace input is per km or per mile depending on unit
    paceSecondsPerKm = distanceUnit === 'miles' ? paceTotal / KM_PER_MILE : paceTotal;
    totalSeconds = paceSecondsPerKm * distanceKm;
  } else {
    // Calculate distance from pace + time
    totalSeconds = hours * 3600 + minutes * 60 + seconds;
    if (totalSeconds <= 0) return invalid;
    const paceTotal = paceMinutes * 60 + paceSeconds;
    if (paceTotal <= 0) return invalid;

    // Pace input is per km or per mile depending on unit
    paceSecondsPerKm = distanceUnit === 'miles' ? paceTotal / KM_PER_MILE : paceTotal;
    distanceKm = totalSeconds / paceSecondsPerKm;
  }

  const paceSecondsPerMile = paceSecondsPerKm * KM_PER_MILE;
  const speedKmh = 3600 / paceSecondsPerKm;
  const speedMph = speedKmh / KM_PER_MILE;

  const distanceInUnit = distanceUnit === 'miles' ? distanceKm / KM_PER_MILE : distanceKm;

  // Generate splits for common race distances
  const splits = RACE_DISTANCES.map((race) => ({
    label: race.label,
    km: race.km,
    time: formatTime(paceSecondsPerKm * race.km),
  }));

  return {
    valid: true,
    pacePerKm: formatPace(paceSecondsPerKm),
    pacePerMile: formatPace(paceSecondsPerMile),
    speedKmh: speedKmh.toLocaleString('en-GB', { maximumFractionDigits: 1 }),
    speedMph: speedMph.toLocaleString('en-GB', { maximumFractionDigits: 1 }),
    totalTime: formatTime(totalSeconds),
    totalDistance: distanceInUnit.toLocaleString('en-GB', { maximumFractionDigits: 2 }),
    totalDistanceUnit: distanceUnit,
    splits,
  };
}
