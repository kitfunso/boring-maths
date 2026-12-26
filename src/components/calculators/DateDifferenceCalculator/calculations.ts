/**
 * Date Difference Calculator - Calculation Logic
 *
 * Pure functions for calculating differences between two dates.
 * Uses native JS Date only - no external libraries.
 */

import { addDays, daysBetween, diffYearsMonthsDays, parseIsoDate } from '../../../lib/calendarDate';
import type { DateDifferenceInputs, DateDifferenceResult, DateBreakdown } from './types';

/**
 * Count business days (Mon-Fri) between start (inclusive) and end (exclusive).
 */
function countBusinessDays(start: Date, totalDays: number): number {
  // Each whole week has five, so only the days after the last whole week need a look
  let count = Math.floor(totalDays / 7) * 5;
  for (let i = 0; i < totalDays % 7; i++) {
    const day = (start.getUTCDay() + i) % 7;
    if (day !== 0 && day !== 6) count++;
  }
  return count;
}

/**
 * Count weekend days (Sat + Sun) between start (inclusive) and end (exclusive).
 */
function countWeekendDays(totalDays: number, businessDays: number): number {
  return totalDays - businessDays;
}

/**
 * Main calculation: compute all date difference metrics.
 */
export function calculateDateDifference(inputs: DateDifferenceInputs): DateDifferenceResult {
  const startRaw = parseIsoDate(inputs.startDate);
  const endRaw = parseIsoDate(inputs.endDate);
  const valid = startRaw !== null && endRaw !== null;
  const first = valid ? startRaw : new Date(0);
  const last = valid ? endRaw : first;

  const isNegative = first > last;
  const start = isNegative ? last : first;
  // Counting the end date is the same as counting to the day after it
  const end = addDays(isNegative ? first : last, valid && inputs.includeEndDate ? 1 : 0);

  const totalDays = daysBetween(start, end);

  const totalWeeks = Math.floor(totalDays / 7);
  const remainingDaysAfterWeeks = totalDays % 7;

  // Approximate months and years as decimals
  const totalMonths = totalDays / 30.4375;
  const totalYears = totalDays / 365.25;

  const breakdown = diffYearsMonthsDays(start, end);
  const businessDays = countBusinessDays(start, totalDays);
  const weekendDays = countWeekendDays(totalDays, businessDays);

  return {
    valid,
    totalDays,
    totalWeeks,
    remainingDaysAfterWeeks,
    totalMonths: Math.round(totalMonths * 100) / 100,
    totalYears: Math.round(totalYears * 100) / 100,
    breakdown,
    businessDays,
    weekendDays,
    isNegative,
  };
}

/**
 * Format a number with locale grouping
 */
export function formatNumber(value: number): string {
  return value.toLocaleString('en-GB');
}

/**
 * Format the breakdown as a readable string
 */
export function formatBreakdown(b: DateBreakdown): string {
  const parts: string[] = [];
  if (b.years > 0) parts.push(`${b.years} ${b.years === 1 ? 'year' : 'years'}`);
  if (b.months > 0) parts.push(`${b.months} ${b.months === 1 ? 'month' : 'months'}`);
  if (b.days > 0 || parts.length === 0) parts.push(`${b.days} ${b.days === 1 ? 'day' : 'days'}`);
  return parts.join(', ');
}
