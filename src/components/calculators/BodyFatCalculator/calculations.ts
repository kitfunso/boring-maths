/**
 * Body Fat Calculator - Calculation Logic
 *
 * U.S. Navy Method, all sizes in inches:
 * Male: 86.010 × log10(waist - neck) - 70.041 × log10(height) + 36.76
 * Female: 163.205 × log10(waist + hip - neck) - 97.684 × log10(height) - 78.387
 */

import {
  BODY_FAT_CATEGORIES,
  type BodyFatInputs,
  type BodyFatResult,
  type UnitSystem,
} from './types';
import { safe } from '../../../lib/nonNegative';

const CM_PER_INCH = 2.54;

function round(value: number, decimals: number = 1): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

/** Switch the unit system and carry the body over, to 0.1 of a unit. */
export function convertUnits(inputs: BodyFatInputs, unitSystem: UnitSystem): BodyFatInputs {
  if (unitSystem === inputs.unitSystem) return inputs;
  if (unitSystem === 'metric') {
    return {
      ...inputs,
      unitSystem,
      heightCm: round((inputs.heightFeet * 12 + inputs.heightInches) * CM_PER_INCH),
      waistCm: round(inputs.waistInches * CM_PER_INCH),
      neckCm: round(inputs.neckInches * CM_PER_INCH),
      hipCm: round(inputs.hipInches * CM_PER_INCH),
    };
  }
  const totalInches = round(inputs.heightCm / CM_PER_INCH);
  const heightFeet = Math.floor(totalInches / 12);
  return {
    ...inputs,
    unitSystem,
    heightFeet,
    heightInches: round(totalInches - heightFeet * 12),
    waistInches: round(inputs.waistCm / CM_PER_INCH),
    neckInches: round(inputs.neckCm / CM_PER_INCH),
    hipInches: round(inputs.hipCm / CM_PER_INCH),
  };
}

export function calculateBodyFat(inputs: BodyFatInputs): BodyFatResult {
  const { sex } = inputs;
  const metric = inputs.unitSystem === 'metric';

  // The published constants only hold for inches: in cm men read 6.5 points high and women 26.5.
  const height = safe(
    metric ? inputs.heightCm / CM_PER_INCH : inputs.heightFeet * 12 + inputs.heightInches
  );
  const waist = safe(metric ? inputs.waistCm / CM_PER_INCH : inputs.waistInches);
  const neck = safe(metric ? inputs.neckCm / CM_PER_INCH : inputs.neckInches);
  const hip = safe(metric ? inputs.hipCm / CM_PER_INCH : inputs.hipInches);

  const girth = sex === 'male' ? waist - neck : waist + hip - neck;
  const hasSizes = height > 0 && waist > 0 && neck > 0 && (sex === 'male' || hip > 0);
  if (!hasSizes || girth <= 0) {
    return { valid: false, bodyFatPct: 0, category: '', categoryColor: 'blue' };
  }

  const estimate =
    sex === 'male'
      ? 86.01 * Math.log10(girth) - 70.041 * Math.log10(height) + 36.76
      : 163.205 * Math.log10(girth) - 97.684 * Math.log10(height) - 78.387;
  const bodyFatPct = round(Math.max(2, Math.min(estimate, 60)));

  // Below the lowest band there is no lower category than the first one.
  const category =
    BODY_FAT_CATEGORIES.find((cat) => {
      const range = sex === 'male' ? cat.maleRange : cat.femaleRange;
      return bodyFatPct >= range[0] && bodyFatPct < range[1];
    }) ?? BODY_FAT_CATEGORIES[0];

  return {
    valid: true,
    bodyFatPct,
    category: category.name,
    categoryColor: category.color,
  };
}
