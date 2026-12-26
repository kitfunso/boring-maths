/**
 * Wallpaper Calculator - Calculation Logic
 *
 * Pure, NaN-safe computation of how many wallpaper rolls a room needs.
 */

import type { WallpaperCalculatorInputs, WallpaperCalculatorResult } from './types';
import { METERS_PER_FOOT } from './types';
import { safe } from '../../../lib/nonNegative';

/** Paper trimmed off each drop. Screwfix guide: "Working Height=Wall Height +10cm". */
const TRIM_METERS = 0.1;

// A thousandth of a strip is under a millimetre. It absorbs 8.4 / 0.7 = 12.000000000000002 and
// the rounding of a switch between metres and feet, which would each add a strip.
const STRIP_TOLERANCE = 1e-3;

export function calculateWallpaperCalculator(
  inputs: WallpaperCalculatorInputs
): WallpaperCalculatorResult {
  const unitFactor = inputs.unit === 'ft' ? METERS_PER_FOOT : 1;

  const roomPerimeter = safe(inputs.roomPerimeter);
  const roomLength = safe(inputs.roomLength);
  const roomWidth = safe(inputs.roomWidth);
  const wallHeight = safe(inputs.wallHeight);
  const rollLength = safe(inputs.rollLength);
  const rollWidth = safe(inputs.rollWidth);
  const patternRepeat = safe(inputs.patternRepeat);

  // Perimeter: explicit value wins, otherwise derive from length + width.
  const rawPerimeter = roomPerimeter > 0 ? roomPerimeter : 2 * (roomLength + roomWidth);

  // Convert everything to metres for the core math.
  const perimeterMeters = rawPerimeter * unitFactor;
  const wallHeightMeters = wallHeight * unitFactor;
  const rollLengthMeters = rollLength * unitFactor;
  const rollWidthMeters = rollWidth * unitFactor;
  const patternRepeatMeters = patternRepeat * unitFactor;

  // Number of vertical strips ("drops") needed around the room.
  const dropsNeeded =
    perimeterMeters > 0 && rollWidthMeters > 0
      ? Math.ceil(perimeterMeters / rollWidthMeters - STRIP_TOLERANCE)
      : 0;

  // Screwfix guide: round the working height "up to the next full multiple of the pattern repeat".
  const workingHeight = wallHeightMeters > 0 ? wallHeightMeters + TRIM_METERS : 0;
  const effectiveDropLength =
    patternRepeatMeters > 0
      ? Math.ceil(workingHeight / patternRepeatMeters - STRIP_TOLERANCE) * patternRepeatMeters
      : workingHeight;

  // How many whole drops fit in a single roll.
  const dropsPerRoll =
    effectiveDropLength > 0
      ? Math.floor(rollLengthMeters / effectiveDropLength + STRIP_TOLERANCE)
      : 0;

  const rolls = dropsPerRoll > 0 ? Math.ceil(dropsNeeded / dropsPerRoll) : 0;

  const isRoomKnown = roomPerimeter > 0 || (roomLength > 0 && roomWidth > 0);
  const isInvalid = !isRoomKnown || wallHeightMeters <= 0 || rollWidthMeters <= 0;
  // A drop longer than a roll: a strip cannot be cut at all.
  const rollTooShort = !isInvalid && effectiveDropLength > 0 && dropsPerRoll === 0;

  const rollsWithSpare = rolls > 0 ? rolls + 1 : 0;

  return {
    perimeterMeters: Math.round(perimeterMeters * 100) / 100,
    wallHeightMeters: Math.round(wallHeightMeters * 100) / 100,
    dropsNeeded,
    dropsPerRoll,
    effectiveDropLength: Math.round(effectiveDropLength * 100) / 100,
    rolls,
    rollsWithSpare,
    isInvalid,
    rollTooShort,
  };
}

export default calculateWallpaperCalculator;
