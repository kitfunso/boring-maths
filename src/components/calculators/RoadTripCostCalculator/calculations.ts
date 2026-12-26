/**
 * Road Trip Cost Calculator - Calculation Logic
 */

import type { FuelUnit, RoadTripInputs, RoadTripResult } from './types';
import { toLitresPer100Km } from './types';
import { KM_PER_MILE, LITRES_PER_US_GALLON, litresPerGallon } from '../../../lib/fuelUnits';
import type { Currency } from '../../../lib/regions';
import { formatCurrency as formatCurrencyByRegion } from '../../../lib/regions';
import { nonNegative } from '../../../lib/nonNegative';

/** CO2 per US gallon of gasoline in kg */
const CO2_PER_GALLON_KG = 8.887;

/** Average CO2 a tree absorbs per year in kg */
const CO2_PER_TREE_PER_YEAR_KG = 22;

/**
 * Convert distance to miles for internal calculation
 */
function toMiles(distance: number, unit: 'miles' | 'km'): number {
  return unit === 'km' ? distance / KM_PER_MILE : distance;
}

/** Litres burned over a distance, whatever the fuel economy unit. */
function litresBurned(
  distanceMiles: number,
  economy: number,
  unit: FuelUnit,
  currency: Currency
): number {
  return ((distanceMiles * KM_PER_MILE) / 100) * toLitresPer100Km(economy, unit, currency);
}

/**
 * Estimate a rough flight cost based on distance
 * Uses approximate per-mile pricing for economy class
 */
function estimateFlightCost(distanceMiles: number, passengers: number, currency: Currency): number {
  // Base fare + per-mile rate (rough economy estimate)
  const baseFare: Record<Currency, number> = { USD: 80, GBP: 60, EUR: 70 };
  const perMileRate: Record<Currency, number> = { USD: 0.12, GBP: 0.09, EUR: 0.1 };

  const costPerPassenger = baseFare[currency] + distanceMiles * perMileRate[currency];
  return costPerPassenger * passengers;
}

/**
 * Main calculation function
 */
export function calculateRoadTripCost(inputs: RoadTripInputs): RoadTripResult {
  const {
    currency,
    unit,
    fuelEconomy,
    fuelUnit,
    passengers,
    tripDays,
    totalDistance,
    fuelPrice,
    tolls,
    foodBudgetPerDay,
    hotelPerNight,
  } = nonNegative(inputs);

  const distanceMiles = toMiles(totalDistance, unit);
  const effectivePassengers = Math.max(1, passengers);
  const effectiveDays = Math.max(1, tripDays);

  // Fuel
  const litres = litresBurned(distanceMiles, fuelEconomy, fuelUnit, currency);
  const volume = fuelUnit === 'mpg' ? litres / litresPerGallon(currency) : litres;
  const totalFuelCost = round2(volume * fuelPrice);
  const fuelVolume = round2(volume);
  const gallonLabel = currency === 'USD' ? 'gal' : 'UK gal';

  // Other costs
  const totalFoodCost = round2(foodBudgetPerDay * effectiveDays * effectivePassengers);
  const totalHotelCost = round2(hotelPerNight * Math.max(0, effectiveDays - 1));

  // Total
  const totalTripCost = round2(totalFuelCost + tolls + totalFoodCost + totalHotelCost);

  // Per-person
  const costPerPerson = round2(totalTripCost / effectivePassengers);

  // Per distance unit
  const costPerMile = totalDistance > 0 ? round2(totalTripCost / totalDistance) : 0;
  const costPerMileLabel = unit === 'km' ? '/km' : '/mi';

  // Daily cost
  const dailyCost = round2(totalTripCost / effectiveDays);

  // CO2 emissions
  const co2Emissions = round2((litres / LITRES_PER_US_GALLON) * CO2_PER_GALLON_KG);
  const treesNeeded = Math.ceil(co2Emissions / CO2_PER_TREE_PER_YEAR_KG);

  // Flight comparison
  const comparisonToFlying = round2(
    estimateFlightCost(distanceMiles, effectivePassengers, currency)
  );
  const drivingFare = round2(totalFuelCost + tolls);
  const drivingSavings = round2(comparisonToFlying - drivingFare);

  return {
    totalFuelCost,
    fuelVolume,
    fuelVolumeLabel: fuelUnit === 'mpg' ? gallonLabel : 'L',
    costPerPerson,
    totalTripCost,
    costPerMile,
    costPerMileLabel,
    dailyCost,
    co2Emissions,
    treesNeeded,
    comparisonToFlying,
    drivingFare,
    drivingSavings,
    totalFoodCost,
    totalHotelCost,
  };
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function formatCurrency(value: number, currency: Currency = 'USD'): string {
  return formatCurrencyByRegion(value, currency, 2);
}

export function formatNumber(value: number, decimals: number = 1): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}
