/** LMTD = (ΔT1 - ΔT2) / ln(ΔT1/ΔT2). Counter-flow: ΔT1 = T_hot_in - T_cold_out, ΔT2 = T_hot_out - T_cold_in. Parallel-flow: ΔT1 = T_hot_in - T_cold_in, ΔT2 = T_hot_out - T_cold_out. */

import type { LMTDInputs, LMTDResult } from './types';

function calculateDeltaTs(inputs: LMTDInputs): { deltaT1: number; deltaT2: number } {
  const { hotInlet, hotOutlet, coldInlet, coldOutlet, flowArrangement } = inputs;

  if (flowArrangement === 'parallelflow') {
    // Parallel flow: both fluids enter at same end
    return {
      deltaT1: hotInlet - coldInlet, // Hot end
      deltaT2: hotOutlet - coldOutlet, // Cold end
    };
  } else {
    // Counter-flow and others use counter-flow arrangement
    return {
      deltaT1: hotInlet - coldOutlet, // Hot fluid inlet
      deltaT2: hotOutlet - coldInlet, // Hot fluid outlet
    };
  }
}

function calculateBasicLMTD(deltaT1: number, deltaT2: number): number {
  if (deltaT1 <= 0 || deltaT2 <= 0) {
    return 0; // Invalid - temperature cross
  }

  if (Math.abs(deltaT1 - deltaT2) < 0.001) {
    // When ΔT1 ≈ ΔT2, LMTD = ΔT1 (limit of the formula)
    return deltaT1;
  }

  return (deltaT1 - deltaT2) / Math.log(deltaT1 / deltaT2);
}

/** F of one shell pass with an even number of tube passes; null when no area can do the duty. */
function oneShellFactor(P: number, R: number): number | null {
  const root = Math.sqrt(R * R + 1);
  const bottom = 2 / P - 1 - R - root;
  if (bottom <= 0) return null;

  const log = Math.log((bottom + 2 * root) / bottom);
  // The general formula is 0/0 at R = 1, so use its limit there
  if (Math.abs(R - 1) < 1e-6) return (root * P) / ((1 - P) * log);
  return (root * Math.log((1 - P) / (1 - P * R))) / ((R - 1) * log);
}

/** Shells in series share the duty equally: find P of one shell, then use the one-shell formula. */
function shellAndTubeFactor(P: number, R: number, shellPasses: number): number | null {
  if (Math.abs(R - 1) < 1e-6) {
    return oneShellFactor(P / (shellPasses - (shellPasses - 1) * P), 1);
  }
  const S = Math.pow((1 - P * R) / (1 - P), 1 / shellPasses);
  return oneShellFactor((1 - S) / (R - S), R);
}

/** NTU of a cross-flow exchanger with both fluids unmixed, solved from its effectiveness. */
function crossflowNTU(effectiveness: number, Cr: number): number | null {
  const effectivenessAt = (ntu: number): number =>
    1 - Math.exp((Math.pow(ntu, 0.22) * (Math.exp(-Cr * Math.pow(ntu, 0.78)) - 1)) / Cr);

  let low = 0;
  let high = 100;
  if (effectivenessAt(high) < effectiveness) return null;
  for (let i = 0; i < 60; i++) {
    const middle = (low + high) / 2;
    if (effectivenessAt(middle) < effectiveness) low = middle;
    else high = middle;
  }
  return high;
}

/** F correction factor against pure counter-flow; null when the arrangement cannot do the duty. */
function calculateCorrectionFactor(inputs: LMTDInputs, lmtd: number): number | null {
  const { hotInlet, hotOutlet, coldInlet, coldOutlet, flowArrangement } = inputs;
  const hotChange = hotInlet - hotOutlet;
  const coldChange = coldOutlet - coldInlet;

  if (flowArrangement === 'crossflow') {
    const larger = Math.max(hotChange, coldChange);
    const ntu = crossflowNTU(
      larger / (hotInlet - coldInlet),
      Math.min(hotChange, coldChange) / larger
    );
    return ntu === null ? null : Math.min(larger / lmtd / ntu, 1);
  }

  // One tube pass is pure counter-flow
  if (flowArrangement === 'shellAndTube' && inputs.tubePasses !== 1) {
    // P = (t2-t1)/(T1-t1): tube side effectiveness; R = (T1-T2)/(t2-t1): heat capacity ratio.
    return shellAndTubeFactor(
      coldChange / (hotInlet - coldInlet),
      hotChange / coldChange,
      inputs.shellPasses
    );
  }

  return 1;
}

