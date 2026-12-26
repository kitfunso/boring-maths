/**
 * Percentage Calculator - Calculation Logic
 *
 * Pure functions for all percentage calculations.
 */

import type { PercentageCalculatorInputs, PercentageCalculatorResult } from './types';

/** Common percentages for quick reference */
const COMMON_PERCENTAGES = [5, 10, 15, 20, 25, 30, 50, 75, 100];

/**
 * Round to specified decimal places
 */
function round(value: number, decimals: number = 2): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

/**
 * Format number with commas
 */
export function formatNumber(value: number, decimals: number = 2): string {
  // A small answer must not read as 0
  if (value !== 0 && Math.abs(value) < 10 ** -decimals) {
    return value.toLocaleString(undefined, { maximumSignificantDigits: 2 });
  }
  return value.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  });
}

/**
 * Format as percentage string
 */
export function formatPercent(value: number, decimals: number = 2): string {
  return `${formatNumber(value, decimals)}%`;
}

/** The number as the user typed it, for labels. */
function formatInput(value: number): string {
  return formatNumber(value, 10);
}

/**
 * Calculate: What is X% of Y?
 */
function calculatePercentOf(percentage: number, value: number): number {
  return (percentage / 100) * value;
}

/**
 * Calculate: X is what % of Y?
 */
function calculateWhatPercent(part: number, whole: number): number {
  return (part / whole) * 100;
}

/**
 * Calculate: % change from X to Y
 */
function calculatePercentChange(from: number, to: number): number {
  return ((to - from) / Math.abs(from)) * 100;
}

/**
 * Calculate: X increased/decreased by Y%
 */
function calculateIncreaseDecrease(value: number, percentage: number, isIncrease: boolean): number {
  const multiplier = isIncrease ? 1 + percentage / 100 : 1 - percentage / 100;
  return value * multiplier;
}

/**
 * Main calculation function
 */
export function calculate(inputs: PercentageCalculatorInputs): PercentageCalculatorResult {
  const { mode } = inputs;

  switch (mode) {
    case 'percentOf': {
      const { percentOf_percentage, percentOf_value } = inputs;
      const result = calculatePercentOf(percentOf_percentage, percentOf_value);

      // Generate common percentages table
      const commonPercentages = COMMON_PERCENTAGES.map((pct) => ({
        percentage: pct,
        result: round(calculatePercentOf(pct, percentOf_value)),
        formatted: formatNumber(calculatePercentOf(pct, percentOf_value)),
      }));

      return {
        mode,
        primaryResult: round(result),
        primaryLabel: `${percentOf_percentage}% of ${formatInput(percentOf_value)}`,
        formattedPrimary: formatNumber(result),
        commonPercentages,
      };
    }

    case 'whatPercent': {
      const { whatPercent_partValue, whatPercent_wholeValue } = inputs;
      const primaryLabel = `${formatInput(whatPercent_partValue)} is what % of ${formatInput(whatPercent_wholeValue)}`;
      if (whatPercent_wholeValue === 0) {
        return { mode, primaryResult: 0, primaryLabel, formattedPrimary: 'Not defined' };
      }
      const result = calculateWhatPercent(whatPercent_partValue, whatPercent_wholeValue);

      return {
        mode,
        primaryResult: round(result),
        primaryLabel,
        formattedPrimary: formatPercent(result),
        secondaryResult: whatPercent_wholeValue - whatPercent_partValue,
        secondaryLabel: 'Remaining',
        formattedSecondary: formatNumber(whatPercent_wholeValue - whatPercent_partValue),
      };
    }

    case 'percentChange': {
      const { percentChange_fromValue, percentChange_toValue } = inputs;
      const difference = percentChange_toValue - percentChange_fromValue;
      // Nothing can be divided by a start of 0, so there is a direction but no percentage
      const defined = percentChange_fromValue !== 0;
      const result = defined
        ? calculatePercentChange(percentChange_fromValue, percentChange_toValue)
        : 0;

      return {
        mode,
        primaryResult: round(result),
        primaryLabel: `Change from ${formatInput(percentChange_fromValue)} to ${formatInput(percentChange_toValue)}`,
        formattedPrimary: defined ? formatPercent(result) : 'Not defined',
        secondaryResult: difference,
        secondaryLabel: difference > 0 ? 'Increase' : difference < 0 ? 'Decrease' : 'No change',
        formattedSecondary: formatNumber(Math.abs(difference)),
        multiplier: defined ? percentChange_toValue / percentChange_fromValue : undefined,
      };
    }

    case 'increaseDecrease': {
      const { increaseDecrease_value, increaseDecrease_percentage, increaseDecrease_isIncrease } =
        inputs;
      const result = calculateIncreaseDecrease(
        increaseDecrease_value,
        increaseDecrease_percentage,
        increaseDecrease_isIncrease
      );
      const change = result - increaseDecrease_value;
      const difference = Math.abs(change);
      const added = change === 0 ? increaseDecrease_isIncrease : change > 0;

      return {
        mode,
        primaryResult: round(result),
        primaryLabel: `${formatInput(increaseDecrease_value)} ${increaseDecrease_isIncrease ? '+' : '-'} ${increaseDecrease_percentage}%`,
        formattedPrimary: formatNumber(result),
        secondaryResult: difference,
        secondaryLabel: added ? 'Added' : 'Subtracted',
        formattedSecondary: formatNumber(difference),
      };
    }

    default:
      throw new Error(`Unknown mode: ${mode}`);
  }
}
