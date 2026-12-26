/**
 * Water Change Calculator Calculations
 * Dilution and parameter adjustment formulas
 */

import type { WaterChangeInputs, WaterChangeResults } from './types';
import { PARAMETER_PRESETS, FREQUENCY_OPTIONS } from './types';

/**
 * Calculate parameter value after water change
 * Formula: New = (Current × (1 - ChangePercent)) + (NewWater × ChangePercent)
 */
function calculateParameterAfterChange(
  current: number,
  changePercent: number,
  newWaterValue: number
): number {
  const remaining = 1 - changePercent / 100;
  const added = changePercent / 100;
  return current * remaining + newWaterValue * added;
}

/**
 * Calculate how many water changes needed to reach target
 * After n changes: Param = Current × R^n + NewWater × (1 - R^n), where R = 1 - ChangePercent
 * Solving for n: n = log((Target - NewWater) / (Current - NewWater)) / log(R)
 */
function calculateChangesNeeded(
  current: number,
  target: number,
  changePercent: number,
  newWaterValue: number
): number {
  if (current === target) return 0;
  if (current === newWaterValue) return Infinity;

  // The same sum serves both directions: new water can lower a level or raise it
  const ratio = (target - newWaterValue) / (current - newWaterValue);
  if (ratio <= 0) return Infinity; // each change only moves part of the way to the new water
  if (ratio >= 1) return 0;
  return Math.ceil(Math.log(ratio) / Math.log(1 - changePercent / 100) - 1e-9);
}

/**
 * Main water change calculation
 */
export function calculateWaterChange(inputs: WaterChangeInputs): WaterChangeResults {
  const hasReading = inputs.currentParameter !== null;
  const currentParameter = inputs.currentParameter ?? 0;

  // Calculate water volume to remove
  const waterToRemove = inputs.tankVolume * (inputs.changePercent / 100);

  // Calculate parameter after change
  const parameterAfterChange = calculateParameterAfterChange(
    currentParameter,
    inputs.changePercent,
    inputs.newWaterParameter
  );

  // Calculate reduction percentage
  const reductionPercent =
    currentParameter !== 0
      ? ((currentParameter - parameterAfterChange) / currentParameter) * 100
      : 0;

  const preset = PARAMETER_PRESETS.find((p) => p.value === inputs.parameterType);

  // Dilution never reaches zero ammonia, so count to the warning level and name that level
  const goalLevel =
    inputs.parameterType === 'ammonia' && inputs.targetParameter === inputs.newWaterParameter
      ? inputs.newWaterParameter + (preset?.warningMax ?? 0)
      : inputs.targetParameter;

  // Nitrate and ammonia are waste, so a level at or under the target needs no change. TDS can be too low.
  const isWaste = inputs.parameterType === 'nitrate' || inputs.parameterType === 'ammonia';
  const changesNeeded =
    isWaste && currentParameter <= goalLevel
      ? 0
      : calculateChangesNeeded(
          currentParameter,
          goalLevel,
          inputs.changePercent,
          inputs.newWaterParameter
        );

  // Calculate weekly and monthly volumes based on frequency
  const freqOption = FREQUENCY_OPTIONS.find((f) => f.value === inputs.changeFrequency);
  const weeklyMultiplier = freqOption?.multiplier || 1;
  const weeklyVolume = waterToRemove * weeklyMultiplier;
  const monthlyVolume = weeklyVolume * 4.33;

  // Dilution factor (how much original water remains)
  const dilutionFactor = 1 - inputs.changePercent / 100;

  // Generate recommendations
  const recommendations: string[] = [];
  if (hasReading && preset && preset.value !== 'custom') {
    if (currentParameter >= preset.dangerMax) {
      recommendations.push(
        `⚠️ Current level is dangerously high - consider larger or more frequent changes`
      );
    } else if (currentParameter > preset.safeMax) {
      recommendations.push(`Current level is elevated - monitor closely after water change`);
    }

    if (parameterAfterChange > preset.safeMax) {
      recommendations.push(
        `Parameter will still be above ideal (${preset.safeMax} ${preset.unit}) after this change`
      );
    }
  }

  if (inputs.changePercent > 50) {
    recommendations.push('Large water changes can stress fish - ensure temperature and pH match');
  }

  if (inputs.changePercent < 10) {
    recommendations.push(
      'Small changes have minimal effect - consider larger percentage for problem correction'
    );
  }

  if (hasReading && changesNeeded > 1 && changesNeeded !== Infinity) {
    recommendations.push(
      `${changesNeeded} back-to-back water changes at ${inputs.changePercent}% will reach ${formatParameter(goalLevel, inputs.parameterType)}. With days between changes, add what the tank makes in that time`
    );
  } else if (hasReading && changesNeeded === Infinity) {
    recommendations.push('Cannot reach target with current new water parameters');
  }

  if (reductionPercent > 0) {
    recommendations.push(
      `This ${inputs.changePercent}% change reduces the parameter by ~${reductionPercent.toFixed(1)}%`
    );
  }

  return {
    waterToRemove: Math.round(waterToRemove * 100) / 100,
    volumeUnit: inputs.volumeUnit === 'gallons' ? 'gal' : 'L',
    parameterAfterChange: Math.round(parameterAfterChange * 100) / 100,
    reductionPercent: Math.round(reductionPercent * 10) / 10,
    changesNeeded: changesNeeded === Infinity ? -1 : Math.round(changesNeeded),
    goalLevel,
    weeklyVolume: Math.round(weeklyVolume * 100) / 100,
    monthlyVolume: Math.round(monthlyVolume * 100) / 100,
    dilutionFactor: Math.round(dilutionFactor * 1000) / 1000,
    recommendations,
  };
}

/**
 * Format parameter with unit
 */
export function formatParameter(value: number, parameterType: string): string {
  const preset = PARAMETER_PRESETS.find((p) => p.value === parameterType);
  if (!preset || !preset.unit) return value.toString();
  return `${value} ${preset.unit}`;
}
