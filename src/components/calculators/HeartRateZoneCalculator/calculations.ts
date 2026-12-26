/**
 * Heart Rate Zone Calculator - Calculation Logic
 *
 * Two methods:
 * - Percentage: zone% x maxHR
 * - Karvonen:   zone% x (maxHR - restingHR) + restingHR
 */

import type { HeartRateZoneInputs, HeartRateZoneResult, HeartRateZone } from './types';
import { ZONE_DEFINITIONS } from './types';
import { safe } from '../../../lib/nonNegative';

/**
 * Calculate max heart rate using the standard 220-age formula,
 * or use the user-provided value if custom is enabled.
 */
export function usesOwnMaxHR(inputs: HeartRateZoneInputs): boolean {
  return inputs.useCustomMaxHR && inputs.maxHeartRate > 0;
}

function resolveMaxHR(inputs: HeartRateZoneInputs): number {
  if (usesOwnMaxHR(inputs)) {
    return inputs.maxHeartRate;
  }
  return Math.max(220 - inputs.age, 0);
}

/**
 * Calculate BPM for a given percentage using the percentage method.
 * Formula: percent × maxHR
 */
function percentageBPM(percent: number, maxHR: number): number {
  return Math.round((percent / 100) * maxHR);
}

/**
 * Calculate BPM for a given percentage using the Karvonen method.
 * Formula: percent × (maxHR - restingHR) + restingHR
 */
function karvonenBPM(percent: number, maxHR: number, restingHR: number): number {
  const heartRateReserve = maxHR - restingHR;
  return Math.round((percent / 100) * heartRateReserve + restingHR);
}

/**
 * Build all 5 heart rate zones from the inputs.
 */
function buildZones(inputs: HeartRateZoneInputs, maxHR: number): readonly HeartRateZone[] {
  const { method, restingHeartRate } = inputs;

  return ZONE_DEFINITIONS.map((def) => {
    const minBPM =
      method === 'karvonen'
        ? karvonenBPM(def.minPercent, maxHR, restingHeartRate)
        : percentageBPM(def.minPercent, maxHR);

    const maxBPM =
      method === 'karvonen'
        ? karvonenBPM(def.maxPercent, maxHR, restingHeartRate)
        : percentageBPM(def.maxPercent, maxHR);

    return {
      zone: def.zone,
      name: def.name,
      description: def.description,
      minBPM,
      maxBPM,
      minPercent: def.minPercent,
      maxPercent: def.maxPercent,
    };
  });
}

/**
 * Main calculation entry point.
 */
export function calculateHeartRateZones(inputs: HeartRateZoneInputs): HeartRateZoneResult {
  const safeInputs: HeartRateZoneInputs = {
    ...inputs,
    age: safe(inputs.age),
    restingHeartRate: safe(inputs.restingHeartRate),
    maxHeartRate: safe(inputs.maxHeartRate),
  };

  const maxHR = resolveMaxHR(safeInputs);
  const zones = buildZones(safeInputs, maxHR);

  let message: string | null = null;
  if (safeInputs.age <= 0 && !usesOwnMaxHR(safeInputs)) {
    message = 'Enter your age to calculate personalized heart rate training zones.';
  } else if (maxHR <= 0) {
    message = 'The 220 - age formula does not work for this age. Check the age.';
  } else if (safeInputs.method === 'karvonen' && safeInputs.restingHeartRate <= 0) {
    message = 'Enter your resting heart rate. The Karvonen method needs it.';
  } else if (safeInputs.method === 'karvonen' && safeInputs.restingHeartRate >= maxHR) {
    message = 'Your resting heart rate must be lower than your max heart rate.';
  }

  return {
    message,
    maxHR,
    zones,
    targetZoneForGoal: {
      weightLoss: 2,
      endurance: 3,
      performance: 4,
      recovery: 1,
    },
  };
}
