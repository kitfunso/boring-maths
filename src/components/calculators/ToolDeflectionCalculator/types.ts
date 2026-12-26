/**
 * Tool Deflection Calculator Types
 * Calculate end mill deflection to prevent tool breakage
 */

export interface ToolDeflectionInputs {
  toolDiameter: number;
  stickout: number;
  lengthUnit: 'inches' | 'mm';
  toolMaterial: 'carbide' | 'hss' | 'cobalt';
  cuttingForce: number;
  forceUnit: 'lbs' | 'N';
  calculationMode: 'force' | 'parameters';
  // For parameter-based calculation
  depthOfCut: number;
  widthOfCut: number;
  /** Inches or millimetres per minute, as lengthUnit says. */
  feedRate: number;
  spindleRpm: number;
  /** N/mm² of chip, from WORKPIECE_MATERIALS. */
  specificForce: number;
}

export interface ToolDeflectionResults {
  /** False while a size, or a number that makes the cutting force, is 0. */
  isValid: boolean;
  deflection: number;
  deflectionUnit: string;
  maxRecommended: number;
  deflectionRatio: number;
  status: 'safe' | 'warning' | 'danger';
  momentOfInertia: number;
  stiffness: number;
  recommendations: string[];
}

// Tool material properties (modulus of elasticity in psi)
export const TOOL_MATERIALS = [
  { value: 'carbide', label: 'Carbide', modulus: 87000000, modulusGPa: 600 },
  { value: 'hss', label: 'High Speed Steel (HSS)', modulus: 30000000, modulusGPa: 207 },
  { value: 'cobalt', label: 'Cobalt HSS', modulus: 32000000, modulusGPa: 220 },
];

// Specific cutting force of the workpiece: newtons for each mm² of chip
export const WORKPIECE_MATERIALS = [
  { label: 'Aluminum', kc: 800 },
  { label: 'Brass', kc: 1100 },
  { label: 'Mild Steel', kc: 2100 },
  { label: 'Stainless Steel', kc: 2800 },
  { label: 'Tool Steel', kc: 3200 },
  { label: 'Titanium', kc: 1400 },
  { label: 'Cast Iron', kc: 1500 },
  { label: 'Plastics', kc: 400 },
  { label: 'Wood', kc: 300 },
];

// Common tool sizes
export const TOOL_PRESETS = [
  { label: '1/8"', diameter: 0.125, maxStickout: 0.5 },
  { label: '3/16"', diameter: 0.1875, maxStickout: 0.75 },
  { label: '1/4"', diameter: 0.25, maxStickout: 1.0 },
  { label: '3/8"', diameter: 0.375, maxStickout: 1.5 },
  { label: '1/2"', diameter: 0.5, maxStickout: 2.0 },
  { label: '3/4"', diameter: 0.75, maxStickout: 3.0 },
  { label: '1"', diameter: 1.0, maxStickout: 4.0 },
];
