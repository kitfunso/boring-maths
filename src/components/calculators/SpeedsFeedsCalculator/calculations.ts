/**
 * Speeds & Feeds Calculator - Calculation Logic
 */

import type { SpeedsFeedsInputs, SpeedsFeedsResult } from './types';
import { MATERIALS, OPERATION_TYPES, TOOL_MATERIALS } from './types';
import { nonNegative } from '../../../lib/nonNegative';

export function calculateSpeedsFeeds(inputs: SpeedsFeedsInputs): SpeedsFeedsResult {
  const {
    material,
    toolDiameter,
    toolDiameterUnit,
    numberOfFlutes,
    operationType,
    toolMaterial,
    depthOfCut,
    depthOfCutUnit,
  } = nonNegative(inputs);

  if (toolDiameter === 0) {
    return {
      isValid: false,
      rpm: 0,
      feedRate: 0,
      feedRateUnit: 'IPM',
      chipLoad: 0,
      surfaceSpeed: 0,
      materialRemovalRate: 0,
      cuttingTime: 0,
    };
  }

  // Convert to inches if needed
  const diameterInches = toolDiameterUnit === 'mm' ? toolDiameter / 25.4 : toolDiameter;
  const docInches = depthOfCutUnit === 'mm' ? depthOfCut / 25.4 : depthOfCut;

  // Get material properties
  const materialData = MATERIALS.find((m) => m.value === material) || MATERIALS[0];
  const operationData =
    OPERATION_TYPES.find((o) => o.value === operationType) || OPERATION_TYPES[0];
  const toolMaterialData =
    TOOL_MATERIALS.find((t) => t.value === toolMaterial) || TOOL_MATERIALS[0];

  // Apply multipliers (MATERIALS.sfm is the HSS baseline; toolMaterialData scales it up for
  // cobalt/carbide/coated tooling - see the sourced comment on TOOL_MATERIALS in types.ts)
  const effectiveSFM =
    materialData.sfm * operationData.sfmMultiplier * toolMaterialData.sfmMultiplier;
  const effectiveChipLoad = materialData.chipLoad * operationData.chipLoadMultiplier;

  // RPM = (SFM × 12) / (π × Diameter)
  const rpm = Math.round((effectiveSFM * 12) / (Math.PI * diameterInches));

  // Tool makers scale the feed per tooth with the diameter; the MATERIALS values are for 1/2"
  const adjustedChipLoad = effectiveChipLoad * Math.min(1, diameterInches / 0.5);

  // Feed Rate = RPM × Chip Load × Number of Flutes (in IPM)
  const feedRate = Math.round(rpm * adjustedChipLoad * numberOfFlutes * 10) / 10;

  // Surface Speed (already calculated as effectiveSFM)
  const surfaceSpeed = Math.round(effectiveSFM);

  // Area of cut: the hole of a drill, or a full-width slot of an end mill (in²)
  const cutArea =
    operationType === 'drilling'
      ? (Math.PI / 4) * diameterInches * diameterInches
      : docInches * diameterInches;
  const materialRemovalRate = Math.round(feedRate * cutArea * 100) / 100;

  // Cutting time for 1 inch of travel (seconds)
  const cuttingTime = feedRate > 0 ? Math.round((60 / feedRate) * 100) / 100 : 0;

  return {
    isValid: true,
    rpm,
    feedRate,
    feedRateUnit: 'IPM',
    chipLoad: Math.round(adjustedChipLoad * 10000) / 10000,
    surfaceSpeed,
    materialRemovalRate,
    cuttingTime,
  };
}

export function formatNumber(value: number, decimals: number = 0): string {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

/** The spindle and feed words for a program in inches (G20) or millimetres (G21). */
export function formatGCode(rpm: number, feedRateIPM: number, unit: 'in' | 'mm'): string[] {
  const feed = unit === 'mm' ? feedRateIPM * 25.4 : feedRateIPM;
  return [unit === 'mm' ? 'G21' : 'G20', `S${rpm} M3`, `F${feed.toFixed(1)}`];
}

export function getRPMWarning(rpm: number): string | null {
  if (rpm > 30000) {
    return 'Very high RPM - verify your spindle can handle this speed';
  }
  if (rpm > 20000) {
    return 'High RPM - suitable for high-speed spindles only';
  }

  return null;
}

export function getFeedRateWarning(feedRate: number, material: string): string | null {
  if (
    feedRate > 200 &&
    !material.includes('aluminum') &&
    !material.includes('plastic') &&
    !material.includes('wood')
  ) {
    return 'High feed rate for this material - verify your setup';
  }

  return null;
}
