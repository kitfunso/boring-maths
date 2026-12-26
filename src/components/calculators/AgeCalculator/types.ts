/**
 * Age Calculator - Type Definitions
 *
 * Calculate age from birthdate with detailed breakdown.
 */

import { localToday, toIsoDate } from '../../../lib/calendarDate';

export interface AgeCalculatorInputs {
  birthDate: string; // ISO date string YYYY-MM-DD
  targetDate: string; // ISO date string YYYY-MM-DD (defaults to today)
}

export interface AgeResult {
  /** What is wrong with the dates; the rest is not shown until this is null */
  message: string | null;
  years: number;
  months: number;
  days: number;
  /** Total days lived */
  totalDays: number;
  /** Total weeks lived */
  totalWeeks: number;
  /** Total months lived */
  totalMonths: number;
  /** Total hours lived */
  totalHours: number;
  /** Days until next birthday */
  daysUntilBirthday: number;
  /** Next birthday date */
  nextBirthday: string;
  /** Day of week born */
  dayOfWeekBorn: string;
  /** Zodiac sign */
  zodiacSign: string;
  /** Chinese zodiac */
  chineseZodiac: string;
}

export function getDefaultInputs(): AgeCalculatorInputs {
  const today = localToday();
  // Default to 30 years ago
  const birthDate = new Date(today);
  birthDate.setUTCFullYear(today.getUTCFullYear() - 30);

  return {
    birthDate: toIsoDate(birthDate),
    targetDate: toIsoDate(today),
  };
}

export const DEFAULT_INPUTS: AgeCalculatorInputs = getDefaultInputs();
