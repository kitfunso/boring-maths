/**
 * Avios Destination Finder - Type Definitions
 *
 * Data model for BA reward-flight guide pricing. All pricing figures are
 * the lowest-cash Reward Flight Saver combination, one-way, to/from London,
 * with the Avios of 15 Dec 2025 and the cash of 27 May 2026.
 * Source: headforpoints.com/2025/12/16/how-many-avios-do-i-need-to-fly-to-4/
 * (verified 2026-12-24). Guide prices only - reward seats are limited and
 * availability must be checked with the airline.
 */

export const REGIONS = [
  'Europe',
  'North America',
  'Caribbean & Central America',
  'South America',
  'Africa',
  'Middle East',
  'South Asia',
  'East & Southeast Asia',
  'Oceania',
] as const;
export type Region = (typeof REGIONS)[number];

export const HOLIDAY_TYPES = [
  'beach',
  'city',
  'winter-sun',
  'ski',
  'adventure',
  'island',
  'culture',
] as const;
export type HolidayType = (typeof HOLIDAY_TYPES)[number];

export const HOLIDAY_TYPE_LABELS: Readonly<Record<HolidayType, string>> = {
  beach: 'Beach',
  city: 'City break',
  'winter-sun': 'Winter sun',
  ski: 'Ski',
  adventure: 'Adventure & safari',
  island: 'Island',
  culture: 'Culture & history',
};

export type Cabin = 'economy' | 'premiumEconomy' | 'business';

export const CABIN_LABELS: Readonly<Record<Cabin, string>> = {
  economy: 'Economy',
  premiumEconomy: 'Premium Economy',
  business: 'Business (Club)',
};

export const TRIP_TYPES = ['return', 'oneWay'] as const;
export type TripType = (typeof TRIP_TYPES)[number];
export const SORT_KEYS = ['avios', 'value', 'cash', 'peakSaving', 'distance', 'name'] as const;
export type SortKey = (typeof SORT_KEYS)[number];

/** BA Amex companion vouchers: the free card's is economy only, Premium Plus covers every cabin. */
export const VOUCHER_TYPES = ['none', 'free', 'premiumPlus'] as const;
export type VoucherType = (typeof VOUCHER_TYPES)[number];

export const VOUCHER_LABELS: Readonly<Record<VoucherType, string>> = {
  none: 'None',
  free: 'Free BA Amex voucher',
  premiumPlus: 'BA Premium Plus voucher',
};

export interface PartyTotalsInputs {
  readonly oneWayAvios: number;
  readonly oneWayCash: number;
  readonly travellers: 1 | 2;
  readonly companionVoucher: boolean;
  readonly tripType: TripType;
}

export interface PartyPricing {
  readonly avios: number;
  readonly cash: number;
}

/** One-way Avios prices for a cabin plus the fixed GBP cash element. */
export interface SeasonalAvios {
  readonly offPeak: number;
  readonly peak: number;
  /** GBP per person per one-way leg (lowest-cash RFS combo). */
  readonly cash: number;
}

export const NOT_OFFERED = 'not_offered' as const;
export type CabinPricing = SeasonalAvios | typeof NOT_OFFERED;

export interface Destination {
  readonly city: string;
  /** Primary IATA airport code - stable row key. */
  readonly iata: string;
  readonly country: string;
  readonly region: Region;
  readonly holidayTypes: readonly HolidayType[];
  readonly economy: CabinPricing;
  readonly premiumEconomy: CabinPricing;
  readonly business: CabinPricing;
}

export interface AviosFinderInputs {
  readonly aviosBudget: number;
  /** ISO yyyy-mm-dd or '' for unset. */
  readonly dateFrom: string;
  readonly dateTo: string;
  /** Empty array = all regions. */
  readonly regions: readonly Region[];
  /** Empty array = all types. */
  readonly holidayTypes: readonly HolidayType[];
  readonly cabin: Cabin;
  readonly travellers: 1 | 2;
  readonly voucher: VoucherType;
  readonly tripType: TripType;
  readonly sortKey: SortKey;
  readonly showOverBudget: boolean;
}

export interface SeasonWindow {
  readonly hasOffPeak: boolean;
  readonly hasPeak: boolean;
  /** Date range extends past the published calendar. */
  readonly beyondCalendar: boolean;
}

/** Share of the trip's flights priced at peak in rankAvios. */
export type PeakShare = 0 | 0.5 | 1;

export interface DestinationResult {
  readonly destination: Destination;
  /** Total Avios for the whole party and trip; null if that season is outside the chosen dates. */
  readonly aviosOffPeak: number | null;
  readonly aviosPeak: number | null;
  /** Total GBP cash element for the whole party and trip. */
  readonly cashTotal: number;
  /** Ranking basis: total Avios for the two chosen flights. */
  readonly rankAvios: number;
  readonly withinBudget: boolean;
  /** rankAvios as % of budget (0 budget -> 0). */
  readonly budgetPercent: number | null; // null without a budget
  readonly distanceMiles: number;
  /** Party miles flown per 1,000 Avios spent (rankAvios basis), 1dp. */
  readonly valuePer1k: number;
  /** (peak - offPeak) / peak * 100, whole %; null unless both seasons are priced. */
  readonly peakSavingPct: number | null;
}

export interface AviosFinderResult {
  /** All priced rows in global sort order (per inputs.sortKey), affordable and over-budget interleaved. */
  readonly ranked: readonly DestinationResult[];
  /** Filtered view of `ranked` (withinBudget only); order is preserved from `ranked`. */
  readonly affordable: readonly DestinationResult[];
  /** Filtered view of `ranked` (over budget only); order is preserved from `ranked`. */
  readonly overBudget: readonly DestinationResult[];
  /** Destinations hidden because the chosen cabin is not offered. */
  readonly notOfferedCount: number;
  readonly seasons: SeasonWindow;
  readonly peakShare: PeakShare;
  readonly totalDestinations: number;
  /** True when the chosen voucher gives the 2-for-1 in this cabin for two travellers. */
  readonly voucherApplied: boolean;
  /** Avios the voucher saves on the cheapest affordable row; 0 when it does not apply or nothing is affordable. */
  readonly voucherSavingAvios: number;
}

export function getDefaultInputs(): AviosFinderInputs {
  return {
    aviosBudget: 50000,
    dateFrom: '',
    dateTo: '',
    regions: [],
    holidayTypes: [],
    cabin: 'economy',
    travellers: 2,
    voucher: 'none',
    tripType: 'return',
    sortKey: 'avios',
    showOverBudget: true,
  };
}
