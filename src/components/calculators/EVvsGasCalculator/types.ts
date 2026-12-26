/**
 * EV vs Gas Calculator - Type Definitions
 */

import type { Currency } from '../../../lib/regions';
import { KM_PER_MILE, litresPerGallon } from '../../../lib/fuelUnits';
import { HOME_ELECTRICITY_PER_KWH, PETROL_PRICE } from '../../../lib/energyPrices';

export interface EVvsGasInputs {
  currency: Currency;
  // Vehicle costs
  evPrice: number;
  gasPrice: number;
  // Driving habits
  annualMiles: number;
  yearsOwnership: number;
  // EV specs
  evEfficiency: number; // miles per kWh (or km per kWh)
  electricityRate: number; // per kWh
  homeChargingPercent: number; // % charged at home vs public
  publicChargingRate: number; // per kWh at public chargers
  // Gas specs
  gasMpg: number; // miles per gallon (or km per liter)
  gasPerGallon: number; // fuel cost
  // Maintenance & other
  evMaintenanceYearly: number;
  gasMaintenanceYearly: number;
  evTaxCredit: number;
  evInsuranceYearly: number;
  gasInsuranceYearly: number;
  // Unit preference
  useMetric: boolean;
}

export interface CostBreakdown {
  fuel: number;
  maintenance: number;
  insurance: number;
  purchase: number;
  incentives: number;
  total: number;
}

export interface EVvsGasResult {
  evCosts: CostBreakdown;
  gasCosts: CostBreakdown;
  totalSavings: number;
  savingsPerYear: number;
  savingsPerMonth: number;
  breakEvenYears: number;
  gasAheadAfterYears: number; // An EV that is cheaper to buy but dearer to run; -1 for any other
  betterChoice: 'ev' | 'gas' | 'equal';
  co2Saved: number; // lbs or kg
  yearlyCostComparison: { year: number; evTotal: number; gasTotal: number }[];
}

export function getDefaultInputs(currency: Currency = 'USD'): EVvsGasInputs {
  // Adjust defaults based on currency/region
  const isUK = currency === 'GBP';
  const isEU = currency === 'EUR';

  // EV prices by region
  const evPrice = isUK ? 38000 : isEU ? 42000 : 45000;
  const gasPrice = isUK ? 28000 : isEU ? 32000 : 35000;

  // Electricity rates (per kWh)
  const electricityRate = HOME_ELECTRICITY_PER_KWH[currency];
  const publicChargingRate = isUK ? 0.65 : isEU ? 0.55 : 0.35;

  // Fuel costs (per gallon/liter)
  const gasPerGallon = PETROL_PRICE[currency]; // UK/EU use per liter

  // Metric regions hold km/L and km/kWh: 45 UK mpg and 4 miles per kWh
  const gasMpg = isUK || isEU ? 16 : 30;
  const evEfficiency = isUK || isEU ? 6.4 : 3.5;

  // Annual distance: km in metric regions (7,400 and 8,000 miles), miles in the US
  const annualMiles = isUK ? 12000 : isEU ? 13000 : 12000;

  // Tax credits/incentives
  // US: IRS "not available for vehicles acquired after Sept. 30, 2025".
  // UK: GOV.UK "The seller includes it as a discount in the purchase price", so the price has it.
  const evTaxCredit = isEU ? 4000 : 0;

  // Insurance
  const evInsurance = isUK ? 1400 : isEU ? 1200 : 1800;
  const gasInsurance = isUK ? 1100 : isEU ? 1000 : 1500;

  // Maintenance
  const evMaintenance = isUK ? 400 : isEU ? 450 : 500;
  const gasMaintenance = isUK ? 900 : isEU ? 1000 : 1200;

  return {
    currency,
    evPrice,
    gasPrice,
    annualMiles,
    yearsOwnership: 5,
    evEfficiency,
    electricityRate,
    homeChargingPercent: 80,
    publicChargingRate,
    gasMpg,
    gasPerGallon,
    evMaintenanceYearly: evMaintenance,
    gasMaintenanceYearly: gasMaintenance,
    evTaxCredit,
    evInsuranceYearly: evInsurance,
    gasInsuranceYearly: gasInsurance,
    useMetric: isUK || isEU,
  };
}

/** Switch units and convert what the user typed, unrounded, so the costs stay the same. */
export function convertUnits(prev: EVvsGasInputs, useMetric: boolean): EVvsGasInputs {
  if (prev.useMetric === useMetric) return prev;
  const km = useMetric ? KM_PER_MILE : 1 / KM_PER_MILE;
  const gallon = litresPerGallon(prev.currency);
  const litres = useMetric ? 1 / gallon : gallon;
  return {
    ...prev,
    useMetric,
    annualMiles: prev.annualMiles * km,
    evEfficiency: prev.evEfficiency * km,
    gasMpg: prev.gasMpg * km * litres,
    gasPerGallon: prev.gasPerGallon * litres,
  };
}

export const DEFAULT_INPUTS: EVvsGasInputs = getDefaultInputs();
