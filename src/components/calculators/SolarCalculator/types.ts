/**
 * Solar Panel Calculator - Type Definitions
 *
 * Calculate solar panel system costs, payback period, and long-term savings.
 */

import { RATE_YEARS, rateYear, type RateYear } from '../../../lib/rateYear';
import type { Currency } from '../../../lib/regions';
import { HOME_ELECTRICITY_PER_KWH } from '../../../lib/energyPrices';

export type SystemSize = 'small' | 'medium' | 'large' | 'custom';
export type InstallationType = 'roof' | 'ground';

export interface SolarCalculatorInputs {
  currency: Currency;

  // System specifications
  systemSizeKw: number;
  systemCost: number; // total before incentives
  installationType: InstallationType;

  // Energy usage
  monthlyElectricBill: number;
  electricityRate: number; // per kWh
  exportRate: number; // paid per surplus kWh sent to the grid
  annualRateIncrease: number; // percentage

  // Location factors
  peakSunHours: number; // average daily peak sun hours
  systemEfficiency: number; // percentage (typically 80-85%)

  // Incentives
  federalTaxCredit: number; // percentage (US credit ended for systems placed in service after 2025)
  stateTaxCredit: number;
  localRebate: number; // flat amount
  srecValue: number; // solar renewable energy credit per kWh

  // Financing
  financed: boolean;
  loanInterestRate: number;
  loanTermYears: number;
}

export interface SolarCalculatorResult {
  currency: Currency;

  // System output
  annualProductionKwh: number;
  monthlyProductionKwh: number;
  coveragePercent: number; // of monthly bill

  // Costs
  grossCost: number;
  federalCredit: number;
  stateCredit: number;
  totalIncentives: number;
  netCost: number;

  // Financing
  monthlyPayment: number;
  loanInterest: number;

  // Savings
  firstYearSavings: number;
  year5Savings: number;
  year10Savings: number;
  year25Savings: number;
  lifetimeSavings: number; // 25 years

  // ROI
  paybackYears: number | null; // null when 25 years of savings do not cover the cost
  roi25Year: number | null; // percentage, null when nothing is paid

  // Environmental
  co2OffsetTons: number; // annual
  treesEquivalent: number; // annual

  // Tips
  tips: string[];
}

// System size presets (kW)
export const SYSTEM_SIZES: Record<SystemSize, number> = {
  small: 4,
  medium: 7,
  large: 10,
  custom: 6,
};

// Average cost per watt by currency
export const COST_PER_WATT: Record<Currency, number> = {
  USD: 2.75,
  GBP: 2.5,
  EUR: 2.6,
};

// Average peak sun hours by region (simplified)
export const AVG_SUN_HOURS: Record<Currency, number> = {
  USD: 5, // US average
  GBP: 3.5, // UK average
  EUR: 4, // EU average
};

// Yearly output loss. Jordan and Kurtz (NREL), osti.gov/biblio/1045052: "a median value of 0.5%/year"
export const PANEL_WEAR_PER_YEAR = 0.005;

// US grid average, lbs per kWh used. EPA eGRID 2023: 767.2 lb/MWh made, 4.2% lost on the grid
export const CO2_PER_KWH = 0.8;

// GOV.UK VAT Notice 708/6: solar panels go from 0% back to 5% on 1 April 2027. COST_PER_WATT has no VAT.
const UK_SOLAR_VAT: Record<RateYear, number> = { 2026: 0, 2027: 0.05 };

export function estimateSystemCost(
  sizeKw: number,
  currency: Currency,
  year: RateYear = rateYear('04-01')
): number {
  const vat = currency === 'GBP' ? UK_SOLAR_VAT[year] : 0;
  return Math.round(sizeKw * 1000 * COST_PER_WATT[currency] * (1 + vat));
}

/** Change the size; the cost follows only while it is still our estimate and not a typed quote. */
export function withSystemSize(prev: SolarCalculatorInputs, sizeKw: number): SolarCalculatorInputs {
  // A saved estimate can be from before the VAT change
  const isEstimate = RATE_YEARS.some(
    (year) => prev.systemCost === estimateSystemCost(prev.systemSizeKw, prev.currency, year)
  );
  return {
    ...prev,
    systemSizeKw: sizeKw,
    systemCost: isEstimate ? estimateSystemCost(sizeKw, prev.currency) : prev.systemCost,
  };
}

export function getDefaultInputs(currency: Currency = 'USD'): SolarCalculatorInputs {
  const systemSizeKw = 7;

  return {
    currency,
    systemSizeKw,
    systemCost: estimateSystemCost(systemSizeKw, currency),
    installationType: 'roof',
    monthlyElectricBill: currency === 'USD' ? 180 : currency === 'GBP' ? 100 : 120,
    electricityRate: HOME_ELECTRICITY_PER_KWH[currency],
    // Energy Saving Trust: "Typically, you'll get around 12p for every unit that you don't use yourself"
    exportRate: currency === 'GBP' ? 0.12 : 0,
    annualRateIncrease: 3,
    peakSunHours: AVG_SUN_HOURS[currency],
    systemEfficiency: 85,
    // IRS 25D page: "not available for any property placed in service after December 31, 2025"
    federalTaxCredit: 0,
    stateTaxCredit: 0,
    localRebate: 0,
    srecValue: 0,
    financed: false,
    loanInterestRate: 6,
    loanTermYears: 15,
  };
}

export const DEFAULT_INPUTS: SolarCalculatorInputs = getDefaultInputs('USD');
