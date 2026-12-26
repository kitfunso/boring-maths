/**
 * Road Trip Cost Calculator - Type Definitions
 */

import type { Currency } from '../../../lib/regions';
import { KM_PER_MILE, litresPerGallon } from '../../../lib/fuelUnits';
import { PETROL_PRICE } from '../../../lib/energyPrices';

export type DistanceUnit = 'miles' | 'km';
export type FuelUnit = 'mpg' | 'l100km' | 'kmpl';

export interface RoadTripInputs {
  currency: Currency;
  totalDistance: number;
  unit: DistanceUnit;
  fuelEconomy: number;
  fuelUnit: FuelUnit;
  fuelPrice: number;
  passengers: number;
  tolls: number;
  foodBudgetPerDay: number;
  hotelPerNight: number;
  tripDays: number;
}

export interface RoadTripResult {
  totalFuelCost: number;
  fuelVolume: number;
  fuelVolumeLabel: string;
  costPerPerson: number;
  totalTripCost: number;
  costPerMile: number;
  costPerMileLabel: string;
  dailyCost: number;
  co2Emissions: number;
  treesNeeded: number;
  comparisonToFlying: number;
  /** Fuel plus tolls, the part that a flight replaces */
  drivingFare: number;
  /** Flight estimate less fuel and tolls; above zero means driving is cheaper */
  drivingSavings: number;
  totalFoodCost: number;
  totalHotelCost: number;
}

/** Default food budgets by currency */
const DEFAULT_FOOD_BUDGETS: Record<Currency, number> = {
  USD: 50,
  GBP: 35,
  EUR: 40,
};

/** Default hotel costs by currency */
const DEFAULT_HOTEL_COSTS: Record<Currency, number> = {
  USD: 100,
  GBP: 80,
  EUR: 90,
};

export function getDefaultInputs(currency: Currency = 'USD'): RoadTripInputs {
  const isMetric = currency !== 'USD';

  return {
    currency,
    totalDistance: isMetric ? 800 : 500,
    unit: isMetric ? 'km' : 'miles',
    fuelEconomy: isMetric ? 8 : 25,
    fuelUnit: isMetric ? 'l100km' : 'mpg',
    fuelPrice: PETROL_PRICE[currency],
    passengers: 2,
    tolls: 0,
    foodBudgetPerDay: DEFAULT_FOOD_BUDGETS[currency],
    hotelPerNight: DEFAULT_HOTEL_COSTS[currency],
    tripDays: 3,
  };
}

/** Fuel economy as litres per 100 km, the common ground of the three units. 0 stays 0. */
export function toLitresPer100Km(economy: number, unit: FuelUnit, currency: Currency): number {
  if (economy <= 0) return 0;
  if (unit === 'l100km') return economy;
  if (unit === 'kmpl') return 100 / economy;
  return (100 * litresPerGallon(currency)) / (economy * KM_PER_MILE);
}

/** Change the fuel economy unit and convert the figure that the user typed. */
export function changeFuelUnit(prev: RoadTripInputs, fuelUnit: FuelUnit): RoadTripInputs {
  if (fuelUnit === prev.fuelUnit) return prev;
  const l100km = toLitresPer100Km(prev.fuelEconomy, prev.fuelUnit, prev.currency);
  // Each of these conversions is its own inverse
  const economy = toLitresPer100Km(l100km, fuelUnit, prev.currency);
  return { ...prev, fuelUnit, fuelEconomy: Math.round(economy * 10) / 10 };
}

/** Change miles or km, with the fuel economy and the price per gallon or litre. */
export function changeDistanceUnit(prev: RoadTripInputs, unit: DistanceUnit): RoadTripInputs {
  if (unit === prev.unit) return prev;
  const toKm = unit === 'km';
  const gallon = litresPerGallon(prev.currency);
  const price = toKm ? prev.fuelPrice / gallon : prev.fuelPrice * gallon;
  return {
    ...changeFuelUnit(prev, toKm ? 'l100km' : 'mpg'),
    unit,
    totalDistance: Math.round(
      toKm ? prev.totalDistance * KM_PER_MILE : prev.totalDistance / KM_PER_MILE
    ),
    fuelPrice: Math.round(price * 100) / 100,
  };
}
