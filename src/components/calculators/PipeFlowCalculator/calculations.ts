/**
 * Pipe Flow Calculator - Calculation Logic
 *
 * Q = A × V
 * A = π × D² / 4
 *
 * Where:
 * Q = Volumetric flow rate
 * A = Cross-sectional area
 * V = Flow velocity
 * D = Pipe diameter
 */

import type { PipeFlowInputs, PipeFlowResult, FluidCategory, SolveFor } from './types';
import { VELOCITY_RECOMMENDATIONS, STANDARD_PIPE_SIZES_MM, STANDARD_PIPE_SIZES_IN } from './types';

/**
 * Convert inputs to SI units (m, m/s, m³/s)
 */
function toSI(inputs: PipeFlowInputs): { D: number; V: number; Q: number } {
  if (inputs.unitSystem === 'metric') {
    return {
      D: inputs.diameter / 1000, // mm to m
      V: inputs.velocity, // m/s
      Q: inputs.flowRate / 3600, // m³/h to m³/s
    };
  } else {
    return {
      D: inputs.diameter * 0.0254, // inches to m
      V: inputs.velocity * 0.3048, // ft/s to m/s
      Q: inputs.flowRate * 0.0000631, // GPM to m³/s
    };
  }
}

/** Two figures below 1, so that a small flow does not become 0. */
const roundFlow = (flow: number, factor: number): number =>
  flow < 1 ? Number(flow.toPrecision(2)) : Math.round(flow * factor) / factor;

/**
 * Convert result back to user's unit system
 */
function fromSI(
  D: number,
  V: number,
  Q: number,
  unitSystem: 'metric' | 'imperial'
): { diameter: number; velocity: number; flowRate: number; area: number } {
  if (unitSystem === 'metric') {
    const diameterMM = D * 1000;
    return {
      diameter: Math.round(diameterMM * 10) / 10,
      velocity: Math.round(V * 100) / 100,
      flowRate: roundFlow(Q * 3600, 100),
      area: Math.round(((Math.PI * Math.pow(diameterMM, 2)) / 4) * 10) / 10,
    };
  } else {
    const diameterIn = D / 0.0254;
    return {
      diameter: Math.round(diameterIn * 100) / 100,
      velocity: Math.round((V / 0.3048) * 100) / 100,
      flowRate: roundFlow(Q / 0.0000631, 10),
      area: Math.round(((Math.PI * Math.pow(diameterIn, 2)) / 4) * 1000) / 1000,
    };
  }
}

/**
 * Find the smallest standard pipe that is not below the calculated diameter
 */
function findStandardSize(diameter: number, unitSystem: 'metric' | 'imperial'): string {
  const sizes = unitSystem === 'metric' ? STANDARD_PIPE_SIZES_MM : STANDARD_PIPE_SIZES_IN;
  const unit = unitSystem === 'metric' ? 'mm' : '"';

  const size = sizes.find((s) => s >= diameter);
  if (size === undefined) return `larger than ${sizes[sizes.length - 1]}${unit}`;
  return size === diameter ? `${size}${unit}` : `${size}${unit} (next size up)`;
}

/**
 * Get recommended velocity range (m/s) based on fluid type
 */
function getRecommendedVelocity(category: FluidCategory): { min: number; max: number } {
  switch (category) {
    case 'liquid':
      return VELOCITY_RECOMMENDATIONS.liquid.water;
    case 'gas':
      return VELOCITY_RECOMMENDATIONS.gas.lowPressure;
    case 'steam':
      return VELOCITY_RECOMMENDATIONS.steam.saturated;
    default:
      return { min: 1, max: 3 };
  }
}

/**
 * Evaluate velocity against recommendations
 */
function evaluateVelocity(
  velocityMS: number,
  category: FluidCategory
): { status: 'low' | 'optimal' | 'high'; warning: string } {
  const rec = getRecommendedVelocity(category);

  if (velocityMS < rec.min) {
    return {
      status: 'low',
      warning:
        category === 'liquid'
          ? 'Low velocity may cause settling of solids or poor heat transfer'
          : 'Low velocity may result in poor mixing or heat transfer',
    };
  } else if (velocityMS > rec.max) {
    return {
      status: 'high',
      warning:
        category === 'liquid'
          ? 'High velocity may cause erosion, noise, and increased pressure drop'
          : category === 'gas'
            ? 'High velocity for low pressure gas: excessive pressure drop and noise. High pressure gas may run faster'
            : 'High velocity for saturated steam: excessive pressure drop and noise. Superheated steam may run faster',
    };
  } else {
    return {
      status: 'optimal',
      warning: 'Velocity is within recommended range',
    };
  }
}

/**
 * Calculate pipe flow parameters
 */
export function calculatePipeFlow(inputs: PipeFlowInputs): PipeFlowResult {
  const { solveFor, unitSystem, fluidCategory } = inputs;
  let { D, V, Q } = toSI(inputs);

  const known = { diameter: D, velocity: V, flowRate: Q };
  const isValid = (Object.keys(known) as SolveFor[]).every(
    (name) => name === solveFor || known[name] > 0
  );
  if (!isValid) [D, V, Q] = [0, 0, 0];

  // Calculate based on what we're solving for
  // Q = A × V = (π × D² / 4) × V
  switch (isValid && solveFor) {
    case 'diameter':
      // D = sqrt(4Q / (πV))
      D = Math.sqrt((4 * Q) / (Math.PI * V));
      break;
    case 'velocity':
      // V = Q / A = 4Q / (πD²)
      V = (4 * Q) / (Math.PI * Math.pow(D, 2));
      break;
    case 'flowRate':
      // Q = A × V = (πD²/4) × V
      Q = ((Math.PI * Math.pow(D, 2)) / 4) * V;
      break;
  }

  const result = fromSI(D, V, Q, unitSystem);
  // Compared in m/s, so that the verdict is the same in both unit systems
  const velocityEval = evaluateVelocity(Math.round(V * 100) / 100, fluidCategory);
  const range = getRecommendedVelocity(fluidCategory);
  const toUserUnit = (ms: number) =>
    unitSystem === 'metric' ? ms : Math.round((ms / 0.3048) * 100) / 100;

  return {
    isValid,
    diameter: result.diameter,
    velocity: result.velocity,
    flowRate: result.flowRate,
    crossSectionalArea: result.area,
    hydraulicDiameter: result.diameter, // For circular pipes, Dh = D
    recommendedVelocity: { min: toUserUnit(range.min), max: toUserUnit(range.max) },
    velocityStatus: velocityEval.status,
    velocityWarning: velocityEval.warning,
    standardPipeSize: findStandardSize(result.diameter, unitSystem),
  };
}

/**
 * Format numbers for display
 */
export function formatNumber(value: number, decimals: number = 2): string {
  return value.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}
