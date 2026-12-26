/**
 * CO2 Injection Calculator Calculations
 */

import type { CO2Inputs, CO2Results } from './types';
import { CO2_LIMITS, TANK_PRESETS } from './types';
import { LITRES_PER_US_GALLON } from '../../../lib/fuelUnits';
import { tidyNumber } from '../../../lib/tidyNumber';

/** Start rate for the tank size, read between the lines of TANK_PRESETS */
function startingBubbleRate(gallons: number): number {
  let from = { gallons: 0, suggestedBPS: 0 };
  for (const to of TANK_PRESETS) {
    if (gallons <= to.gallons) {
      const share = (gallons - from.gallons) / (to.gallons - from.gallons);
      return from.suggestedBPS + share * (to.suggestedBPS - from.suggestedBPS);
    }
    from = to;
  }
  return (gallons / from.gallons) * from.suggestedBPS;
}

/** The same tank in the other unit, short enough to read and to switch back. */
export function convertVolume(
  value: number,
  from: CO2Inputs['volumeUnit'],
  to: CO2Inputs['volumeUnit']
): number {
  if (from === to) return value;
  return tidyNumber(to === 'liters' ? value * LITRES_PER_US_GALLON : value / LITRES_PER_US_GALLON);
}

/**
 * Calculate CO2 concentration from pH and KH
 * Formula: CO2 (ppm) = 3 × KH × 10^(7-pH)
 *
 * This is based on the carbonate equilibrium in water.
 * KH is in degrees (dKH), pH is the measured pH value.
 */
export function calculateCO2(inputs: CO2Inputs): CO2Results {
  const { ph, kh, tankVolume, volumeUnit } = inputs;

  if (!(ph >= 5 && ph <= 9 && kh > 0)) {
    return {
      co2ppm: 0,
      co2Level: 'invalid',
      suggestedBubbleRate: 0,
      dropCheckerColor: 'Unknown',
      adjustmentNeeded: 'Enter a pH from 5 to 9 and a KH above 0 to see your CO2 level.',
    };
  }

  // Convert to gallons if needed
  const volumeGallons = Math.max(
    0,
    volumeUnit === 'liters' ? tankVolume / LITRES_PER_US_GALLON : tankVolume
  );

  // CO2 calculation: 3 × KH × 10^(7-pH)
  const co2ppm = 3 * kh * Math.pow(10, 7 - ph);

  // Determine CO2 level category
  let co2Level: 'low' | 'light' | 'optimal' | 'high' | 'dangerous';
  if (co2ppm < CO2_LIMITS.low) {
    co2Level = 'low';
  } else if (co2ppm < CO2_LIMITS.green) {
    co2Level = 'light';
  } else if (co2ppm <= CO2_LIMITS.high) {
    co2Level = 'optimal';
  } else if (co2ppm < CO2_LIMITS.dangerous) {
    co2Level = 'high';
  } else {
    co2Level = 'dangerous';
  }

  // The present rate is not known, so this is a start rate for the tank, not a correction
  const suggestedBubbleRate = co2Level === 'dangerous' ? 0 : startingBubbleRate(volumeGallons);

  // Drop checker color (based on CO2 level)
  let dropCheckerColor: string;
  if (co2ppm < CO2_LIMITS.low) {
    dropCheckerColor = 'Blue (too low)';
  } else if (co2ppm < CO2_LIMITS.green) {
    dropCheckerColor = 'Blue-Green (low-medium)';
  } else if (co2ppm <= CO2_LIMITS.high) {
    dropCheckerColor = 'Green (optimal)';
  } else if (co2ppm < CO2_LIMITS.dangerous) {
    dropCheckerColor = 'Yellow-Green (high)';
  } else {
    dropCheckerColor = 'Yellow (dangerous)';
  }

  // Adjustment recommendation
  let adjustmentNeeded: string;
  if (co2Level === 'low') {
    const targetCO2 = 25;
    const gap = ((targetCO2 - co2ppm) / targetCO2) * 100;
    adjustmentNeeded = `Increase CO2 injection in small steps and wait 1-2 hours between them. Target: 20-30 ppm. Current level is ${Math.round(gap)}% below 25 ppm.`;
  } else if (co2Level === 'light') {
    adjustmentNeeded =
      'Enough for undemanding plants. Most planted tanks aim for 20-30 ppm: raise the rate in small steps and wait 1-2 hours between them.';
  } else if (co2Level === 'optimal') {
    adjustmentNeeded = 'CO2 levels are optimal. Maintain current injection rate.';
  } else if (co2Level === 'high') {
    adjustmentNeeded =
      'CO2 is above 30 ppm, the most that is safe for most fish. Reduce your bubble rate by 25%, wait 1-2 hours, and watch the fish.';
  } else {
    adjustmentNeeded =
      'DANGER: CO2 is too high! Turn off CO2 immediately, increase surface agitation, and observe fish for distress.';
  }

  return {
    co2ppm: Math.round(co2ppm * 10) / 10,
    co2Level,
    suggestedBubbleRate: Math.round(suggestedBubbleRate * 10) / 10,
    dropCheckerColor,
    adjustmentNeeded,
  };
}

/**
 * Calculate target pH for desired CO2 level given KH
 * Rearranged formula: pH = 7 - log10(CO2 / (3 × KH))
 */
export function calculateTargetPH(kh: number, targetCO2: number): number {
  const ph = 7 - Math.log10(targetCO2 / (3 * kh));
  // Up, because a pH rounded down is above the target
  return Math.ceil(ph * 100) / 100;
}
