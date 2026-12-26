/** Germany Net Salary (Brutto-Netto) Calculator - pure logic. Tax class I estimate; methodology in docs/ARCHITECTURE.md. No financial advice. */

import { rateYear, type RateYear } from '../../../lib/rateYear';

interface SocialLimits {
  readonly rvAlvCeiling: number;
  readonly kvPvCeiling: number;
  readonly pvChildlessSurcharge: number;
  /** Monthly pay up to which a job is a mini-job (SGB IV section 8). */
  readonly miniJobLimit: number;
  /** Factor F of the midi-job formula (SGB IV section 20). */
  readonly midijobFactor: number;
}

// 2027: BR-Drs. 576/26 (ceilings), 727/26 (care surcharge, passed on 18 December 2026); mini-job limit
// 14.60 x 130 / 3 and factor F 32.5 / 42.3, because the flat health rate of a mini-job goes up (Haufe).
export const SOCIAL_LIMITS: Record<RateYear, SocialLimits> = {
  2026: {
    rvAlvCeiling: 101400,
    kvPvCeiling: 69750,
    pvChildlessSurcharge: 0.006,
    miniJobLimit: 603,
    midijobFactor: 0.6619,
  },
  2027: {
    rvAlvCeiling: 106200,
    kvPvCeiling: 76500,
    pvChildlessSurcharge: 0.009,
    miniJobLimit: 633,
    midijobFactor: 0.7683,
  },
};

// Employee rates, the same in 2026 and 2027 (derivation: docs/ARCHITECTURE.md).
export const RV_EMPLOYEE_RATE = 0.093;
export const ALV_EMPLOYEE_RATE = 0.013;
export const KV_EMPLOYEE_RATE = 0.0875;
export const PV_EMPLOYEE_RATE = 0.018;

const MIDIJOB_LIMIT = 2000; // A month, SGB IV section 20; the same in both years
const MINIJOB_PENSION_RATE = 0.036;

// Only the reduced health rate (7.0% plus the supplement) comes off taxable pay, EStG section 39b.
const KV_DEDUCTIBLE_RATE = 0.0845;

// Employee lump-sum allowance (Arbeitnehmer-Pauschbetrag / Werbungskostenpauschale).
export const ARBEITNEHMER_PAUSCHBETRAG = 1230;
const SONDERAUSGABEN_PAUSCHBETRAG = 36;

// Section 32a EStG as in force since 2026: the 2027 income tax reform is not law yet, so no year key.
export const TARIFF_YEAR: RateYear = 2026;
export const GRUNDFREIBETRAG = 12348;
export const ZONE2_LIMIT = 17799;
export const ZONE3_LIMIT = 69878;
export const ZONE4_LIMIT = 277825;

// Solidaritaetszuschlag (single).
export const SOLI_RATE = 0.055;
export const SOLI_FREIGRENZE_SINGLE = 20350; // No soli if income tax at or below this.
export const SOLI_MILDERUNG_RATE = 0.119; // Phase-in (Milderungszone) on the excess.

// Kirchensteuer: 9% of income tax in most states (8% in Bavaria and Baden-Wuerttemberg).
export const CHURCH_TAX_RATE = 0.09;

export interface GermanySalaryInputs {
  /** Gross annual salary (Bruttojahresgehalt) in EUR. */
  readonly grossAnnualSalary: number;
  /** Whether church tax (Kirchensteuer) applies. */
  readonly churchTax: boolean;
  /** Whether the employee is childless and aged 23+; adds the long-term care surcharge. Defaults true (most conservative net). */
  readonly childless: boolean;
}

export interface GermanySalaryResult {
  /** Gross annual salary echoed back. */
  readonly grossAnnual: number;
  /** Net annual salary after all deductions. */
  readonly netAnnual: number;
  /** Net monthly salary (netAnnual / 12). */
  readonly netMonthly: number;
  /** Income tax (Lohnsteuer/Einkommensteuer) for the year. */
  readonly incomeTax: number;
  /** Solidarity surcharge (Solidaritaetszuschlag). */
  readonly soli: number;
  /** Church tax (Kirchensteuer), 0 if not applicable. */
  readonly churchTax: number;
  /** Pension insurance employee share (Rentenversicherung). */
  readonly pension: number;
  /** Health insurance employee share (Krankenversicherung). */
  readonly health: number;
  /** Unemployment insurance employee share (Arbeitslosenversicherung). */
  readonly unemployment: number;
  /** Long-term care insurance employee share (Pflegeversicherung). */
  readonly care: number;
  /** Total employee social insurance contributions. */
  readonly socialTotal: number;
  /** Total of all deductions (tax + soli + church + social). */
  readonly totalDeductions: number;
  /** Taxable income used for the section 32a calculation (zvE). */
  readonly taxableIncome: number;
  /** Effective deduction rate as a percentage of gross. */
  readonly effectiveRate: number;
}

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/** Income tax under EStG section 32a; input and result are floored to whole euros. */
export function calculateEinkommensteuer(taxableIncome: number): number {
  const x = Math.floor(Math.max(0, taxableIncome));
  let tax: number;

  if (x <= GRUNDFREIBETRAG) {
    tax = 0;
  } else if (x <= ZONE2_LIMIT) {
    const y = (x - GRUNDFREIBETRAG) / 10000;
    tax = (914.51 * y + 1400) * y;
  } else if (x <= ZONE3_LIMIT) {
    const z = (x - ZONE2_LIMIT) / 10000;
    tax = (173.1 * z + 2397) * z + 1034.87;
  } else if (x <= ZONE4_LIMIT) {
    tax = 0.42 * x - 11135.63;
  } else {
    tax = 0.45 * x - 19470.38;
  }

  return Math.floor(tax);
}

