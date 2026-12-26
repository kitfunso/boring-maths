/** Singapore CPF rates by calendar year, Ordinary Wages up to the $8,000 ceiling; Additional Wages (bonuses) use a separate annual ceiling and are not modelled. */

import { rateYear, type RateYear } from '../../../lib/rateYear';

export const CPF_OW_CEILING = 8000;
export const CPF_MIN_WAGE = 50; // no CPF at all up to this monthly wage
export const CPF_GRADUATED_LOWER = 500;
export const CPF_GRADUATED_UPPER = 750;

export interface CpfAgeBandRates {
  label: string;
  totalRate: number;
  employeeRate: number;
  employerRate: number;
  maxEmployeeMonthly: number;
}

const Y2026 = {
  upTo55: {
    label: '55 and below',
    totalRate: 0.37,
    employeeRate: 0.2,
    employerRate: 0.17,
    maxEmployeeMonthly: 1600,
  },
  above55To60: {
    label: 'Above 55 to 60',
    totalRate: 0.34,
    employeeRate: 0.18,
    employerRate: 0.16,
    maxEmployeeMonthly: 1440,
  },
  above60To65: {
    label: 'Above 60 to 65',
    totalRate: 0.25,
    employeeRate: 0.125,
    employerRate: 0.125,
    maxEmployeeMonthly: 1000,
  },
  above65To70: {
    label: 'Above 65 to 70',
    totalRate: 0.165,
    employeeRate: 0.075,
    employerRate: 0.09,
    maxEmployeeMonthly: 600,
  },
  above70: {
    label: 'Above 70',
    totalRate: 0.125,
    employeeRate: 0.05,
    employerRate: 0.075,
    maxEmployeeMonthly: 400,
  },
} as const satisfies Record<string, CpfAgeBandRates>;

export type CpfAgeBandKey = keyof typeof Y2026;

// The ceiling stays at $8,000 in 2027; only the bands from 55 to 65 change.
export const CPF_AGE_BANDS: Record<RateYear, Record<CpfAgeBandKey, CpfAgeBandRates>> = {
  2026: Y2026,
  2027: {
    ...Y2026,
    above55To60: {
      label: 'Above 55 to 60',
      totalRate: 0.355,
      employeeRate: 0.19,
      employerRate: 0.165,
      maxEmployeeMonthly: 1520,
    },
    above60To65: {
      label: 'Above 60 to 65',
      totalRate: 0.26,
      employeeRate: 0.13,
      employerRate: 0.13,
      maxEmployeeMonthly: 1040,
    },
  },
};

/** 0.125 gives 12.5, for page copy. */
export const ratePercent = (rate: number): number => Math.round(rate * 1000) / 10;

export interface SingaporeTakeHomeInputs {
  monthlyGrossWage: number;
  ageBand: CpfAgeBandKey;
}

export interface SingaporeTakeHomeResult {
  monthlyGrossWage: number;
  employeeCpf: number;
  employerCpf: number;
  monthlyTakeHome: number;
  annualTakeHome: number;
  effectiveCpfRate: number;
}

export function getDefaultInputs(): SingaporeTakeHomeInputs {
  return { monthlyGrossWage: 5000, ageBand: 'upTo55' };
}

// Clears float noise before a whole-dollar step, so 0.18 x 5,000 cannot land on 899.
const clean = (v: number) => Number(v.toFixed(6));

function employeeShareBeforeRounding(wage: number, band: CpfAgeBandRates): number {
  const cappedWage = Math.min(wage, CPF_OW_CEILING);
  if (cappedWage <= CPF_GRADUATED_LOWER) return 0;
  if (cappedWage <= CPF_GRADUATED_UPPER) {
    // CPF phases every band in at 3 times its full rate, so the two meet at $750.
    return 3 * band.employeeRate * (cappedWage - CPF_GRADUATED_LOWER);
  }
  return band.employeeRate * cappedWage;
}

/** CPF Board drops the cents of the employee's share. */
export function calculateEmployeeCpfContribution(wage: number, band: CpfAgeBandRates): number {
  return Math.floor(clean(employeeShareBeforeRounding(wage, band)));
}

/** CPF Board rounds the total to the nearest dollar; the employer pays what the employee does not. */
export function calculateEmployerCpfContribution(wage: number, band: CpfAgeBandRates): number {
  if (wage <= CPF_MIN_WAGE) return 0;
  const total =
    band.employerRate * Math.min(wage, CPF_OW_CEILING) + employeeShareBeforeRounding(wage, band);
  return Math.round(clean(total)) - calculateEmployeeCpfContribution(wage, band);
}

export function calculateSingaporeTakeHome(
  inputs: SingaporeTakeHomeInputs,
  year: RateYear = rateYear()
): SingaporeTakeHomeResult {
  const wage = Math.max(0, inputs.monthlyGrossWage || 0);
  const bands = CPF_AGE_BANDS[year];
  const band = bands[inputs.ageBand] ?? bands.upTo55;

  const employeeCpf = calculateEmployeeCpfContribution(wage, band);
  const employerCpf = calculateEmployerCpfContribution(wage, band);
  const monthlyTakeHome = wage - employeeCpf;
  const annualTakeHome = monthlyTakeHome * 12;
  const effectiveCpfRate = wage > 0 ? (employeeCpf / wage) * 100 : 0;

  const round2 = (v: number) => Math.round(v * 100) / 100;

  return {
    monthlyGrossWage: round2(wage),
    employeeCpf: round2(employeeCpf),
    employerCpf: round2(employerCpf),
    monthlyTakeHome: round2(monthlyTakeHome),
    annualTakeHome: round2(annualTakeHome),
    effectiveCpfRate: round2(effectiveCpfRate),
  };
}
