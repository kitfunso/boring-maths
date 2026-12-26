/**
 * EV vs Gas Calculator - Calculations
 */

import type { EVvsGasInputs, EVvsGasResult, CostBreakdown } from './types';
import { LITRES_PER_US_GALLON, litresPerGallon } from '../../../lib/fuelUnits';
import { nonNegative } from '../../../lib/nonNegative';
import { CO2_PER_KWH } from '../SolarCalculator/types';

// Average CO2 emissions per gallon of gas (lbs)
const CO2_PER_GALLON = 19.6;
// Conversion factors
const LBS_TO_KG = 0.453592;

export function calculateEVvsGas(inputs: EVvsGasInputs): EVvsGasResult {
  const {
    currency,
    evPrice,
    gasPrice,
    annualMiles: typedMiles,
    yearsOwnership,
    evEfficiency,
    electricityRate,
    homeChargingPercent,
    publicChargingRate,
    gasMpg,
    gasPerGallon,
    evMaintenanceYearly,
    gasMaintenanceYearly,
    evTaxCredit: typedCredit,
    evInsuranceYearly,
    gasInsuranceYearly,
    useMetric,
  } = nonNegative(inputs);

  const annualMiles = Math.max(0, typedMiles);
  const evTaxCredit = Math.min(typedCredit, evPrice);

  // Calculate yearly fuel costs
  const kWhNeeded = evEfficiency > 0 ? annualMiles / evEfficiency : 0;
  const homeKwh = kWhNeeded * (homeChargingPercent / 100);
  const publicKwh = kWhNeeded * (1 - homeChargingPercent / 100);
  const evFuelYearly = homeKwh * electricityRate + publicKwh * publicChargingRate;

  // For gas: if useMetric, gasPerGallon is actually per liter
  let litersNeeded: number;
  let gasFuelYearly: number;

  if (useMetric) {
    // The metric labels ask for km and km/L, so annualMiles and gasMpg already hold those
    litersNeeded = gasMpg > 0 ? annualMiles / gasMpg : 0;
    gasFuelYearly = litersNeeded * gasPerGallon;
  } else {
    const gallonsNeeded = gasMpg > 0 ? annualMiles / gasMpg : 0;
    litersNeeded = gallonsNeeded * litresPerGallon(currency);
    gasFuelYearly = gallonsNeeded * gasPerGallon;
  }

  // Calculate total costs over ownership period
  const evCosts: CostBreakdown = {
    purchase: evPrice,
    incentives: 0 - evTaxCredit, // 0 - x keeps zero from showing as -$0
    fuel: evFuelYearly * yearsOwnership,
    maintenance: evMaintenanceYearly * yearsOwnership,
    insurance: evInsuranceYearly * yearsOwnership,
    total: 0,
  };
  evCosts.total =
    evCosts.purchase + evCosts.incentives + evCosts.fuel + evCosts.maintenance + evCosts.insurance;

  const gasCosts: CostBreakdown = {
    purchase: gasPrice,
    incentives: 0,
    fuel: gasFuelYearly * yearsOwnership,
    maintenance: gasMaintenanceYearly * yearsOwnership,
    insurance: gasInsuranceYearly * yearsOwnership,
    total: 0,
  };
  gasCosts.total = gasCosts.purchase + gasCosts.fuel + gasCosts.maintenance + gasCosts.insurance;

  const totalSavings = gasCosts.total - evCosts.total;
  const savingsPerYear = yearsOwnership > 0 ? totalSavings / yearsOwnership : 0;
  const savingsPerMonth = savingsPerYear / 12;

  // Calculate break-even point
  const upfrontDiff = evPrice - evTaxCredit - gasPrice;
  const yearlyOperationalSavings =
    gasFuelYearly -
    evFuelYearly +
    (gasMaintenanceYearly - evMaintenanceYearly) +
    (gasInsuranceYearly - evInsuranceYearly);

  let breakEvenYears = 0; // An EV that costs no more to buy or to run is ahead from the first day
  if (upfrontDiff > 0 || (upfrontDiff === 0 && yearlyOperationalSavings < 0)) {
    breakEvenYears =
      yearlyOperationalSavings > 0 ? upfrontDiff / yearlyOperationalSavings : Infinity;
  }

  const gasAheadAfterYears =
    upfrontDiff < 0 && yearlyOperationalSavings < 0
      ? Math.round((upfrontDiff / yearlyOperationalSavings) * 10) / 10
      : -1;

  // Determine better choice
  let betterChoice: 'ev' | 'gas' | 'equal';
  if (Math.abs(totalSavings) < 100) {
    betterChoice = 'equal';
  } else {
    betterChoice = totalSavings > 0 ? 'ev' : 'gas';
  }

  // Calculate CO2 savings (in lbs, convert to kg if metric)
  const gasCO2Yearly = (litersNeeded / LITRES_PER_US_GALLON) * CO2_PER_GALLON;
  const evCO2Yearly = kWhNeeded * CO2_PER_KWH;
  let co2Saved = (gasCO2Yearly - evCO2Yearly) * yearsOwnership;

  if (useMetric) {
    co2Saved = co2Saved * LBS_TO_KG;
  }

  // Yearly cost comparison for chart
  const yearlyCostComparison = [];
  let evRunning = evPrice - evTaxCredit;
  let gasRunning = gasPrice;

  for (let year = 1; year <= yearsOwnership; year++) {
    evRunning += evFuelYearly + evMaintenanceYearly + evInsuranceYearly;
    gasRunning += gasFuelYearly + gasMaintenanceYearly + gasInsuranceYearly;
    yearlyCostComparison.push({
      year,
      evTotal: Math.round(evRunning),
      gasTotal: Math.round(gasRunning),
    });
  }

  return {
    evCosts,
    gasCosts,
    totalSavings: Math.round(totalSavings),
    savingsPerYear: Math.round(savingsPerYear),
    savingsPerMonth: Math.round(savingsPerMonth),
    breakEvenYears: breakEvenYears === Infinity ? -1 : Math.round(breakEvenYears * 10) / 10,
    gasAheadAfterYears,
    betterChoice,
    co2Saved: Math.round(co2Saved),
    yearlyCostComparison,
  };
}
