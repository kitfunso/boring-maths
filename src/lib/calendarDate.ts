/** Calendar dates held as UTC midnight, so no time zone or clock change can move the day. */
const MS_PER_DAY = 86_400_000;

export function toIsoDate(date: Date): string {
  return date.toISOString().split('T')[0];
}

/** Null for a cleared box, an impossible date or a year that is still being typed. */
export function parseIsoDate(text: string): Date | null {
  if (!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(text)) return null;
  const date = new Date(text);
  return Number.isNaN(date.getTime()) || toIsoDate(date) !== text ? null : date;
}

/** The day on the user's own calendar, which is not always the UTC day. */
export function localToday(): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * MS_PER_DAY);
}

export function daysBetween(from: Date, to: Date): number {
  return Math.round((to.getTime() - from.getTime()) / MS_PER_DAY);
}

export function formatDate(date: Date, options: Intl.DateTimeFormatOptions): string {
  return date.toLocaleDateString('en-US', { ...options, timeZone: 'UTC' });
}

/** Whole years, months and days from an earlier date to a later one. */
export function diffYearsMonthsDays(
  from: Date,
  to: Date
): { years: number; months: number; days: number } {
  const [toYear, toMonth] = [to.getUTCFullYear(), to.getUTCMonth()];
  let totalMonths = (toYear - from.getUTCFullYear()) * 12 + toMonth - from.getUTCMonth();
  let days = to.getUTCDate() - from.getUTCDate();

  if (days < 0) {
    totalMonths -= 1;
    // A start on the 31st counts from the last day of a shorter month
    const monthLength = new Date(Date.UTC(toYear, toMonth, 0)).getUTCDate();
    days = to.getUTCDate() + monthLength - Math.min(from.getUTCDate(), monthLength);
  }

  return { years: Math.floor(totalMonths / 12), months: totalMonths % 12, days };
}
