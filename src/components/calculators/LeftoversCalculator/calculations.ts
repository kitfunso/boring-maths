/**
 * Leftovers Calculator - Calculation Logic
 *
 * Looks up USDA food safety data by food type and storage method,
 * calculates expiry from the prepared date, and determines safety.
 */

import type { LeftoversInputs, LeftoversResult, StorageMethod } from './types';
import { FOOD_SAFETY_DATA } from './types';

/**
 * Calculate leftover food safety results.
 */
export function calculateLeftovers(inputs: LeftoversInputs): LeftoversResult {
  const { foodCategory, storageMethod, preparedDate } = inputs;
  const entry = FOOD_SAFETY_DATA[foodCategory];

  const now = new Date();
  // A date in the future would give the food more days than it can have
  const typedDate = parseDate(preparedDate);
  const prepared = new Date(Math.min(typedDate.getTime(), now.getTime()));

  // Calculate expiry based on storage method
  const expiryDate = calculateExpiryDate(prepared, storageMethod, entry);
  const expiryDateStr = formatISODate(expiryDate);

  // Calculate days remaining (can be negative if expired)
  const nowMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const expiryMidnight = new Date(
    expiryDate.getFullYear(),
    expiryDate.getMonth(),
    expiryDate.getDate()
  );
  // Round, because a day with a clock change has 23 or 25 hours
  const daysRemaining = Math.round(
    (expiryMidnight.getTime() - nowMidnight.getTime()) / (1000 * 60 * 60 * 24)
  );

  const hoursRemaining = entry.counterHours - Math.max(0, inputs.hoursOnCounter || 0);

  let isSafe = daysRemaining >= 0;
  if (storageMethod === 'counter') isSafe = hoursRemaining >= 0;
  if (storageMethod === 'freezer') isSafe = true;

  return {
    fridgeDays: entry.fridgeDays,
    freezerMonths: entry.freezerMonths,
    counterHours: entry.counterHours,
    expiryDate: expiryDateStr,
    daysRemaining,
    isSafe,
    isFutureDate: storageMethod !== 'counter' && typedDate > nowMidnight,
    isPastBest: storageMethod === 'freezer' && daysRemaining < 0,
    hoursRemaining,
    spoilageSigns: entry.spoilageSigns,
    freezingTips: entry.freezingTips,
    reheatingTemp: entry.reheatingTemp,
  };
}

/**
 * Calculate expiry date from prepared date and storage method.
 */
function calculateExpiryDate(
  prepared: Date,
  method: string,
  entry: { fridgeDays: number; freezerMonths: number }
): Date {
  const expiry = new Date(prepared);

  switch (method) {
    case 'fridge':
      expiry.setDate(expiry.getDate() + entry.fridgeDays);
      break;
    case 'freezer':
      expiry.setMonth(expiry.getMonth() + entry.freezerMonths);
      // 31 December plus 2 months rolls into March, so go back to the last day of February
      if (expiry.getDate() !== prepared.getDate()) expiry.setDate(0);
      break;
  }

  return expiry;
}

/**
 * Parse an ISO date string (YYYY-MM-DD) into a Date at midnight local time.
 */
function parseDate(dateStr: string): Date {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/**
 * Format a Date to ISO date string (YYYY-MM-DD).
 */
function formatISODate(date: Date): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Format a date string for display (e.g. "Mon, Jan 6, 2025").
 */
export function formatDisplayDate(dateStr: string): string {
  const date = parseDate(dateStr);
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Label, value and subtitle of the main result card.
 */
export function describeStatus(
  storageMethod: StorageMethod,
  result: LeftoversResult
): { label: string; value: string; subtitle: string } {
  const { isSafe, isPastBest, freezerMonths, counterHours, hoursRemaining } = result;
  if (storageMethod === 'counter') {
    const left = Math.round(hoursRemaining * 10) / 10;
    return {
      label: isSafe ? 'Safe to Eat' : 'Discard - Not Safe',
      value: `${counterHours}h limit on counter`,
      subtitle: isSafe
        ? `${left} ${left === 1 ? 'hour' : 'hours'} left to eat or refrigerate it`
        : 'This food has exceeded its safe storage time',
    };
  }
  if (storageMethod === 'freezer' && freezerMonths === 0) {
    return {
      label: 'Does Not Freeze Well',
      value: 'Not recommended',
      subtitle: 'Freezing keeps it safe, but the texture suffers',
    };
  }
  const value = formatDisplayDate(result.expiryDate);
  if (storageMethod === 'freezer') {
    return {
      label: isPastBest ? 'Safe, Past Best Quality' : 'Best Quality Until',
      value,
      subtitle: isPastBest
        ? 'Food kept frozen at 0\u00B0F (-18\u00B0C) stays safe, but taste and texture drop'
        : formatDaysRemaining(result.daysRemaining),
    };
  }
  return {
    label: isSafe ? 'Safe to Eat' : 'Discard - Not Safe',
    value,
    subtitle: isSafe
      ? formatDaysRemaining(result.daysRemaining)
      : 'This food has exceeded its safe storage time',
  };
}

/**
 * Get a human-readable duration string.
 */
export function formatDaysRemaining(days: number): string {
  if (days < 0) {
    const absDays = Math.abs(days);
    return absDays === 1 ? 'Expired 1 day ago' : `Expired ${absDays} days ago`;
  }
  if (days === 0) return 'Expires today';
  if (days === 1) return '1 day remaining';
  return `${days} days remaining`;
}
