/**
 * UK Council Tax Calculations
 * Based on average Band D rates by region
 */

import { rateYear, type RateYear } from '../../../lib/rateYear';
import { nationOf } from './types';
import type {
  CouncilTaxInputs,
  CouncilTaxResult,
  PropertyBand,
  CouncilRegion,
  Nation,
} from './types';

const ENGLAND_WALES_RATIOS = {
  A: 6 / 9,
  B: 7 / 9,
  C: 8 / 9,
  D: 9 / 9,
  E: 11 / 9,
  F: 13 / 9,
  G: 15 / 9,
  H: 18 / 9,
};

// Scotland raised the E-H ratios in April 2017; only Wales has a Band I.
const BAND_MULTIPLIERS: Record<Nation, Partial<Record<PropertyBand, number>>> = {
  england: ENGLAND_WALES_RATIOS,
  wales: { ...ENGLAND_WALES_RATIOS, I: 21 / 9 },
  scotland: {
    A: 240 / 360,
    B: 280 / 360,
    C: 320 / 360,
    D: 360 / 360,
    E: 473 / 360,
    F: 585 / 360,
    G: 705 / 360,
    H: 882 / 360,
  },
};

// England, London, Scotland and Wales are the official averages; other English regions are the
// simple mean of each council's area Band D (MHCLG live table 5). Scotland excludes water.
const Y2026: { year: RateYear; bandD: Record<CouncilRegion, number> } = {
  year: 2026,
  bandD: {
    england_average: 2392,
    london: 2068,
    south_east: 2475,
    south_west: 2511,
    east: 2391,
    west_midlands: 2400,
    east_midlands: 2457,
    north_west: 2483,
    north_east: 2526,
    yorkshire: 2374,
    scotland_average: 1653,
    wales_average: 2283,
  },
};

/** From 1 April. Councils set the 2027/28 rates in early 2027, so until then the old ones stay. */
export const COUNCIL_TAX_RATES: Record<RateYear, typeof Y2026> = { 2026: Y2026, 2027: Y2026 };

// 2026/27. Scotland has had no legal cap since 1 April 2026 (S.S.I. 2026/169).
const HIGHER_PREMIUM_NOTES: Record<Nation, string> = {
  england: '',
  scotland: ' (some Scottish councils charge 200%)',
  wales: ' (Welsh councils can charge up to 300%)',
};

export function calculateCouncilTax(
  inputs: CouncilTaxInputs,
  year: RateYear = rateYear('04-01')
): CouncilTaxResult {
  const { propertyBand, region, singlePersonDiscount, isSecondHome } = inputs;

  const bandDRate = COUNCIL_TAX_RATES[year].bandD[region];
  const bands = BAND_MULTIPLIERS[nationOf(region)];
  // A saved Band I carried over from a Welsh region falls back to the nation's top band.
  const bandMultiplier = bands[propertyBand] ?? (bands.H as number);
  let annualTax = Math.round(bandDRate * bandMultiplier);

  let discount = 0;
  let discountReason = '';

  if (singlePersonDiscount && !isSecondHome) {
    discount = Math.round(annualTax * 0.25);
    discountReason = '25% single person discount applied';
    annualTax -= discount;
  }

  if (isSecondHome) {
    // 100% is the England maximum and the Scottish default; Wales and Scotland can go higher
    const premium = Math.round(annualTax * 1.0);
    annualTax += premium;
    discount = -premium;
    discountReason = `100% second home premium applied${HIGHER_PREMIUM_NOTES[nationOf(region)]}`;
  }

  return {
    annualTax,
    monthlyTax: Math.round(annualTax / 12),
    bandMultiplier,
    bandDRate,
    discount: Math.abs(discount),
    discountReason,
  };
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}
