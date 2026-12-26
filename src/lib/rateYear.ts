import { localToday, toIsoDate } from './calendarDate';

// A new year goes here first; TypeScript then names every Record<RateYear, ...> that lacks it.
export const RATE_YEARS = [2026, 2027] as const;
export type RateYear = (typeof RATE_YEARS)[number];

/** The latest listed year that has begun on the user's own calendar; earlier dates get the first year. */
export function rateYear(
  startsOn: '01-01' | '04-01' | '04-06' = '01-01',
  today: Date = localToday()
): RateYear {
  const iso = toIsoDate(today);
  return RATE_YEARS.findLast((year) => `${year}-${startsOn}` <= iso) ?? RATE_YEARS[0];
}

/** The year in which the UK tax year began: 2026 means 6 April 2026 to 5 April 2027. */
export const ukTaxYear = (today?: Date): RateYear => rateYear('04-06', today);

/** 2026 gives "2026/27". */
export const ukTaxYearLabel = (year: RateYear): string => `${year}/${(year + 1) % 100}`;
