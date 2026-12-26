/**
 * Tap Drill Size Calculator Calculations
 */

import type { TapDrillInputs, TapDrillResults } from './types';
import {
  IMPERIAL_THREADS,
  METRIC_THREADS,
  NUMBERED_DRILLS,
  LETTER_DRILLS,
  FRACTIONAL_DRILLS,
} from './types';
import { roundSig } from '../../../lib/roundSig';

// Combine all drill sizes for lookup
const ALL_DRILLS = [...NUMBERED_DRILLS, ...LETTER_DRILLS, ...FRACTIONAL_DRILLS].sort(
  (a, b) => a.size - b.size
);

/**
 * Find the closest standard drill size
 */
function findClosestDrill(targetSize: number, isMetric: boolean): { label: string; size: number } {
  if (isMetric) {
    // Sizes that are made (BS 328): 0.05 mm steps below 3 mm, 0.1 mm below 14 mm, then 0.25 mm
    const stepsPerMm = targetSize < 3 ? 20 : targetSize < 14 ? 10 : 4;
    const metricDrill = Math.round(targetSize * stepsPerMm) / stepsPerMm;
    const label = metricDrill.toFixed(Number.isInteger(roundSig(metricDrill * 10)) ? 1 : 2);
    return { label: `${label}mm`, size: metricDrill };
  }

  // For imperial, find closest from standard drills
  let closest = ALL_DRILLS[0];
  let minDiff = Math.abs(ALL_DRILLS[0].size - targetSize);

  for (const drill of ALL_DRILLS) {
    const diff = Math.abs(drill.size - targetSize);
    if (diff < minDiff) {
      minDiff = diff;
      closest = drill;
    }
  }

  return closest;
}

/**
 * Calculate tap drill size for imperial threads
 * Formula: Tap Drill = Major Diameter - (1/TPI) × (Thread% / 76.98)
 * For 75% thread: Tap Drill ≈ Major - (0.974 / TPI)
 */
function calculateImperialTapDrill(
  majorDiameter: number,
  tpi: number,
  threadPercentage: number
): { tapDrill: number; minor: number; pitch: number } {
  // Thread height constant for 60° thread (UN/ISO)
  void (0.866025 / tpi); // H - Height of sharp V thread (for reference)
  const basicPitch = majorDiameter - 0.6495 / tpi;

  // Basic minor diameter of the internal thread (an 83% thread)
  const basicMinorDiameter = majorDiameter - 1.0825 / tpi;

  // Calculate tap drill for desired thread percentage (Machinery's Handbook)
  // Tap drill = Major - (thread% / 100) × 1.29904 / TPI  (= Major - thread%/76.98/TPI)
  // 1.29904 = double the 60° sharp-V thread depth per unit pitch; 75% -> Major - 0.974/TPI
  const tapDrill = majorDiameter - ((threadPercentage / 100) * 1.29904) / tpi;

  return {
    tapDrill,
    minor: basicMinorDiameter,
    pitch: basicPitch,
  };
}

/**
 * Calculate tap drill size for metric threads
 * Formula: Tap Drill = Major Diameter - Pitch × (Thread% / 76.98)
 * For 75% thread: Tap Drill ≈ Major - Pitch
 */
function calculateMetricTapDrill(
  majorDiameter: number,
  pitch: number,
  threadPercentage: number
): { tapDrill: number; minor: number; pitchDia: number } {
  // Thread height for metric (60° thread)
  void (0.866025 * pitch); // H - Height (for reference)

  // Basic minor diameter of the internal thread (an 83% thread)
  const basicMinorDiameter = majorDiameter - 1.0825 * pitch;

  // Pitch diameter
  const pitchDiameter = majorDiameter - 0.6495 * pitch;

  // Calculate tap drill for desired thread percentage (Machinery's Handbook)
  // Tap drill = Major - (thread% / 100) × 1.29904 × pitch; 75% -> Major - 0.974 × pitch (M6x1.0 -> 5.0mm)
  const tapDrill = majorDiameter - (threadPercentage / 100) * 1.29904 * pitch;

  return {
    tapDrill,
    minor: basicMinorDiameter,
    pitchDia: pitchDiameter,
  };
}

/** Thread % of a drilled hole; the pitch is in the unit of the diameters. */
function getActualThreadPercentage(major: number, drill: number, pitch: number): number {
  return Math.round((100 * (major - drill)) / (1.29904 * pitch));
}

/**
 * Main calculation function
 */
export function calculateTapDrill(inputs: TapDrillInputs): TapDrillResults | null {
  const { threadType, threadSize, threadPercentage } = inputs;

  if (threadType === 'imperial') {
    const thread = IMPERIAL_THREADS.find((t) => t.value === threadSize);
    if (!thread) return null;

    const { tapDrill, minor, pitch } = calculateImperialTapDrill(
      thread.major,
      thread.tpi,
      threadPercentage
    );

    const closest = findClosestDrill(tapDrill, false);

    return {
      tapDrillSize: tapDrill,
      tapDrillSizeFormatted: `${(tapDrill * 1000).toFixed(1)} thou (${tapDrill.toFixed(4)}")`,
      closestDrill: closest.label,
      closestDrillSize: closest.size,
      majorDiameter: thread.major,
      minorDiameter: minor,
      pitchDiameter: pitch,
      threadPercentage,
      actualThreadPercentage: getActualThreadPercentage(thread.major, closest.size, 1 / thread.tpi),
      isHoleTooSmall: closest.size < minor,
      tpi: thread.tpi,
    };
  } else {
    const thread = METRIC_THREADS.find((t) => t.value === threadSize);
    if (!thread) return null;

    const { tapDrill, minor, pitchDia } = calculateMetricTapDrill(
      thread.major,
      thread.pitch,
      threadPercentage
    );

    const closest = findClosestDrill(tapDrill, true);

    return {
      tapDrillSize: tapDrill,
      tapDrillSizeFormatted: `${tapDrill.toFixed(2)}mm`,
      closestDrill: closest.label,
      closestDrillSize: closest.size,
      majorDiameter: thread.major,
      minorDiameter: minor,
      pitchDiameter: pitchDia,
      threadPercentage,
      actualThreadPercentage: getActualThreadPercentage(thread.major, closest.size, thread.pitch),
      isHoleTooSmall: closest.size < minor,
      pitch: thread.pitch,
    };
  }
}
