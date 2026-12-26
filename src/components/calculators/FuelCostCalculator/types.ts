/**
 * Fuel Cost Calculator - Type Definitions
 *
 * Calculate the cost of a journey based on distance, fuel efficiency,
 * and fuel price. Supports miles/km and mpg/L per 100km with UK defaults.
 */

import type { Currency } from '../../../lib/regions';
import { PETROL_PRICE } from '../../../lib/energyPrices';

/** Distance unit */
export type DistanceUnit = 'miles' | 'km';

/** Fuel efficiency unit */
export type EfficiencyUnit = 'mpg' | 'l100km';

/** Fuel price unit */
export type FuelPriceUnit = 'pence-per-litre' | 'pounds-per-litre' | 'per-gallon';

/** Gallon type: UK (4.546L) or US (3.785L) */
export type GallonType = 'uk' | 'us';

/**
 * Input values for the Fuel Cost Calculator
 */
export interface FuelCostInputs {
  /** Selected currency */
  currency: Currency;

  /** Journey distance */
  distance: number;

  /** Distance unit */
  distanceUnit: DistanceUnit;

  /** Fuel efficiency value */
  efficiency: number;

  /** Fuel efficiency unit */
  efficiencyUnit: EfficiencyUnit;

  /** Fuel price in minor or major currency units depending on fuelPriceUnit */
  fuelPrice: number;

  /** Fuel price unit */
  fuelPriceUnit: FuelPriceUnit;

  /** Whether to double distance for a round trip */
  roundTrip: boolean;

  /** Which gallon standard to use (UK for GBP/EUR, US for USD) */
  gallonType: GallonType;
}

/**
 * Calculated results from the Fuel Cost Calculator
 */
export interface FuelCostResult {
  /** Selected currency for formatting */
  currency: Currency;

  /** Effective distance (doubled if round trip) */
  effectiveDistance: number;

  /** Distance unit for display */
  distanceUnit: DistanceUnit;

  /** Total fuel needed in litres */
  fuelNeededLitres: number;

  /** Total fuel needed in gallons of the chosen type */
  fuelNeededGallons: number;

  /** Total cost in major currency units (pounds/dollars/euros) */
  totalCost: number;

  /** Cost per mile */
  costPerMile: number;

  /** Cost per kilometre */
  costPerKm: number;
}

/** Conversion constants */
export const MILES_TO_KM = 1.60934;
export const UK_GALLON_TO_LITRES = 4.54609;
export const US_GALLON_TO_LITRES = 3.78541;

/**
 * Get default input values for a given currency
 */
export function getDefaultInputs(currency: Currency = 'GBP'): FuelCostInputs {
  if (currency === 'USD') {
    return {
      currency,
      distance: 50,
      distanceUnit: 'miles',
      efficiency: 30,
      efficiencyUnit: 'mpg',
      fuelPrice: PETROL_PRICE.USD,
      fuelPriceUnit: 'per-gallon',
      roundTrip: false,
      gallonType: 'us' as GallonType,
    };
  }

  if (currency === 'EUR') {
    return {
      currency,
      distance: 80,
      distanceUnit: 'km',
      efficiency: 7,
      efficiencyUnit: 'l100km',
      fuelPrice: PETROL_PRICE.EUR,
      fuelPriceUnit: 'pounds-per-litre',
      roundTrip: false,
      gallonType: 'uk' as GallonType,
    };
  }

  // UK defaults
  return {
    currency,
    distance: 50,
    distanceUnit: 'miles',
    efficiency: 40,
    efficiencyUnit: 'mpg',
    fuelPrice: PETROL_PRICE.GBP * 100,
    fuelPriceUnit: 'pence-per-litre',
    roundTrip: false,
    gallonType: 'uk' as GallonType,
  };
}

function litresPerGallon(gallonType: GallonType): number {
  return gallonType === 'us' ? US_GALLON_TO_LITRES : UK_GALLON_TO_LITRES;
}

function roundTo(value: number, decimals: number): number {
  return Number(value.toFixed(decimals));
}

/** Change miles or km, and convert the distance and the fuel efficiency with it. */
export function changeDistanceUnit(prev: FuelCostInputs, unit: DistanceUnit): FuelCostInputs {
  if (unit === prev.distanceUnit) return prev;
  // mpg to L/100km and back is the same division
  const perHundred = (100 * litresPerGallon(prev.gallonType)) / MILES_TO_KM;
  return {
    ...prev,
    distanceUnit: unit,
    distance: roundTo(unit === 'km' ? prev.distance * MILES_TO_KM : prev.distance / MILES_TO_KM, 1),
    efficiencyUnit: unit === 'miles' ? 'mpg' : 'l100km',
    efficiency: prev.efficiency > 0 ? roundTo(perHundred / prev.efficiency, 2) : 0,
  };
}

/** Change the price unit and convert the price with it. */
export function changeFuelPriceUnit(prev: FuelCostInputs, unit: FuelPriceUnit): FuelCostInputs {
  if (unit === prev.fuelPriceUnit) return prev;
  // How many of each price unit make one major unit per litre
  const perLitre: Record<FuelPriceUnit, number> = {
    'pence-per-litre': 100,
    'pounds-per-litre': 1,
    'per-gallon': litresPerGallon(prev.gallonType),
  };
  const price = (prev.fuelPrice / perLitre[prev.fuelPriceUnit]) * perLitre[unit];
  return {
    ...prev,
    fuelPriceUnit: unit,
    fuelPrice: roundTo(price, unit === 'pounds-per-litre' ? 3 : unit === 'per-gallon' ? 2 : 1),
  };
}

/**
 * Default input values (UK)
 */
export const DEFAULT_INPUTS: FuelCostInputs = getDefaultInputs('GBP');
