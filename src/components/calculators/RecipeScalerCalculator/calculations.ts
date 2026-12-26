/**
 * Recipe Scaler Calculator - Calculation Logic
 */

import type { RecipeScalerInputs, RecipeScalerResult, ScaledIngredient } from './types';

/** Units where fractional amounts look wrong (you can't have 2.33 eggs). */
const WHOLE_UNITS = new Set(['whole', 'pieces', 'cloves', 'slices', 'cans']);

/** Marks a measuring set has, as parts of one unit. Cups in eighths and thirds, spoons as sold. */
const MEASURES: Readonly<Record<string, readonly number[]>> = {
  cups: [1 / 8, 1 / 4, 1 / 3, 3 / 8, 1 / 2, 5 / 8, 2 / 3, 3 / 4, 7 / 8, 1],
  tbsp: [1 / 4, 1 / 3, 1 / 2, 2 / 3, 3 / 4, 1],
  tsp: [1 / 8, 1 / 4, 3 / 8, 1 / 2, 5 / 8, 3 / 4, 7 / 8, 1],
};

const FRACTION_CHARS: readonly (readonly [number, string])[] = [
  [1 / 8, '\u215B'],
  [1 / 4, '\u00BC'],
  [1 / 3, '\u2153'],
  [3 / 8, '\u215C'],
  [1 / 2, '\u00BD'],
  [5 / 8, '\u215D'],
  [2 / 3, '\u2154'],
  [3 / 4, '\u00BE'],
  [7 / 8, '\u215E'],
];

function roundTo2(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Under half of the smallest spoon mark no spoon measures it. */
const isPinch = (value: number, unit: string): boolean =>
  unit === 'tsp' && value > 0 && value < MEASURES.tsp[0] / 2;

/** Nearest mark on the measuring set, and never zero for an amount above zero. */
function roundToMeasure(value: number, marks: readonly number[]): number {
  if (value <= 0) return 0;
  const whole = Math.floor(value);
  const options = whole > 0 ? [0, ...marks] : marks;
  const distance = (mark: number) => Math.abs(value - whole - mark);
  return whole + options.reduce((best, mark) => (distance(mark) < distance(best) ? mark : best));
}

/** Below a quarter cup, or one tablespoon, the next smaller spoon measures better. */
function toMeasurableUnit(value: number, unit: string): { value: number; unit: string } {
  if (unit === 'cups' && value > 0 && value < 0.25) return toMeasurableUnit(value * 16, 'tbsp');
  if (unit === 'tbsp' && value > 0 && value < 1) return { value: value * 3, unit: 'tsp' };
  return { value, unit };
}

/**
 * Format a number as a clean display string: fractions for cups and spoons in baking mode,
 * up to 2 decimal places otherwise.
 */
export function formatAmount(value: number, unit: string, isBakingMode: boolean): string {
  const rounded = smartRound(value, unit, isBakingMode);
  if (isBakingMode && unit in MEASURES) return formatFraction(rounded);
  return String(rounded);
}

/**
 * Convert a decimal to a mixed-number fraction string for common kitchen fractions.
 */
function formatFraction(value: number): string {
  const whole = Math.floor(value);
  const fraction = FRACTION_CHARS.find(([part]) => Math.abs(value - whole - part) < 0.001);
  if (!fraction) return String(roundTo2(value));
  return whole > 0 ? `${whole} ${fraction[1]}` : fraction[1];
}

/**
 * Apply smart rounding based on unit type and baking/cooking mode.
 */
export function smartRound(value: number, unit: string, isBakingMode: boolean): number {
  if (!isBakingMode) return roundTo2(value);
  if (WHOLE_UNITS.has(unit)) return Math.round(value) || roundTo2(value);
  if (unit in MEASURES) return roundToMeasure(value, MEASURES[unit]);
  return roundTo2(value);
}

/**
 * Scale all ingredients by the ratio of desired to original servings.
 */
export function calculateRecipeScaler(inputs: RecipeScalerInputs): RecipeScalerResult {
  const { originalServings, desiredServings, ingredients, isBakingMode } = inputs;

  const scaleFactor = originalServings > 0 ? Math.max(0, desiredServings) / originalServings : 1;

  const scaledIngredients: ScaledIngredient[] = ingredients.map((ing) => {
    const exact = Math.max(0, ing.amount) * scaleFactor;
    const { value, unit } = isBakingMode
      ? toMeasurableUnit(exact, ing.unit)
      : { value: exact, unit: ing.unit };
    const rounded = smartRound(value, unit, isBakingMode);
    const isTooSmall = isBakingMode && isPinch(value, unit);
    const isRoundedCount = WHOLE_UNITS.has(unit) && Math.abs(rounded - value) >= 0.005;
    const isRoundedFar = unit in MEASURES && Math.abs(rounded - value) > value * 0.1;
    const exactText = value < 0.1 ? Number(value.toPrecision(2)) : roundTo2(value);

    return {
      name: ing.name,
      originalAmount: ing.amount,
      scaledAmount: isTooSmall ? exactText : rounded,
      displayAmount: isTooSmall ? 'a pinch' : formatAmount(value, unit, isBakingMode),
      unit: ing.unit,
      scaledUnit: isTooSmall ? '' : unit,
      exactAmount: isRoundedCount
        ? String(roundTo2(value))
        : isRoundedFar
          ? `${exactText} ${unit}`
          : undefined,
    };
  });

  const panSizeAdjustment = getPanSizeAdjustment(scaleFactor);
  const cookingTimeAdjustment = getCookingTimeAdjustment(scaleFactor);

  return {
    scaledIngredients,
    scaleFactor,
    panSizeAdjustment,
    cookingTimeAdjustment,
  };
}

/**
 * Suggest pan size changes based on scale factor. The food keeps its depth when the area scales too.
 */
function getPanSizeAdjustment(scaleFactor: number): string {
  const percent = Math.round(scaleFactor * 100);
  if (scaleFactor <= 0.75) return `Use a smaller pan, with about ${percent}% of the area.`;
  if (scaleFactor <= 1.25) return 'No pan change needed.';
  return `Use ${Math.ceil(scaleFactor)} pans of the original size, or a pan with ${roundTo2(scaleFactor)} times the area.`;
}

/**
 * Suggest cooking time changes based on scale factor. Time follows the depth, not the amount.
 */
function getCookingTimeAdjustment(scaleFactor: number): string {
  if (scaleFactor <= 0.75) {
    return 'About the same if the food is as deep as before. Reduce it for a thinner layer, and check early.';
  }
  if (scaleFactor <= 1.25) return 'Keep cooking time the same.';
  return 'The same if you use more pans or trays. A deeper pan needs more time: use a thermometer to check.';
}