/** Effectiveness (ε) of the heat exchanger: ε = Q_actual / Q_max. */
function calculateEffectiveness(inputs: LMTDInputs): number {
  const { hotInlet, hotOutlet, coldInlet, coldOutlet } = inputs;

  const hotDuty = hotInlet - hotOutlet; // Proportional to hot side duty
  const coldDuty = coldOutlet - coldInlet; // Proportional to cold side duty

  // Maximum possible heat transfer
  const maxDelta = hotInlet - coldInlet;

  if (maxDelta <= 0) return 0;

  // Effectiveness based on actual vs maximum
  const actualDelta = Math.max(hotDuty, coldDuty);
  return Math.min(actualDelta / maxDelta, 1.0);
}

function validateInputs(inputs: LMTDInputs): { isValid: boolean; message: string } {
  const { hotInlet, hotOutlet, coldInlet, coldOutlet } = inputs;

  if (hotInlet <= hotOutlet) {
    return { isValid: false, message: 'Hot inlet temperature must be greater than hot outlet' };
  }

  if (coldOutlet <= coldInlet) {
    return { isValid: false, message: 'Cold outlet temperature must be greater than cold inlet' };
  }

  if (hotOutlet <= coldInlet) {
    return { isValid: false, message: 'Hot outlet temperature must be greater than cold inlet' };
  }

  if (coldOutlet >= hotInlet) {
    return { isValid: false, message: 'Cold outlet temperature must be less than hot inlet' };
  }

  const { flowArrangement, shellPasses, tubePasses } = inputs;
  if (flowArrangement === 'shellAndTube' && !(shellPasses >= 1 && tubePasses >= 1)) {
    return { isValid: false, message: 'Shell passes and tube passes must be 1 or more' };
  }

  // Counter-flow can approach closely, but parallel-flow cannot
  if (inputs.flowArrangement === 'parallelflow' && coldOutlet >= hotOutlet) {
    return { isValid: false, message: 'In parallel flow, cold outlet cannot exceed hot outlet' };
  }

  return { isValid: true, message: 'Valid heat exchanger configuration' };
}

export function calculateLMTD(inputs: LMTDInputs): LMTDResult {
  const { deltaT1, deltaT2 } = calculateDeltaTs(inputs);
  const { hotInlet, hotOutlet, coldInlet, coldOutlet } = inputs;

  const lmtd = calculateBasicLMTD(deltaT1, deltaT2);

  let { isValid, message } = validateInputs(inputs);
  const factor = isValid ? calculateCorrectionFactor(inputs, lmtd) : null;
  if (isValid && factor === null) {
    isValid = false;
    message =
      inputs.flowArrangement === 'shellAndTube'
        ? `Not possible with ${inputs.shellPasses} shell pass${inputs.shellPasses === 1 ? '' : 'es'} - use more shell passes`
        : 'Cross-flow cannot reach these temperatures - use counter-flow';
  }
  const correctionFactor = factor ?? 0;
  const correctedLMTD = lmtd * correctionFactor;

  const effectiveness = isValid ? calculateEffectiveness(inputs) : 0;

  const heatCapacityRatio =
    hotInlet > hotOutlet && coldOutlet > coldInlet
      ? (hotInlet - hotOutlet) / (coldOutlet - coldInlet)
      : 0;

  // Q = UA x corrected LMTD = Cmin x larger temperature change, so NTU = UA/Cmin is their ratio
  const ntu = isValid ? Math.max(hotInlet - hotOutlet, coldOutlet - coldInlet) / correctedLMTD : 0;

  return {
    lmtd: Math.round(lmtd * 100) / 100,
    correctedLMTD: Math.round(correctedLMTD * 100) / 100,
    correctionFactor: Math.round(correctionFactor * 1000) / 1000,
    deltaT1: Math.round(deltaT1 * 100) / 100,
    deltaT2: Math.round(deltaT2 * 100) / 100,
    effectiveness: Math.round(effectiveness * 1000) / 1000,
    heatCapacityRatio: Math.round(heatCapacityRatio * 100) / 100,
    ntu: Math.round(ntu * 100) / 100,
    isValid,
    validationMessage: message,
  };
}

export function formatTemperature(value: number, unit: '°C' | '°F'): string {
  return `${value.toFixed(1)}${unit}`;
}

export function convertTemperature(value: number, from: 'C' | 'F', to: 'C' | 'F'): number {
  if (from === to) return value;
  if (from === 'C' && to === 'F') return (value * 9) / 5 + 32;
  return ((value - 32) * 5) / 9;
}
