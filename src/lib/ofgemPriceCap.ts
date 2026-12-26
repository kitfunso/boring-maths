import { localToday, toIsoDate } from './calendarDate';

interface PriceCap {
  /** ISO day on which Ofgem starts this cap */
  readonly from: string;
  readonly period: string;
  /** Average unit rate by Direct Debit in England, Scotland and Wales */
  readonly electricityPence: number;
}

// Ofgem sets a new cap every 3 months: add it here before the last period ends.
const PRICE_CAPS: readonly PriceCap[] = [
  { from: '2026-10-01', period: 'October to December 2026', electricityPence: 26.32 },
  { from: '2027-01-01', period: 'January to March 2027', electricityPence: 32.69 },
];

/** The latest listed cap that has begun; its period tells the reader how old it is. */
export function ofgemPriceCap(today: Date = localToday()): PriceCap {
  const iso = toIsoDate(today);
  return PRICE_CAPS.findLast((cap) => cap.from <= iso) ?? PRICE_CAPS[0];
}
