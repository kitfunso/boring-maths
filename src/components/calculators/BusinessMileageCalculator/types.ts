/**
 * Business Mileage Calculator - Type Definitions
 *
 * Supports UK HMRC Approved Mileage Allowance Payments (AMAP)
 * and US IRS Standard Mileage Rate deductions.
 */

import type { Currency } from '../../../lib/regions';

export type MileageRegion = 'UK' | 'US';

export type VehicleType = 'car' | 'motorcycle' | 'bicycle';

export interface BusinessMileageInputs {
  readonly currency: Currency;
  readonly region: MileageRegion;
  readonly milesPerWeek: number;
  readonly weeksPerYear: number;
  readonly vehicleType: VehicleType;
  readonly isElectric: boolean;
  /** UK only: what an employer already pays, in pence per mile */
  readonly employerPencePerMile?: number;
}

export interface BusinessMileageResult {
  readonly annualMiles: number;
  readonly taxDeduction: number;
  /** Taken off the UK approved amount to reach the deduction */
  readonly employerPayment: number;
  readonly ukRateFirst10k: number;
  readonly ukRateOver10k: number;
  readonly usIRSRate: number;
  readonly annualTaxSaving: number;
  readonly monthlyEquivalent: number;
  readonly electricVehicleNote: string;
  readonly rateBreakdown: readonly RateBreakdownLine[];
  readonly estimatedTaxRate: number;
}

export interface RateBreakdownLine {
  readonly label: string;
  readonly miles: number;
  readonly rate: number;
  readonly amount: number;
}

// ---------------------------------------------------------------------------
// UK HMRC AMAP Rates (from 6 April 2026 with no end date; cars and vans were 45p from 2011)
// ---------------------------------------------------------------------------

/** Pence per mile for first 10,000 business miles (car) */
export const UK_CAR_RATE_FIRST_10K = 0.55;
/** Pence per mile above 10,000 business miles (car) */
export const UK_CAR_RATE_OVER_10K = 0.25;
/** Pence per mile for motorcycles (flat rate) */
export const UK_MOTORCYCLE_RATE = 0.24;
/** Pence per mile for bicycles (flat rate) */
export const UK_BICYCLE_RATE = 0.2;

// ---------------------------------------------------------------------------
// US IRS Standard Mileage Rate (2026)
// ---------------------------------------------------------------------------

// IRS raised the 2026 rate mid-year (IR-2026-29); annual miles are split evenly across the two halves.
export const US_IRS_RATE_JAN_JUN = 0.725;
export const US_IRS_RATE = 0.76;
export const US_IRS_RATE_LABEL = '72.5c to 30 June, 76c from 1 July 2026';

// ---------------------------------------------------------------------------
// Estimated marginal tax rates (for tax saving calculation)
// ---------------------------------------------------------------------------

export const ESTIMATED_TAX_RATES: Record<MileageRegion, number> = {
  UK: 0.2, // Basic rate income tax
  US: 0.22, // Federal 22% bracket (typical self-employed)
};

export const VEHICLE_TYPE_OPTIONS: { value: VehicleType; label: string }[] = [
  { value: 'car', label: 'Car / Van' },
  { value: 'motorcycle', label: 'Motorcycle' },
  { value: 'bicycle', label: 'Bicycle' },
];

export function getDefaultInputs(currency: Currency = 'USD'): BusinessMileageInputs {
  const region: MileageRegion = currency === 'GBP' ? 'UK' : 'US';

  return {
    currency,
    region,
    milesPerWeek: 100,
    weeksPerYear: 48,
    vehicleType: 'car',
    isElectric: false,
  };
}
