/**
 * Time Zone Converter - Calculation Logic
 */

import { localToday, parseIsoDate } from '../../../lib/calendarDate';
import {
  TIME_ZONES,
  type TimeZoneConverterInputs,
  type TimeZoneInfo,
  type TimeZoneResult,
} from './types';

const MS_PER_HOUR = 3_600_000;

/** Hours from UTC at one moment, summer time included. */
function offsetAt(time: number, tz: TimeZoneInfo): number {
  const name = new Intl.DateTimeFormat('en-US', { timeZone: tz.zone, timeZoneName: 'longOffset' })
    .formatToParts(time)
    .find((part) => part.type === 'timeZoneName')?.value;
  const match = name?.match(/^GMT(?:([+-])(\d\d):(\d\d))?$/);
  if (!match) return tz.offset;
  const hours = Number(match[2] ?? 0) + Number(match[3] ?? 0) / 60;
  return match[1] === '-' ? -hours : hours;
}

/** "+10 hours 45 minutes" */
export function formatGap(hours: number): string {
  const total = Math.round(Math.abs(hours) * 60);
  const whole = Math.floor(total / 60);
  const minutes = total % 60;
  const text = `${hours < 0 ? '-' : '+'}${whole} ${whole === 1 ? 'hour' : 'hours'}`;
  return minutes ? `${text} ${minutes} minutes` : text;
}

export function formatDayShift(days: number): string {
  if (days === 0) return '';
  if (Math.abs(days) === 1) return days > 0 ? 'next day' : 'previous day';
  return `${Math.abs(days)} days ${days > 0 ? 'later' : 'earlier'}`;
}

export function convertTimeZone(inputs: TimeZoneConverterInputs): TimeZoneResult {
  const { hours, minutes, fromZone, toZone } = inputs;

  const from = TIME_ZONES.find((tz) => tz.id === fromZone) || TIME_ZONES[12]; // default GMT
  const to = TIME_ZONES.find((tz) => tz.id === toZone) || TIME_ZONES[12];

  // The clock time on the date, first read as UTC, then moved by the source zone's own offset
  const minutesIn = Math.round(hours * 60 + minutes);
  const wallTime = (parseIsoDate(inputs.date) ?? localToday()).getTime() + minutesIn * 60_000;
  const roughOffset = offsetAt(wallTime - from.offset * MS_PER_HOUR, from);
  const moment = wallTime - roughOffset * MS_PER_HOUR;
  const fromOffset = offsetAt(moment, from);
  const toOffset = offsetAt(moment, to);
  const offsetDiff = toOffset - fromOffset;

  // Zones are up to 26 hours apart, so the day can move by two
  const totalMinutes = minutesIn + Math.round(offsetDiff * 60);
  const dayShift = Math.floor(totalMinutes / 1440);
  const minutesOfDay = totalMinutes - dayShift * 1440;
  const convertedHours = Math.floor(minutesOfDay / 60);
  const convertedMinutes = minutesOfDay % 60;

  const pad = (n: number) => n.toString().padStart(2, '0');
  const convertedTime = `${pad(convertedHours)}:${pad(convertedMinutes)}`;

  return {
    convertedTime,
    convertedHours,
    convertedMinutes,
    offsetDiff,
    dayShift,
    fromAbbrev: (fromOffset !== from.offset && from.summerAbbrev) || from.abbrev,
    toAbbrev: (toOffset !== to.offset && to.summerAbbrev) || to.abbrev,
  };
}
