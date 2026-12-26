/**
 * Ireland Take-Home Pay Calculator
 *
 * Single person, Class A employee, no pension, standard tax credits.
 * All statutory figures are stated with their year in the page FAQ so the page is self-verifying.
 */

import { rateYear, type RateYear } from '../../../lib/rateYear';

interface IrelandRates {
  readonly standardRateBand: number; // 20% up to this, 40% above
  readonly personalCredit: number;
  readonly payeCredit: number;
  readonly uscBand2Ceiling: number; // 2% on the slice above band 1
  readonly prsiFromJanuary: number; // Class A employee
  readonly prsiFromOctober: number;
}

// Budget 2027 (citizensinformation.ie); PRSI steps from the Social Welfare Act 24 of 2024, section 3
export const IRELAND_RATES: Record<RateYear, IrelandRates> = {
  2026: {
    standardRateBand: 44000,
    personalCredit: 2000,
    payeCredit: 2000,
    uscBand2Ceiling: 28700,
    prsiFromJanuary: 0.042,
    prsiFromOctober: 0.0435,
  },
  2027: {
    standardRateBand: 46500,
    personalCredit: 2125,
    payeCredit: 2125,
    uscBand2Ceiling: 30300,
    prsiFromJanuary: 0.0435,
    prsiFromOctober: 0.045,
  },
};

export const LOWER_TAX_RATE = 0.2;
export const HIGHER_TAX_RATE = 0.4;

// Universal Social Charge (USC), the same in 2026 and 2027 apart from the band 2 ceiling
export const USC_EXEMPTION_THRESHOLD = 13000; // exempt if gross at or below this
export const USC_BAND_1_CEILING = 12012; // 0.5%
export const USC_BAND_3_CEILING = 70044; // 3% on the slice above band 2
// 8% on the balance above band 3
export const USC_RATE_1 = 0.005;
export const USC_RATE_2 = 0.02;
export const USC_RATE_3 = 0.03;
export const USC_RATE_4 = 0.08;

// PRSI (Class A employee)
export const PRSI_WEEKLY_EXEMPTION = 352; // no PRSI if weekly earnings at or below this
export const WEEKS_PER_YEAR = 52;
/** Full-year rate: nine months at the January rate and three at the rate from 1 October. */
export function blendedPrsiRate(year: RateYear = rateYear()): number {
  const { prsiFromJanuary, prsiFromOctober } = IRELAND_RATES[year];
  return (9 * prsiFromJanuary + 3 * prsiFromOctober) / 12;
}
/** 0.043875 gives "4.3875%". */
export const percentText = (rate: number): string => `${Number((rate * 100).toFixed(4))}%`;

// Weekly PRSI credit (subclass AX): 12 euro, cut by one sixth of weekly pay above 352.01
export const PRSI_CREDIT_MAX_WEEKLY = 12;
export const PRSI_CREDIT_START = 352.01;
export const PRSI_CREDIT_TAPER = 6;

export interface IrelandSalaryInputs {
  grossAnnualSalary: number;
}

export interface IrelandSalaryResult {
  grossAnnualSalary: number;
  incomeTax: number;
  usc: number;
  prsi: number;
  totalDeductions: number;
  netAnnual: number;
  netMonthly: number;
  effectiveRate: number; // percent of gross taken in tax/USC/PRSI
}

export function getDefaultInputs(): IrelandSalaryInputs {
  return {
    grossAnnualSalary: 50000,
  };
}

/**
 * Income tax: 20% on the standard rate band, 40% above, then reduce by the
 * combined personal and PAYE tax credits, floored at zero.
 */
function calculateIncomeTax(gross: number, year: RateYear): number {
  const { standardRateBand, personalCredit, payeCredit } = IRELAND_RATES[year];
  const grossTax =
    gross <= standardRateBand
      ? gross * LOWER_TAX_RATE
      : standardRateBand * LOWER_TAX_RATE + (gross - standardRateBand) * HIGHER_TAX_RATE;
  return Math.max(0, grossTax - personalCredit - payeCredit);
}

/**
 * USC: exempt entirely if gross is at or below the exemption threshold,
 * otherwise charged progressively on the full gross across four bands.
 */
function calculateUSC(gross: number, year: RateYear): number {
  if (gross <= USC_EXEMPTION_THRESHOLD) return 0;
  const band2 = IRELAND_RATES[year].uscBand2Ceiling;

  let usc = 0;
  usc += Math.min(gross, USC_BAND_1_CEILING) * USC_RATE_1;
  if (gross > USC_BAND_1_CEILING) {
    usc += (Math.min(gross, band2) - USC_BAND_1_CEILING) * USC_RATE_2;
  }
  if (gross > band2) {
    usc += (Math.min(gross, USC_BAND_3_CEILING) - band2) * USC_RATE_3;
  }
  if (gross > USC_BAND_3_CEILING) {
    usc += (gross - USC_BAND_3_CEILING) * USC_RATE_4;
  }
  return usc;
}

/**
 * PRSI (Class A employee): nil if weekly earnings are at or below the exemption,
 * otherwise the blended full-year rate on the full gross, less the weekly PRSI
 * credit (12 euro, falling by one sixth of weekly pay above 352.01; nil from 424).
 */
function calculatePRSI(gross: number, year: RateYear): number {
  const weeklyEarnings = gross / WEEKS_PER_YEAR;
  if (weeklyEarnings <= PRSI_WEEKLY_EXEMPTION) return 0;
  const taper = Math.max(0, weeklyEarnings - PRSI_CREDIT_START) / PRSI_CREDIT_TAPER;
  const weeklyCredit = Math.max(0, PRSI_CREDIT_MAX_WEEKLY - taper);
  return Math.max(0, gross * blendedPrsiRate(year) - weeklyCredit * WEEKS_PER_YEAR);
}

export function calculateIrelandSalary(
  inputs: IrelandSalaryInputs,
  year: RateYear = rateYear()
): IrelandSalaryResult {
  const gross = Math.max(0, inputs.grossAnnualSalary || 0);

  const incomeTax = calculateIncomeTax(gross, year);
  const usc = calculateUSC(gross, year);
  const prsi = calculatePRSI(gross, year);

  const totalDeductions = incomeTax + usc + prsi;
  const netAnnual = gross - totalDeductions;
  const netMonthly = netAnnual / 12;
  const effectiveRate = gross > 0 ? (totalDeductions / gross) * 100 : 0;

  const round2 = (v: number) => Math.round(v * 100) / 100;

  return {
    grossAnnualSalary: round2(gross),
    incomeTax: round2(incomeTax),
    usc: round2(usc),
    prsi: round2(prsi),
    totalDeductions: round2(totalDeductions),
    netAnnual: round2(netAnnual),
    netMonthly: round2(netMonthly),
    effectiveRate: round2(effectiveRate),
  };
}
