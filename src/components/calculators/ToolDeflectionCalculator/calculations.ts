/**
 * Tool Deflection Calculator Calculations
 * Based on cantilever beam deflection formula
 */

import type { ToolDeflectionInputs, ToolDeflectionResults } from './types';
import { TOOL_MATERIALS } from './types';
import { nonNegative } from '../../../lib/nonNegative';

/** An end mill bends like a solid bar of 80% of its diameter (Kops and Vo, CIRP Annals 1990). */
const EQUIVALENT_DIAMETER = 0.8;

export const LBS_PER_NEWTON = 0.224809;
/** Pounds an inch to newtons a millimetre */
export const N_PER_MM = 1 / LBS_PER_NEWTON / 25.4;

/**
 * Moment of inertia of a circular cross-section: I = π × d^4 / 64
 */
function calculateMomentOfInertia(diameter: number): number {
  return (Math.PI * Math.pow(EQUIVALENT_DIAMETER * diameter, 4)) / 64;
}

/**
 * Mean cutting force in lbs from the machining parameters, in inches.
 * F = kc × chip area, and chip area = depth × width × feed / cutting speed
 */
function estimateCuttingForce(inputs: {
  diameter: number;
  depthOfCut: number;
  widthOfCut: number;
  feedRate: number;
  spindleRpm: number;
  specificForce: number;
}): number {
  const { diameter, depthOfCut, widthOfCut, feedRate, spindleRpm, specificForce } = inputs;
  const cuttingSpeed = Math.PI * diameter * spindleRpm;
  const chipAreaMm2 = ((depthOfCut * widthOfCut * feedRate) / cuttingSpeed) * 25.4 * 25.4;
  return specificForce * chipAreaMm2 * LBS_PER_NEWTON;
}

/**
 * Main deflection calculation
 * Uses cantilever beam formula: δ = (F × L³) / (3 × E × I)
 */
export function calculateToolDeflection(rawInputs: ToolDeflectionInputs): ToolDeflectionResults {
  const inputs = nonNegative(rawInputs);
  // A load of 0 gives a deflection of 0, which would read as within the limit
  const load =
    inputs.calculationMode === 'force'
      ? [inputs.cuttingForce]
      : [inputs.depthOfCut, inputs.widthOfCut, inputs.feedRate, inputs.spindleRpm];
  if ([inputs.toolDiameter, inputs.stickout, ...load].includes(0)) {
    return {
      isValid: false,
      deflection: 0,
      deflectionUnit: inputs.lengthUnit === 'mm' ? 'mm' : '"',
      maxRecommended: 0,
      deflectionRatio: 0,
      status: 'safe',
      momentOfInertia: 0,
      stiffness: 0,
      recommendations: [],
    };
  }

  // Convert to inches for calculation
  let diameter = inputs.toolDiameter;
  let stickout = inputs.stickout;
  let depthOfCut = inputs.depthOfCut;
  let widthOfCut = inputs.widthOfCut;
  let feedRate = inputs.feedRate;

  if (inputs.lengthUnit === 'mm') {
    diameter = diameter / 25.4;
    stickout = stickout / 25.4;
    depthOfCut = depthOfCut / 25.4;
    widthOfCut = widthOfCut / 25.4;
    feedRate = feedRate / 25.4;
  }

  // Get modulus of elasticity
  const material = TOOL_MATERIALS.find((m) => m.value === inputs.toolMaterial);
  const E = material?.modulus || 87000000; // psi

  // Calculate moment of inertia
  const I = calculateMomentOfInertia(diameter);

  // Get cutting force
  let force: number;
  if (inputs.calculationMode === 'force') {
    force = inputs.cuttingForce;
    if (inputs.forceUnit === 'N') {
      force = force * LBS_PER_NEWTON;
    }
  } else {
    force = estimateCuttingForce({
      diameter,
      depthOfCut,
      widthOfCut: Math.min(widthOfCut, diameter),
      feedRate,
      spindleRpm: inputs.spindleRpm,
      specificForce: inputs.specificForce,
    });
  }

  // Calculate deflection using cantilever beam formula
  // δ = (F × L³) / (3 × E × I)
  const L = stickout;
  const deflection = (force * Math.pow(L, 3)) / (3 * E * I);

  // Calculate stiffness k = F/δ = 3EI/L³
  const stiffness = (3 * E * I) / Math.pow(L, 3);

  // One strict rule of thumb for every cut: 0.001" per inch of diameter
  const maxRecommended = diameter * 0.001;

  // Deflection ratio (how many times over the limit)
  const deflectionRatio = deflection / maxRecommended;

  // Determine status
  let status: 'safe' | 'warning' | 'danger';
  if (deflectionRatio <= 0.5) {
    status = 'safe';
  } else if (deflectionRatio <= 1.0) {
    status = 'warning';
  } else {
    status = 'danger';
  }

  // Generate recommendations
  const recommendations: string[] = [];

  if (deflectionRatio > 1.0) {
    recommendations.push('Reduce stickout length if possible');
    recommendations.push('Consider using a larger diameter tool');
    recommendations.push('Reduce depth of cut and take multiple passes');
    recommendations.push('Use a stub-length tool');
  } else if (deflectionRatio > 0.5) {
    recommendations.push('Consider reducing feed rate for better finish');
    recommendations.push('Monitor for chatter during cutting');
  } else {
    recommendations.push('Tool setup looks good for this operation');
  }

  if (stickout > diameter * 4) {
    recommendations.push(
      `Stickout (${(stickout / diameter).toFixed(1)}x diameter) is high - consider shorter tool`
    );
  }

  // Convert results to display units
  let displayDeflection = deflection;
  let deflectionUnit = '"';

  if (inputs.lengthUnit === 'mm') {
    displayDeflection = deflection * 25.4;
    deflectionUnit = 'mm';
  }

  return {
    isValid: true,
    deflection: displayDeflection,
    deflectionUnit,
    maxRecommended: inputs.lengthUnit === 'mm' ? maxRecommended * 25.4 : maxRecommended,
    deflectionRatio: Math.round(deflectionRatio * 100) / 100,
    status,
    momentOfInertia: I,
    stiffness: Math.round(stiffness),
    recommendations,
  };
}

/** One unit at every size, so that two results can be compared: mil for inches, μm for mm. */
export function formatDeflection(value: number, unit: string): string {
  return unit === 'mm' ? `${(value * 1000).toFixed(2)} μm` : `${(value * 1000).toFixed(3)} mil`;
}