/** Yearly pay that contributions are charged on in a midi-job: for the employee share, and in full. */
function midijobBases(
  gross: number,
  { miniJobLimit, midijobFactor }: SocialLimits
): { employee: number; full: number } {
  const above = ((gross / 12 - miniJobLimit) * MIDIJOB_LIMIT) / (MIDIJOB_LIMIT - miniJobLimit);
  const lower = ((MIDIJOB_LIMIT - gross / 12) * miniJobLimit) / (MIDIJOB_LIMIT - miniJobLimit);
  return { employee: above * 12, full: (above + lower * midijobFactor) * 12 };
}

/** Total employee social insurance for the year; each branch capped at its own contribution ceiling. */
function calculateSocial(
  gross: number,
  childless: boolean,
  limits: SocialLimits
): {
  pension: number;
  unemployment: number;
  health: number;
  care: number;
} {
  if (gross <= limits.miniJobLimit * 12) {
    return { pension: gross * MINIJOB_PENSION_RATE, unemployment: 0, health: 0, care: 0 };
  }
  const { employee, full } =
    gross <= MIDIJOB_LIMIT * 12 ? midijobBases(gross, limits) : { employee: gross, full: gross };
  const rvBase = Math.min(employee, limits.rvAlvCeiling);
  const kvBase = Math.min(employee, limits.kvPvCeiling);

  const pension = rvBase * RV_EMPLOYEE_RATE;
  const unemployment = rvBase * ALV_EMPLOYEE_RATE;
  const health = kvBase * KV_EMPLOYEE_RATE;
  // The childless surcharge has no employer share, so it is charged on the full base
  const surcharge = childless
    ? Math.min(full, limits.kvPvCeiling) * limits.pvChildlessSurcharge
    : 0;
  const care = kvBase * PV_EMPLOYEE_RATE + surcharge;

  return { pension, unemployment, health, care };
}

/** Insurance that comes off taxable pay in payroll (Vorsorgepauschale), rounded up to whole euros. */
function calculateVorsorgepauschale(
  gross: number,
  childless: boolean,
  limits: SocialLimits
): number {
  const rvBase = Math.min(gross, limits.rvAlvCeiling);
  const careRate = PV_EMPLOYEE_RATE + (childless ? limits.pvChildlessSurcharge : 0);
  const healthAndCare = Math.min(gross, limits.kvPvCeiling) * (KV_DEDUCTIBLE_RATE + careRate);
  // Unemployment insurance only counts while health, care and unemployment are under 1,900
  const other = Math.max(healthAndCare, Math.min(1900, healthAndCare + rvBase * ALV_EMPLOYEE_RATE));
  return Math.ceil(roundTo(rvBase * RV_EMPLOYEE_RATE + other, 2));
}

/** Solidarity surcharge for a single taxpayer: none below the Freigrenze, gentler phase-in (Milderungszone) above it. */
export function calculateSoli(incomeTax: number): number {
  if (incomeTax <= SOLI_FREIGRENZE_SINGLE) return 0;
  const full = SOLI_RATE * incomeTax;
  const milderung = SOLI_MILDERUNG_RATE * (incomeTax - SOLI_FREIGRENZE_SINGLE);
  return Math.min(full, milderung);
}

/** Estimate German net salary for tax class I. */
export function calculateGermanySalary(
  inputs: GermanySalaryInputs,
  year: RateYear = rateYear()
): GermanySalaryResult {
  const gross = Math.max(0, inputs.grossAnnualSalary || 0);
  const childless = inputs.childless;
  const limits = SOCIAL_LIMITS[year];

  const { pension, unemployment, health, care } = calculateSocial(gross, childless, limits);
  const socialTotal = pension + unemployment + health + care;

  const taxableIncome = Math.max(
    0,
    gross -
      calculateVorsorgepauschale(gross, childless, limits) -
      ARBEITNEHMER_PAUSCHBETRAG -
      SONDERAUSGABEN_PAUSCHBETRAG
  );

  const incomeTax = calculateEinkommensteuer(taxableIncome);
  const soli = calculateSoli(incomeTax);
  const churchTax = inputs.churchTax ? incomeTax * CHURCH_TAX_RATE : 0;

  const totalDeductions = incomeTax + soli + churchTax + socialTotal;
  const netAnnual = gross - totalDeductions;
  const netMonthly = netAnnual / 12;
  const effectiveRate = gross > 0 ? (totalDeductions / gross) * 100 : 0;

  return {
    grossAnnual: gross,
    netAnnual: roundTo(netAnnual, 2),
    netMonthly: roundTo(netMonthly, 2),
    incomeTax: roundTo(incomeTax, 2),
    soli: roundTo(soli, 2),
    churchTax: roundTo(churchTax, 2),
    pension: roundTo(pension, 2),
    health: roundTo(health, 2),
    unemployment: roundTo(unemployment, 2),
    care: roundTo(care, 2),
    socialTotal: roundTo(socialTotal, 2),
    totalDeductions: roundTo(totalDeductions, 2),
    taxableIncome: roundTo(taxableIncome, 2),
    effectiveRate: roundTo(effectiveRate, 1),
  };
}

export function getDefaultInputs(): GermanySalaryInputs {
  return {
    grossAnnualSalary: 60000,
    churchTax: false,
    childless: true,
  };
}
