/** BA peak / off-peak calendar. Dates not listed in a published year are off-peak; dates after
 *  CALENDAR_PUBLISHED_THROUGH could be either season. Sources, and the annual update steps,
 *  are in docs/avios-calendar.md. */

export interface DateRange {
  readonly from: string; // ISO yyyy-mm-dd inclusive
  readonly to: string; // ISO yyyy-mm-dd inclusive
}

export const PEAK_RANGES: readonly DateRange[] = [
  { from: '2026-01-01', to: '2026-01-04' },
  { from: '2026-02-13', to: '2026-02-15' },
  { from: '2026-02-20', to: '2026-02-22' },
  { from: '2026-03-27', to: '2026-03-30' },
  { from: '2026-04-02', to: '2026-04-06' },
  { from: '2026-04-09', to: '2026-04-12' },
  { from: '2026-05-01', to: '2026-05-04' },
  { from: '2026-05-22', to: '2026-05-31' },
  { from: '2026-06-06', to: '2026-06-07' },
  { from: '2026-06-12', to: '2026-06-14' },
  { from: '2026-06-19', to: '2026-06-21' },
  { from: '2026-06-26', to: '2026-06-28' },
  { from: '2026-07-03', to: '2026-07-13' },
  { from: '2026-07-15', to: '2026-07-20' },
  { from: '2026-07-22', to: '2026-07-31' },
  { from: '2026-08-01', to: '2026-08-31' },
  { from: '2026-09-01', to: '2026-09-01' },
  { from: '2026-09-04', to: '2026-09-06' },
  { from: '2026-09-11', to: '2026-09-13' },
  { from: '2026-09-18', to: '2026-09-20' },
  { from: '2026-09-25', to: '2026-09-27' },
  { from: '2026-10-23', to: '2026-10-25' },
  { from: '2026-10-30', to: '2026-10-31' },
  { from: '2026-11-01', to: '2026-11-01' },
  { from: '2026-11-21', to: '2026-11-21' },
  { from: '2026-11-29', to: '2026-11-29' },
  { from: '2026-12-12', to: '2026-12-13' },
  { from: '2026-12-18', to: '2026-12-24' },
  { from: '2026-12-26', to: '2026-12-31' },
  { from: '2027-01-01', to: '2027-01-03' },
  { from: '2027-02-11', to: '2027-02-14' },
  { from: '2027-02-18', to: '2027-02-22' },
  { from: '2027-03-25', to: '2027-03-29' },
  { from: '2027-04-02', to: '2027-04-04' },
  { from: '2027-04-08', to: '2027-04-12' },
  { from: '2027-04-29', to: '2027-05-03' },
  { from: '2027-05-27', to: '2027-05-31' },
  { from: '2027-06-04', to: '2027-06-06' },
  { from: '2027-06-18', to: '2027-06-20' },
  { from: '2027-06-25', to: '2027-06-27' },
  { from: '2027-07-03', to: '2027-07-05' },
  { from: '2027-07-09', to: '2027-07-12' },
  { from: '2027-07-14', to: '2027-07-19' },
  { from: '2027-07-21', to: '2027-07-31' },
  { from: '2027-08-01', to: '2027-08-31' },
  { from: '2027-09-03', to: '2027-09-05' },
  { from: '2027-09-10', to: '2027-09-12' },
  { from: '2027-09-17', to: '2027-09-19' },
  { from: '2027-09-24', to: '2027-09-26' },
  { from: '2027-10-21', to: '2027-10-24' },
  { from: '2027-10-28', to: '2027-10-31' },
  { from: '2027-11-20', to: '2027-11-20' },
  { from: '2027-11-28', to: '2027-11-29' },
  { from: '2027-12-11', to: '2027-12-12' },
  { from: '2027-12-17', to: '2027-12-24' },
  { from: '2027-12-26', to: '2027-12-31' },
];

export const CALENDAR_PUBLISHED_THROUGH = '2027-12-31';

/** Shown in the UI so users know how fresh the guide data is. */
export const DATA_LAST_VERIFIED = '2026-12-24';

function toUtc(iso: string): number {
  return Date.parse(`${iso}T00:00:00Z`);
}

/** Built once at module load so isPeakIsoDate stays a cheap per-call lookup. */
const PEAK_INTERVALS: readonly { start: number; end: number }[] = PEAK_RANGES.map((r) => ({
  start: toUtc(r.from),
  end: toUtc(r.to),
}));

/** Shared by the calculation layer and the date-range calendar UI, so there is one definition of "peak" across the finder. */
export function isPeakIsoDate(iso: string): boolean {
  const t = toUtc(iso);
  return PEAK_INTERVALS.some((p) => t >= p.start && t <= p.end);
}
