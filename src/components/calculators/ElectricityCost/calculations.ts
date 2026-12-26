/**
 * Electricity Cost Calculator - Calculation Logic
 *
 * Pure functions for calculating electricity costs.
 */

import type { ElectricityCostInputs, ElectricityCostResult, SelectedAppliance } from './types';
import type { Currency } from '../../../lib/regions';
import { formatCurrency as formatCurrencyByRegion } from '../../../lib/regions';

/**
 * Calculate electricity costs
 */
export function calculateElectricityCost(inputs: ElectricityCostInputs): ElectricityCostResult {
  const { currency, watts, hoursPerDay, daysPerMonth, ratePerKwh } = inputs;

  // Convert watts to kilowatts
  const kilowatts = watts / 1000;

  // Calculate kWh usage
  const kwhPerDay = kilowatts * hoursPerDay;
  const kwhPerMonth = kwhPerDay * daysPerMonth;
  const kwhPerYear = kwhPerDay * daysPerYear(daysPerMonth);

  // Calculate costs
  const costPerHour = kilowatts * ratePerKwh;
  const costPerDay = kwhPerDay * ratePerKwh;
  const costPerMonth = kwhPerMonth * ratePerKwh;
  const costPerYear = kwhPerYear * ratePerKwh;

  return {
    currency,
    kwhPerDay: round(kwhPerDay, 2),
    kwhPerMonth: round(kwhPerMonth, 1),
    kwhPerYear: round(kwhPerYear, 0),
    costPerHour: round(costPerHour, 3),
    costPerDay: round(costPerDay, 2),
    costPerMonth: round(costPerMonth, 2),
    costPerYear: round(costPerYear, 0),
  };
}

/** 30 or 31 days a month means every day, so 365 and not 360 or 372. */
function daysPerYear(daysPerMonth: number): number {
  return daysPerMonth >= 30 ? 365 : daysPerMonth * 12;
}

/**
 * Round to specified decimal places
 */
function round(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

/**
 * Format a number as currency
 */
export function formatCurrency(
  value: number,
  currency: Currency = 'USD',
  decimals: number = 2
): string {
  return formatCurrencyByRegion(value, currency, decimals);
}

/**
 * Calculate costs for a single appliance
 */
export function calculateApplianceCost(
  appliance: SelectedAppliance,
  daysPerMonth: number,
  ratePerKwh: number,
  _currency: Currency
): {
  name: string;
  watts: number;
  hoursPerDay: number;
  kwhPerMonth: number;
  costPerMonth: number;
  costPerYear: number;
} {
  const kilowatts = appliance.watts / 1000;
  // The hours box takes a typed -5 or 48, whatever its min and max say
  const hoursPerDay = Math.min(24, Math.max(0, appliance.hoursPerDay || 0));
  const kwhPerDay = kilowatts * hoursPerDay;
  const kwhPerMonth = kwhPerDay * daysPerMonth;
  const costPerMonth = kwhPerMonth * ratePerKwh;
  const costPerYear = kwhPerDay * daysPerYear(daysPerMonth) * ratePerKwh;

  return {
    name: appliance.name,
    watts: appliance.watts,
    hoursPerDay,
    kwhPerMonth: round(kwhPerMonth, 1),
    costPerMonth: round(costPerMonth, 2),
    costPerYear: round(costPerYear, 0),
  };
}

/**
 * Calculate total household electricity costs
 */
export function calculateHouseholdCost(
  appliances: SelectedAppliance[],
  daysPerMonth: number,
  ratePerKwh: number,
  currency: Currency
): {
  appliances: ReturnType<typeof calculateApplianceCost>[];
  totalWatts: number;
  totalKwhPerMonth: number;
  totalKwhPerYear: number;
  totalCostPerMonth: number;
  totalCostPerYear: number;
} {
  const calculatedAppliances = appliances.map((a) =>
    calculateApplianceCost(a, daysPerMonth, ratePerKwh, currency)
  );

  const totalWatts = appliances.reduce((sum, a) => sum + a.watts, 0);
  const totalKwhPerMonth = calculatedAppliances.reduce((sum, a) => sum + a.kwhPerMonth, 0);
  const totalKwhPerYear =
    calculatedAppliances.reduce((sum, a) => sum + (a.watts / 1000) * a.hoursPerDay, 0) *
    daysPerYear(daysPerMonth);
  const totalCostPerMonth = calculatedAppliances.reduce((sum, a) => sum + a.costPerMonth, 0);
  const totalCostPerYear = calculatedAppliances.reduce((sum, a) => sum + a.costPerYear, 0);

  return {
    appliances: calculatedAppliances,
    totalWatts,
    totalKwhPerMonth: round(totalKwhPerMonth, 1),
    totalKwhPerYear: round(totalKwhPerYear, 0),
    totalCostPerMonth: round(totalCostPerMonth, 2),
    totalCostPerYear: round(totalCostPerYear, 0),
  };
}
