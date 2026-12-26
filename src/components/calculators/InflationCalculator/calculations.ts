/**
 * Inflation Calculator - Calculation Logic
 */

import {
  HISTORICAL_INFLATION,
  DEFAULT_INFLATION_RATE,
  FIRST_YEAR,
  MAX_YEAR,
  LAST_YEAR,
  type InflationInputs,
  type InflationResult,
} from './types';

export function getInflationRate(year: number): number {
  return HISTORICAL_INFLATION[year] ?? DEFAULT_INFLATION_RATE;
}

export function calculateInflation(inputs: InflationInputs): InflationResult {
  const { amount, startYear, endYear, customRate, useCustomRate } = inputs;

  const isForward = endYear >= startYear;
  // Half-typed and huge years stay in a range where the sum is finite and quick
  const inRange = (year: number) => Math.min(Math.max(year, FIRST_YEAR), LAST_YEAR);
  const fromYear = inRange(Math.min(startYear, endYear));
  const toYear = inRange(Math.max(startYear, endYear));

  const yearsElapsed = toYear - fromYear;

  // Growth in prices from the earlier year to the later one
  let factor = 1;
  if (useCustomRate && customRate !== undefined) {
    factor = Math.pow(1 + customRate / 100, yearsElapsed);
  } else {
    // Each rate is the rise from the year before, so the first year's own rate does not count
    for (let year = fromYear + 1; year <= toYear; year++) {
      factor *= 1 + getInflationRate(year) / 100;
    }
  }
  if (!isForward) factor = 1 / factor;

  const adjustedAmount = amount * factor;
  const totalInflation = (factor - 1) * 100;
  const averageAnnualRate = yearsElapsed > 0 ? (Math.pow(factor, 1 / yearsElapsed) - 1) * 100 : 0;
  const purchasingPowerLost = isForward ? (1 - 1 / factor) * 100 : 0;

  return {
    originalAmount: amount,
    adjustedAmount,
    totalInflation,
    averageAnnualRate,
    purchasingPowerLost,
    yearsElapsed,
  };
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatPercent(value: number): string {
  return `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`;
}

export function getDecadeAverages(): { decade: string; rate: number }[] {
  const decades: { decade: string; rate: number }[] = [];

  for (let startYear = 1920; startYear <= 2020; startYear += 10) {
    const endYear = Math.min(startYear + 9, MAX_YEAR);
    let sum = 0;
    let count = 0;

    for (let year = startYear; year <= endYear; year++) {
      if (HISTORICAL_INFLATION[year] !== undefined) {
        sum += HISTORICAL_INFLATION[year];
        count++;
      }
    }

    if (count > 0) {
      decades.push({
        decade: `${startYear}s`,
        rate: sum / count,
      });
    }
  }

  return decades;
}
