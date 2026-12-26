/**
 * Age Calculator - Calculation Logic
 */

import {
  daysBetween,
  diffYearsMonthsDays,
  formatDate,
  parseIsoDate,
} from '../../../lib/calendarDate';
import type { AgeCalculatorInputs, AgeResult } from './types';

const DAYS_OF_WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const ZODIAC_SIGNS = [
  { sign: 'Capricorn', start: [12, 22], end: [1, 19] },
  { sign: 'Aquarius', start: [1, 20], end: [2, 18] },
  { sign: 'Pisces', start: [2, 19], end: [3, 20] },
  { sign: 'Aries', start: [3, 21], end: [4, 19] },
  { sign: 'Taurus', start: [4, 20], end: [5, 20] },
  { sign: 'Gemini', start: [5, 21], end: [6, 20] },
  { sign: 'Cancer', start: [6, 21], end: [7, 22] },
  { sign: 'Leo', start: [7, 23], end: [8, 22] },
  { sign: 'Virgo', start: [8, 23], end: [9, 22] },
  { sign: 'Libra', start: [9, 23], end: [10, 22] },
  { sign: 'Scorpio', start: [10, 23], end: [11, 21] },
  { sign: 'Sagittarius', start: [11, 22], end: [12, 21] },
];

const CHINESE_ZODIAC = [
  'Rat',
  'Ox',
  'Tiger',
  'Rabbit',
  'Dragon',
  'Snake',
  'Horse',
  'Goat',
  'Monkey',
  'Rooster',
  'Dog',
  'Pig',
];

/**
 * Get zodiac sign from date
 */
function getZodiacSign(month: number, day: number): string {
  // Month is 1-indexed
  for (const zodiac of ZODIAC_SIGNS) {
    const [startMonth, startDay] = zodiac.start;
    const [endMonth, endDay] = zodiac.end;

    // Handle Capricorn which spans year boundary
    if (zodiac.sign === 'Capricorn') {
      if ((month === 12 && day >= startDay) || (month === 1 && day <= endDay)) {
        return zodiac.sign;
      }
    } else if ((month === startMonth && day >= startDay) || (month === endMonth && day <= endDay)) {
      return zodiac.sign;
    }
  }
  return 'Unknown';
}

/** The Chinese year, which starts at the new year in January or February and not on 1 January. */
function lunarYear(date: Date): number {
  const format = new Intl.DateTimeFormat('en-US-u-ca-chinese', {
    year: 'numeric',
    timeZone: 'UTC',
  });
  const parts: { type: string; value: string }[] = format.formatToParts(date);
  const year = Number(parts.find((part) => part.type === 'relatedYear')?.value);
  return Number.isFinite(year) ? year : date.getUTCFullYear();
}

/**
 * Get Chinese zodiac from year
 */
function getChineseZodiac(year: number): string {
  // Chinese zodiac cycle starts from 1900 (Year of the Rat)
  const index = (year - 1900) % 12;
  return CHINESE_ZODIAC[index >= 0 ? index : index + 12];
}

/** Blank figures with the text that asks for a date. */
function blankResult(message: string): AgeResult {
  return {
    message,
    years: 0,
    months: 0,
    days: 0,
    totalDays: 0,
    totalWeeks: 0,
    totalMonths: 0,
    totalHours: 0,
    daysUntilBirthday: 0,
    nextBirthday: '',
    dayOfWeekBorn: '',
    zodiacSign: '',
    chineseZodiac: '',
  };
}

/**
 * Calculate age and related metrics
 */
export function calculateAge(inputs: AgeCalculatorInputs): AgeResult {
  const birth = parseIsoDate(inputs.birthDate);
  const target = parseIsoDate(inputs.targetDate);
  if (!birth || !target) return blankResult('Enter a date of birth and a date to count to.');
  if (birth > target) return blankResult('The date of birth is after the date to count to.');

  // Someone born on February 29 has the birthday on February 28 in a year without that day
  const birthdayIn = (year: number): Date => {
    const monthLength = new Date(Date.UTC(year, birth.getUTCMonth() + 1, 0)).getUTCDate();
    const day = Math.min(birth.getUTCDate(), monthLength);
    return new Date(Date.UTC(year, birth.getUTCMonth(), day));
  };
  const targetYear = target.getUTCFullYear();

  // Basic age calculation
  const { years, months, days } =
    daysBetween(birthdayIn(targetYear), target) === 0
      ? { years: targetYear - birth.getUTCFullYear(), months: 0, days: 0 }
      : diffYearsMonthsDays(birth, target);

  // Total metrics
  const totalDays = daysBetween(birth, target);
  const totalWeeks = Math.floor(totalDays / 7);
  const totalMonths = years * 12 + months;
  const totalHours = totalDays * 24;

  // Next birthday
  let nextBirthday = birthdayIn(targetYear);
  if (nextBirthday <= target) {
    nextBirthday = birthdayIn(targetYear + 1);
  }
  const daysUntilBirthday = daysBetween(target, nextBirthday);

  // Day of week born
  const dayOfWeekBorn = DAYS_OF_WEEK[birth.getUTCDay()];

  // Zodiac signs
  const zodiacSign = getZodiacSign(birth.getUTCMonth() + 1, birth.getUTCDate());
  const chineseZodiac = getChineseZodiac(lunarYear(birth));

  return {
    message: null,
    years,
    months,
    days,
    totalDays,
    totalWeeks,
    totalMonths,
    totalHours,
    daysUntilBirthday,
    nextBirthday: formatDate(nextBirthday, {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }),
    dayOfWeekBorn,
    zodiacSign,
    chineseZodiac,
  };
}
