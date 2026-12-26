/**
 * Cutting Time Estimator Calculations
 */

import type { CuttingTimeInputs, CuttingTimeResults } from './types';
import { nonNegative } from '../../../lib/nonNegative';
import { roundSig } from '../../../lib/roundSig';

/**
 * Calculate cutting time for milling operations
 */
function calculateMillingTime(inputs: CuttingTimeInputs): number {
  let pathLength = inputs.pathLength;
  let feedRate = inputs.feedRate;

  // Convert to inches if needed
  if (inputs.pathUnit === 'mm') {
    pathLength = pathLength / 25.4;
  }
  if (inputs.feedUnit === 'mmpm') {
    feedRate = feedRate / 25.4;
  }

  // Time = Distance / Feed Rate × Number of Passes
  const cuttingTime = (pathLength / feedRate) * inputs.numberOfPasses;
  return cuttingTime; // in minutes
}

/**
 * Calculate cutting time for turning operations
 * Time = Length / Feed Rate × Number of Passes
 */
function calculateTurningTime(inputs: CuttingTimeInputs): number {
  let partLength = inputs.partLength;
  let feedRate = inputs.feedRate;

  // Convert to inches if needed
  if (inputs.pathUnit === 'mm') {
    partLength = partLength / 25.4;
  }
  if (inputs.feedUnit === 'mmpm') {
    feedRate = feedRate / 25.4;
  }

  // Cutting time per pass = Length / Feed Rate
  const timePerPass = partLength / feedRate;
  const cuttingTime = timePerPass * inputs.numberOfPasses;

  return cuttingTime; // in minutes
}

/**
 * Calculate cutting time for drilling operations
 */
function calculateDrillingTime(inputs: CuttingTimeInputs): number {
  let holeDepth = inputs.holeDepth;
  let peckDepth = inputs.peckDepth;
  let feedRate = inputs.feedRate;

  // Convert to inches if needed
  if (inputs.pathUnit === 'mm') {
    holeDepth = holeDepth / 25.4;
    peckDepth = peckDepth / 25.4;
  }
  if (inputs.feedUnit === 'mmpm') {
    feedRate = feedRate / 25.4;
  }

  const pecks = peckDepth > 0 ? Math.max(1, Math.ceil(roundSig(holeDepth / peckDepth))) : 1;

  // Out of the hole and back after each peck but the last: 2 × (1 + 2 + ... + (n - 1)) pecks deep
  const returnDistance = peckDepth * pecks * (pecks - 1);
  const returnTime = returnDistance > 0 ? returnDistance / inputs.rapidRate : 0;
  const timePerHole = holeDepth / feedRate + returnTime;

  const totalTime = timePerHole * inputs.numberOfHoles;
  return totalTime; // in minutes
}

/**
 * Main calculation function
 */
export function calculateCuttingTime(rawInputs: CuttingTimeInputs): CuttingTimeResults {
  const inputs = nonNegative(rawInputs);
  const isPecking = inputs.operationType === 'drilling' && inputs.peckDepth > 0;
  const needsRapidRate = inputs.rapidDistance > 0 || isPecking;
  const repeats =
    inputs.operationType === 'drilling' ? inputs.numberOfHoles : inputs.numberOfPasses;
  if (
    inputs.feedRate === 0 ||
    inputs.quantity < 1 ||
    repeats < 1 ||
    (needsRapidRate && inputs.rapidRate === 0)
  ) {
    return {
      isValid: false,
      cuttingTime: 0,
      rapidTime: 0,
      toolChangeTime: 0,
      totalCycleTime: 0,
      timePerPart: 0,
      totalJobTime: 0,
      partsPerHour: 0,
      costEstimate: 0,
    };
  }

  // Calculate cutting time based on operation type
  let cuttingTime: number;
  switch (inputs.operationType) {
    case 'turning':
      cuttingTime = calculateTurningTime(inputs);
      break;
    case 'drilling':
      cuttingTime = calculateDrillingTime(inputs);
      break;
    default:
      cuttingTime = calculateMillingTime(inputs);
  }

  // Calculate rapid traverse time
  let rapidDistance = inputs.rapidDistance;
  if (inputs.pathUnit === 'mm') {
    rapidDistance = rapidDistance / 25.4;
  }
  const rapidTime = rapidDistance > 0 ? rapidDistance / inputs.rapidRate : 0;

  // Tool change time
  const toolChangeTime = inputs.toolChangeTime * inputs.numberOfToolChanges;

  // Total cycle time per part
  const totalCycleTime = cuttingTime + rapidTime + toolChangeTime;

  // Time per part including setup amortized over quantity
  const setupPerPart = inputs.setupTime / inputs.quantity;
  const timePerPart = totalCycleTime + setupPerPart;

  // Total job time
  const totalJobTime = inputs.setupTime + totalCycleTime * inputs.quantity;

  // Parts per hour
  const partsPerHour = totalCycleTime > 0 ? 60 / totalCycleTime : 0;

  // Cost estimate (using average machine rate of $75/hr)
  const costEstimate = (totalJobTime / 60) * 75;

  return {
    isValid: true,
    cuttingTime: Math.round(cuttingTime * 100) / 100,
    rapidTime: Math.round(rapidTime * 100) / 100,
    toolChangeTime: Math.round(toolChangeTime * 100) / 100,
    totalCycleTime: Math.round(totalCycleTime * 100) / 100,
    timePerPart: Math.round(timePerPart * 100) / 100,
    totalJobTime: Math.round(totalJobTime * 100) / 100,
    partsPerHour: Math.round(partsPerHour * 10) / 10,
    costEstimate: Math.round(costEstimate * 100) / 100,
  };
}

/**
 * Format time in minutes to readable string
 */
export function formatTime(minutes: number): string {
  const seconds = Math.round(minutes * 60);
  if (seconds < 60) {
    return `${seconds} sec`;
  }
  if (Number(minutes.toFixed(1)) < 60) {
    return `${minutes.toFixed(1)} min`;
  }
  const wholeMinutes = Math.round(minutes);
  const hours = Math.floor(wholeMinutes / 60);
  const mins = wholeMinutes % 60;
  return `${hours}h ${mins}m`;
}
