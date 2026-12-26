import { describe, it, expect } from 'vitest';
import {
  convertTimeZone,
  formatDayShift,
  formatGap,
} from '../../src/components/calculators/TimeZoneConverter/calculations';
import { getDefaultInputs } from '../../src/components/calculators/TimeZoneConverter/types';

const at = (date: string, hours: number, fromZone: string, toZone: string, minutes = 0) =>
  convertTimeZone({ ...getDefaultInputs(), date, hours, minutes, fromZone, toZone });

describe('convertTimeZone', () => {
  // Clock changes: US 8 Mar and 1 Nov 2026 (NIST), UK 29 Mar and 25 Oct 2026 (GOV.UK),
  // New South Wales 4 Oct 2026 and 4 Apr 2027 (NSW Government)
  it.each([
    ['New York to Sydney in December', '2026-12-24', 16, 'UTC-5', 'UTC+10', '08:00', 1],
    ['New York to Sydney in July', '2026-07-15', 16, 'UTC-5', 'UTC+10', '06:00', 1],
    ['London to Sydney in December', '2026-12-24', 9, 'UTC+0', 'UTC+10', '20:00', 0],
    ['Los Angeles to Tokyo in January', '2027-01-15', 15, 'UTC-8', 'UTC+9', '08:00', 1],
    ['Los Angeles to Tokyo in July', '2027-07-15', 15, 'UTC-8', 'UTC+9', '07:00', 1],
    ['New York to London in January', '2027-01-15', 9, 'UTC-5', 'UTC+0', '14:00', 0],
    ['New York to London between the changes', '2026-03-20', 9, 'UTC-5', 'UTC+0', '13:00', 0],
    ['New York before the change that day', '2026-03-08', 1, 'UTC-5', 'UTC+9', '15:00', 0],
    ['New York after the change that day', '2026-03-08', 9, 'UTC-5', 'UTC+9', '22:00', 0],
    ['New York to Kathmandu', '2026-12-24', 9, 'UTC-5', 'UTC+5.75', '19:45', 0],
    ['Tonga to Baker Island', '2026-12-24', 0, 'UTC+13', 'UTC-12', '23:00', -2],
    ['Baker Island to Tonga', '2026-12-24', 23, 'UTC-12', 'UTC+13', '00:00', 2],
  ])('%s', (_name, date, hours, from, to, time, dayShift) => {
    const r = at(date, hours, from, to);
    expect([r.convertedTime, r.dayShift]).toEqual([time, dayShift]);
  });

  it('names the time in use', () => {
    const summer = at('2026-07-15', 9, 'UTC-5', 'UTC+0');
    expect([summer.fromAbbrev, summer.toAbbrev]).toEqual(['EDT', 'BST']);
    const winter = at('2026-12-24', 9, 'UTC-5', 'UTC+0');
    expect([winter.fromAbbrev, winter.toAbbrev]).toEqual(['EST', 'GMT']);
  });

  it('uses today when the date is empty or not complete', () => {
    expect(at('', 9, 'UTC+9', 'UTC+5.5').convertedTime).toBe('05:30');
    expect(at('0002-01-01', 9, 'UTC+9', 'UTC+5.5').convertedTime).toBe('05:30');
  });

  it('writes the gap in hours and minutes', () => {
    expect([5, 1, 10.75, -3.5, 0].map(formatGap)).toEqual([
      '+5 hours',
      '+1 hour',
      '+10 hours 45 minutes',
      '-3 hours 30 minutes',
      '+0 hours',
    ]);
    expect([2, 1, 0, -1, -2].map(formatDayShift)).toEqual([
      '2 days later',
      'next day',
      '',
      'previous day',
      '2 days earlier',
    ]);
  });
});
