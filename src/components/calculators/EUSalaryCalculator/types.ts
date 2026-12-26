/**
 * EU Salary Calculator Types
 * Simplified tax calculations for EU countries. Belgium goes by income year; France's scale of a
 * year taxes the income of the year before. Sources are listed on the calculator page.
 */

import { rateYear, type RateYear } from '../../../lib/rateYear';
import { calculateIrelandSalary } from '../IrelandSalaryCalculator/calculations';
import { calculateGermanySalary } from '../GermanySalaryCalculator/calculations';
import {
  austriaTaxes,
  belgiumTaxes,
  denmarkTaxes,
  franceTaxes,
  italyTaxes,
  netherlandsTaxes,
  portugalTaxes,
  spainTaxes,
  swedenTaxes,
  type SalaryTaxes,
  type TaxBand,
} from './models';

interface EUCountryBase {
  code: string;
  name: string;
  currency: string;
  // Set while the next year's figures are not official: the country stays on this year's rates
  heldAt?: RateYear;
}

export interface BandCountryTax extends EUCountryBase {
  // Simplified progressive tax brackets
  taxBrackets: TaxBand[];
  // Social security (employee portion, simplified)
  socialSecurityRate: number;
  socialSecurityCap?: Record<RateYear, number>;
  // Percent of the whole salary, on top of the capped rate
  socialSecurityUncappedRate?: number;
  // Non-deductible levy on pay after social security, e.g. Poland's 9% health contribution
  healthContributionRate?: number;
  // Flat-rate work expenses off pay after social security, before the brackets (rate in percent, capped)
  employeeExpenseDeduction?: { rate: number; cap: number };
}

// Countries with their own rules (models.ts), or with a full calculator on the site, which is reused
export interface DetailedCountryTax extends EUCountryBase {
  detailedModel: (gross: number, year: RateYear) => SalaryTaxes;
}

export type EUCountryTax = BandCountryTax | DetailedCountryTax;

export const EU_TAX_DATA: EUCountryTax[] = [
  {
    code: 'DE',
    name: 'Germany',
    currency: 'EUR',
    // Tax class I, no church tax, childless: the Germany calculator's defaults
    detailedModel: (gross, year) => {
      const r = calculateGermanySalary(
        { grossAnnualSalary: gross, churchTax: false, childless: true },
        year
      );
      return { socialSecurity: r.socialTotal, incomeTax: r.incomeTax + r.soli };
    },
  },
  {
    code: 'FR',
    name: 'France',
    currency: 'EUR',
    detailedModel: franceTaxes,
  },
  {
    code: 'NL',
    name: 'Netherlands',
    currency: 'EUR',
    detailedModel: netherlandsTaxes,
  },
  {
    code: 'ES',
    name: 'Spain',
    currency: 'EUR',
    detailedModel: spainTaxes,
  },
  {
    code: 'IT',
    name: 'Italy',
    currency: 'EUR',
    heldAt: 2026, // Budget 2027 and the INPS ceilings were not out on 24 December 2026
    detailedModel: italyTaxes,
  },
  {
    code: 'PT',
    name: 'Portugal',
    currency: 'EUR',
    heldAt: 2026, // Budget law 2027 and the IAS order were not out on 24 December 2026
    detailedModel: portugalTaxes,
  },
  {
    code: 'IE',
    name: 'Ireland',
    currency: 'EUR',
    detailedModel: (gross, year) => {
      const r = calculateIrelandSalary({ grossAnnualSalary: gross }, year);
      return { socialSecurity: r.prsi, incomeTax: r.incomeTax + r.usc };
    },
  },
  {
    code: 'BE',
    name: 'Belgium',
    currency: 'EUR',
    heldAt: 2026, // Indexed amounts of income year 2027 were not out on 24 December 2026
    detailedModel: belgiumTaxes,
  },
  {
    code: 'AT',
    name: 'Austria',
    currency: 'EUR',
    detailedModel: austriaTaxes,
  },
  {
    code: 'PL',
    name: 'Poland',
    currency: 'PLN',
    taxBrackets: [
      { threshold: 30000, rate: 0 }, // 3,600 tax-reducing amount / 12%
      { threshold: 120000, rate: 12 },
      { threshold: 1000000, rate: 32 },
      { threshold: Infinity, rate: 36 }, // 32 plus the 4% solidarity levy (PIT act article 30h)
    ],
    // Pension 9.76 and disability 1.50 stop at the yearly cap (2027: M.P. 2026 poz. 1098); sickness 2.45 does not
    socialSecurityRate: 11.26,
    socialSecurityCap: { 2026: 282600, 2027: 300990 },
    socialSecurityUncappedRate: 2.45,
    healthContributionRate: 9,
    // Standard employee costs: 250 zl a month, at most 3,000 a year for one job (podatki.gov.pl)
    employeeExpenseDeduction: { rate: 100, cap: 3000 },
  },
  {
    code: 'SE',
    name: 'Sweden',
    currency: 'SEK',
    detailedModel: swedenTaxes,
  },
  {
    code: 'DK',
    name: 'Denmark',
    currency: 'DKK',
    detailedModel: denmarkTaxes,
  },
];

/** The year whose rates a country uses: the one asked for, or an earlier one while it is held. */
export const countryRateYear = (country: EUCountryTax, year: RateYear = rateYear()): RateYear =>
  country.heldAt && country.heldAt < year ? country.heldAt : year;

export interface SalaryInputs {
  grossSalary: number;
  countryCode: string;
}

export interface SalaryResult {
  country: EUCountryTax;
  rateYear: RateYear;
  grossSalary: number;
  socialSecurity: number;
  incomeTax: number;
  totalDeductions: number;
  netSalary: number;
  effectiveTaxRate: number;
  monthlyNet: number;
}

/** Example salary for each currency: the worked cases in eu-salary.test.ts */
export const EXAMPLE_SALARY: Record<string, number> = {
  EUR: 50000,
  PLN: 120000,
  SEK: 500000,
  DKK: 600000,
};

export function getDefaultInputs(): SalaryInputs {
  return {
    grossSalary: EXAMPLE_SALARY.EUR,
    countryCode: 'DE',
  };
}
