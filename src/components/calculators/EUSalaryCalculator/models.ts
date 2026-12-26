/**
 * Countries whose rules do not fit one contribution rate plus one band table.
 * Each model covers a single employee under pension age with no other income.
 */

import type { RateYear } from '../../../lib/rateYear';
import { calculateFranceSalary } from '../FranceSalaryCalculator/calculations';

export interface TaxBand {
  threshold: number;
  rate: number;
}

export interface SalaryTaxes {
  socialSecurity: number;
  incomeTax: number;
}

export function bandTax(amount: number, brackets: readonly TaxBand[]): number {
  let remaining = Math.max(0, amount);
  let tax = 0;
  let previousThreshold = 0;

  for (const bracket of brackets) {
    if (remaining <= 0) break;

    const taxableInBracket = Math.min(remaining, bracket.threshold - previousThreshold);

    if (taxableInBracket > 0) {
      tax += taxableInBracket * (bracket.rate / 100);
      remaining -= taxableInBracket;
    }

    previousThreshold = bracket.threshold;
  }

  return tax;
}

/** A credit of `amount`, changing by `rate` for each euro of pay above `from`. */
interface CreditStep {
  from: number;
  amount: number;
  rate: number;
}

interface NetherlandsRates {
  bands: readonly TaxBand[];
  general: CreditStep;
  labour: readonly CreditStep[];
}

// belastingdienst.nl: box 1 and the two tax credit tables of each year
export const NL_RATES: Record<RateYear, NetherlandsRates> = {
  2026: {
    bands: [
      { threshold: 38883, rate: 8.1 },
      { threshold: 78426, rate: 37.56 },
      { threshold: Infinity, rate: 49.5 },
    ],
    general: { from: 29736, amount: 3115, rate: -0.06398 },
    labour: [
      { from: 0, amount: 0, rate: 0.08324 },
      { from: 11965, amount: 996, rate: 0.31009 },
      { from: 25845, amount: 5300, rate: 0.0195 },
      { from: 45592, amount: 5685, rate: -0.0651 },
    ],
  },
  2027: {
    bands: [
      { threshold: 39337, rate: 8.19 },
      { threshold: 80819, rate: 38.02 },
      { threshold: Infinity, rate: 49.5 },
    ],
    general: { from: 30910, amount: 3164, rate: -0.0634 },
    labour: [
      { from: 0, amount: 0, rate: 0.08273 },
      { from: 12438, amount: 1029, rate: 0.30297 },
      { from: 26865, amount: 5400, rate: 0.01869 },
      { from: 47784, amount: 5791, rate: -0.0651 },
    ],
  },
};
export const NL_PREMIUM_RATE = 27.65; // On the first band, on top of its tax rate; the same in both years

const creditAt = (gross: number, step: CreditStep): number =>
  Math.max(0, step.amount + step.rate * Math.max(0, gross - step.from));

export function netherlandsTaxes(gross: number, year: RateYear): SalaryTaxes {
  const { bands, general, labour } = NL_RATES[year];
  const labourStep = labour.findLast((step) => gross > step.from) ?? labour[0];
  const credits = creditAt(gross, general) + creditAt(gross, labourStep);
  // Each credit has a tax part and a premium part, in the ratio of the first-band rates
  const taxShare = bands[0].rate / (bands[0].rate + NL_PREMIUM_RATE);
  const premiums = (Math.min(gross, bands[0].threshold) * NL_PREMIUM_RATE) / 100;
  return {
    socialSecurity: Math.max(0, premiums - credits * (1 - taxShare)),
    incomeTax: Math.max(0, bandTax(gross, bands) - credits * taxShare),
  };
}

// CIRS article 68 as cut by Decree-Law 212/2026 for all 2026 income, plus the article 68-A
// solidarity rates: 2.5 points from 80,000 to 250,000 and 5 points above
const PT_BANDS: readonly TaxBand[] = [
  { threshold: 8342, rate: 12.2 },
  { threshold: 12587, rate: 15.2 },
  { threshold: 17838, rate: 20.7 },
  { threshold: 23089, rate: 23.6 },
  { threshold: 29397, rate: 30.6 },
  { threshold: 43090, rate: 34.6 },
  { threshold: 46566, rate: 43.1 },
  { threshold: 80000, rate: 44.6 },
  { threshold: 86634, rate: 47.1 },
  { threshold: 250000, rate: 50.5 },
  { threshold: Infinity, rate: 53 },
];
const PT_FIXED_DEDUCTION = 8.54 * 537.13; // CIRS article 25: 8.54 x IAS 2026
const PT_MINIMUM = 12880; // 2026 minimum wage for a year, which stays free of tax
const PT_GENERAL_CREDIT = 250; // article 78-B, general household spending; article 70 counts on it

/** Extra allowance that keeps low pay free of tax (minimo de existencia, CIRS article 70). */
function portugalLowPayAllowance(gross: number, deduction: number): number {
  const firstBand = PT_BANDS[0].threshold;
  const firstRate = PT_BANDS[0].rate / 100;
  const limit = PT_MINIMUM - PT_GENERAL_CREDIT / (firstRate * 3.6) + firstBand / 3.6;
  const target =
    gross <= limit
      ? PT_MINIMUM - 2.6 * Math.max(0, gross - PT_MINIMUM) - PT_GENERAL_CREDIT / firstRate
      : limit - firstBand - 1.35 * (gross - limit);
  return Math.max(0, target - deduction);
}

export function portugalTaxes(gross: number): SalaryTaxes {
  const socialSecurity = gross * 0.11;
  // The fixed deduction or the contributions, whichever is higher, never both
  const deduction = Math.max(PT_FIXED_DEDUCTION, socialSecurity);
  const taxable = gross - deduction - portugalLowPayAllowance(gross, deduction);
  return {
    socialSecurity,
    incomeTax: Math.max(0, bandTax(taxable, PT_BANDS) - PT_GENERAL_CREDIT),
  };
}

const IT_BANDS: readonly TaxBand[] = [
  { threshold: 28000, rate: 23 },
  { threshold: 50000, rate: 33 },
  { threshold: Infinity, rate: 43 },
];

/** Employee tax credit (TUIR article 13) plus the extra credit from 20,000 to 40,000 of income. */
function italyCredits(income: number): number {
  let credit = 0;
  if (income <= 15000) credit = 1955;
  else if (income <= 28000) credit = 1910 + (1190 * (28000 - income)) / 13000;
  else if (income <= 50000) credit = (1910 * (50000 - income)) / 22000;
  if (income > 25000 && income <= 35000) credit += 65;
  if (income > 20000) credit += Math.min(1000, Math.max(0, (1000 * (40000 - income)) / 8000));
  return credit;
}

/** Money paid on top of low pay: the 1,200 supplement and the share for income up to 20,000. */
function italyLowPayBonus(income: number): number {
  const supplement = income <= 15000 && bandTax(income, IT_BANDS) > 1955 - 75 ? 1200 : 0;
  if (income > 20000) return supplement;
  const rate = income <= 8500 ? 7.1 : income <= 15000 ? 5.3 : 4.8;
  return supplement + (income * rate) / 100;
}

export function italyTaxes(gross: number): SalaryTaxes {
  // INPS 2026: 9.19%, 1 point more above 56,224, nothing above 122,295
  const base = Math.min(gross, 122295);
  const socialSecurity = base * 0.0919 + Math.max(0, base - 56224) * 0.01;
  const taxable = gross - socialSecurity;
  const national = Math.max(0, bandTax(taxable, IT_BANDS) - italyCredits(taxable));
  // 1.23% is the basic regional rate; no regional tax where no national tax is due
  const regional = national > 0 ? taxable * 0.0123 : 0;
  // Below zero where the bonus is more than the tax: the employer pays it out
  return { socialSecurity, incomeTax: national + regional - italyLowPayBonus(taxable) };
}

const austriaBands = (limits: readonly number[]): readonly TaxBand[] =>
  [0, 20, 30, 40, 48, 50, 55].map((rate, i) => ({ threshold: limits[i] ?? Infinity, rate }));

interface AustriaRates {
  bands: readonly TaxBand[];
  monthlyCeiling: number; // Special pay has its own ceiling of two of these a year
  commuterCredit: number; // Verkehrsabsetzbetrag, for every employee
  lowPayCredit: { max: number; from: number; to: number }; // Zuschlag, falls to zero from..to
  specialPayFree: number;
  specialPayCapFrom: number; // Section 41(4) EStG: at most 30% of the part over this
  unemploymentRelief: readonly { upTo: number; points: number }[]; // By monthly pay
}

// 2027: BGBl. II 260/2026; ceiling and unemployment steps (for a job held on 31 December 2026) are
// the expected values of the health fund (oegk.at)
export const AT_RATES: Record<RateYear, AustriaRates> = {
  2026: {
    bands: austriaBands([13539, 21992, 36458, 70365, 104859, 1000000]),
    monthlyCeiling: 6930,
    commuterCredit: 496,
    lowPayCredit: { max: 804, from: 19761, to: 30259 },
    specialPayFree: 2615,
    specialPayCapFrom: 2490,
    unemploymentRelief: [
      { upTo: 2225, points: 0.0295 },
      { upTo: 2427, points: 0.0195 },
      { upTo: 2630, points: 0.0095 },
    ],
  },
  2027: {
    bands: austriaBands([13846, 22491, 37285, 71960, 107236, 1000000]),
    monthlyCeiling: 7410,
    commuterCredit: 508,
    lowPayCredit: { max: 823, from: 20209, to: 30945 },
    specialPayFree: 2675,
    specialPayCapFrom: 2547,
    unemploymentRelief: [
      { upTo: 2327, points: 0.0245 },
      { upTo: 2539, points: 0.0145 },
      { upTo: 2751, points: 0.0045 },
    ],
  },
};
// Section 67 EStG: rates for the 13th and 14th salary
const AT_SPECIAL_BANDS: readonly TaxBand[] = [
  { threshold: 620, rate: 0 },
  { threshold: 25000, rate: 6 },
  { threshold: 50000, rate: 27 },
  { threshold: 83333, rate: 35.75 },
  { threshold: Infinity, rate: 50 },
];

/** Annual gross paid as 14 equal salaries, the usual collective-agreement pattern. */
export function austriaTaxes(gross: number, year: RateYear): SalaryTaxes {
  const rates = AT_RATES[year];
  const monthly = gross / 14;
  // Up to 551.10 a month there is no compulsory insurance and no tax
  if (monthly <= 551.1) return { socialSecurity: 0, incomeTax: 0 };
  const special = monthly * 2;
  const regular = gross - special;
  // Points off the 2.95% unemployment share for low pay
  const relief = rates.unemploymentRelief.find((step) => monthly <= step.upTo)?.points ?? 0;
  const regularSocial = Math.min(regular, 12 * rates.monthlyCeiling) * (0.1807 - relief);
  const specialSocial = Math.min(special, 2 * rates.monthlyCeiling) * (0.1707 - relief);
  // 132 is the flat work-cost sum (section 16 EStG)
  const income = Math.max(0, regular - regularSocial - 132);
  const { max, from, to } = rates.lowPayCredit;
  const lowPayCredit = max * Math.min(1, Math.max(0, (to - income) / (to - from)));
  const regularTax = bandTax(income, rates.bands) - rates.commuterCredit - lowPayCredit;
  // Credits the tax cannot use are paid back, up to 55% of the contributions
  const refund = Math.min(Math.max(0, -regularTax), regularSocial * 0.55);
  const specialBase = special - specialSocial;
  const specialTaxCap = Math.max(0, specialBase - rates.specialPayCapFrom) * 0.3;
  const specialTax =
    special <= rates.specialPayFree
      ? 0
      : Math.min(bandTax(specialBase, AT_SPECIAL_BANDS), specialTaxCap);
  return {
    socialSecurity: regularSocial + specialSocial - refund,
    incomeTax: Math.max(0, regularTax) + specialTax,
  };
}

// The scale of a year taxes the income of the year before. 2027: finance bill, adopted on
// 18 December 2026 and not yet promulgated on 24 December 2026.
const FR_RATES: Record<RateYear, { bands: readonly TaxBand[]; relief: number }> = {
  2026: {
    bands: [
      { threshold: 11600, rate: 0 },
      { threshold: 29579, rate: 11 },
      { threshold: 84577, rate: 30 },
      { threshold: 181917, rate: 41 },
      { threshold: Infinity, rate: 45 },
    ],
    relief: 897,
  },
  2027: {
    bands: [
      { threshold: 11855, rate: 0 },
      { threshold: 30230, rate: 11 },
      { threshold: 86438, rate: 30 },
      { threshold: 185919, rate: 41 },
      { threshold: Infinity, rate: 45 },
    ],
    relief: 915,
  },
};
// Extra tax on high incomes for a single person (Service-Public F31130)
const FR_HIGH_INCOME_BANDS: readonly TaxBand[] = [
  { threshold: 250000, rate: 0 },
  { threshold: 500000, rate: 3 },
  { threshold: Infinity, rate: 4 },
];

/** Income tax for one share: the scale less the low-tax relief (decote, F34328), plus the high-income tax. */
export function franceScaleTax(income: number, year: RateYear): number {
  const { bands, relief } = FR_RATES[year];
  const tax = bandTax(income, bands);
  const lowTaxRelief = Math.max(0, relief - 0.4525 * tax);
  return Math.max(0, tax - lowTaxRelief) + bandTax(income, FR_HIGH_INCOME_BANDS);
}

/** Contributions from the France calculator, then income tax for one share (single, no children). */
export function franceTaxes(gross: number, year: RateYear): SalaryTaxes {
  const r = calculateFranceSalary({ grossAnnualSalary: gross, status: 'non-cadre' }, year);
  // Part of CSG and all of CRDS stay in taxable pay
  const pay = r.netAnnual + r.nonDeductibleCsgCrds;
  // 10% for work expenses, 509 to 14,555 (Service-Public F1989; no 2027 limits published yet)
  const expenses = Math.min(14555, Math.max(509, pay * 0.1));
  return {
    socialSecurity: r.totalContributions,
    incomeTax: franceScaleTax(pay - expenses, year),
  };
}

const ES_BANDS: readonly TaxBand[] = [
  { threshold: 12450, rate: 19 },
  { threshold: 20200, rate: 24 },
  { threshold: 35200, rate: 30 },
  { threshold: 60000, rate: 37 },
  { threshold: 300000, rate: 45 },
  { threshold: Infinity, rate: 47 },
];

/** The full rate up to a monthly base, then only the solidarity share: to 10% over, to 50% over, above. */
const spainSocialBands = (
  monthlyBase: number,
  rate: number,
  solidarity: readonly [number, number, number]
): readonly TaxBand[] => [
  { threshold: 12 * monthlyBase, rate },
  { threshold: 12 * 1.1 * monthlyBase, rate: solidarity[0] },
  { threshold: 12 * 1.5 * monthlyBase, rate: solidarity[1] },
  { threshold: Infinity, rate: solidarity[2] },
];

// 4.70 + 1.55 + 0.10 + MEI (0.15, then 0.17); the employee bears 4.70/28.30 of the solidarity rate
// (LGSS DT 42 and 43). Bases: Orden PJC/297/2026; 2027: draft order of 18 December 2026
const ES_SOCIAL_BANDS: Record<RateYear, readonly TaxBand[]> = {
  2026: spainSocialBands(5101.2, 6.5, [0.19, 0.21, 0.24]),
  2027: spainSocialBands(5341.2, 6.52, [0.23, 0.25, 0.29]),
};

export function spainTaxes(gross: number, year: RateYear): SalaryTaxes {
  const socialSecurity = bandTax(gross, ES_SOCIAL_BANDS[year]);
  const net = gross - socialSecurity;
  // LIRPF article 20: extra reduction for low earnings
  let reduction = 0;
  if (net <= 14852) reduction = 7302;
  else if (net <= 17673.52) reduction = 7302 - 1.75 * (net - 14852);
  else if (net < 19747.5) reduction = 2364.34 - 1.14 * (net - 17673.52);
  // Every employee deducts 2,000; the 5,550 personal minimum is taxed at zero from the bottom band
  const tax = bandTax(net - 2000 - reduction, ES_BANDS) - bandTax(5550, ES_BANDS);
  // LIRPF additional provision 61: 590.89 off the tax at the 2026 minimum wage of 17,094, then less
  const lowPayCredit = Math.max(0, 590.89 - 0.2 * Math.max(0, gross - 17094));
  return { socialSecurity, incomeTax: Math.max(0, tax - lowPayCredit) };
}

interface SwedenRates {
  pbb: number; // Price base amount
  municipalRate: number; // National average (scb.se)
  stateThreshold: number;
  pensionFeeCeiling: number;
}

// Skatteverket SKV 433 of each year; the factors in the formulas below are the same in both
const SE_RATES: Record<RateYear, SwedenRates> = {
  2026: { pbb: 59200, municipalRate: 0.3238, stateThreshold: 643000, pensionFeeCeiling: 673038 },
  2027: { pbb: 59600, municipalRate: 0.324, stateThreshold: 660300, pensionFeeCeiling: 698862 },
};

/** Basic allowance (grundavdrag) under 66, rounded up to 100 kronor. */
function swedenAllowance(income: number, pbb: number): number {
  let allowance: number;
  if (income <= 0.99 * pbb) allowance = 0.423 * pbb;
  else if (income <= 2.72 * pbb) allowance = 0.423 * pbb + 0.2 * (income - 0.99 * pbb);
  else if (income <= 3.11 * pbb) allowance = 0.77 * pbb;
  else if (income <= 7.88 * pbb) allowance = 0.77 * pbb - 0.1 * (income - 3.11 * pbb);
  else allowance = 0.293 * pbb;
  return Math.min(income, Math.ceil(allowance / 100) * 100);
}

/** Base of the job tax credit (jobbskatteavdrag) under 66, before the allowance and the municipal rate. */
function swedenJobCreditBase(income: number, pbb: number): number {
  if (income <= 0.91 * pbb) return income;
  if (income <= 3.24 * pbb) return 0.91 * pbb + 0.3874 * (income - 0.91 * pbb);
  if (income <= 8.08 * pbb) return 1.813 * pbb + 0.251 * (income - 3.24 * pbb);
  return 3.027 * pbb;
}

export function swedenTaxes(gross: number, year: RateYear): SalaryTaxes {
  const { pbb, municipalRate, stateThreshold, pensionFeeCeiling } = SE_RATES[year];
  const allowance = swedenAllowance(gross, pbb);
  const taxable = gross - allowance;
  const pensionFee = Math.min(gross, pensionFeeCeiling) * 0.07;
  const tax = taxable * municipalRate + Math.max(0, taxable - stateThreshold) * 0.2;
  // The 7% pension fee comes back in full as a tax credit
  const earnedIncomeCredit = Math.min(1500, Math.max(0, 0.0075 * (taxable - 40000)));
  const jobCredit = Math.max(0, swedenJobCreditBase(gross, pbb) - allowance) * municipalRate;
  const credits = pensionFee + jobCredit + earnedIncomeCredit;
  return { socialSecurity: pensionFee, incomeTax: Math.max(0, tax - credits) };
}

interface DenmarkRates {
  bands: readonly TaxBand[];
  employmentAllowanceMax: number;
  jobAllowanceFrom: number;
  jobAllowanceMax: number;
}

// Personfradrag, then bundskat 12.01 plus the average municipal 25.0, then + 7.5, + 7.5 and + 5
const denmarkBands = (limits: readonly number[]): readonly TaxBand[] =>
  [0, 37.01, 44.51, 52.01, 57.01].map((rate, i) => ({ threshold: limits[i] ?? Infinity, rate }));

// svmn.dk (tax ministry) limits of each year, after the 8% labour market contribution
const DK_RATES: Record<RateYear, DenmarkRates> = {
  2026: {
    bands: denmarkBands([54100, 641200, 777900, 2592700]),
    employmentAllowanceMax: 63300,
    jobAllowanceFrom: 235200,
    jobAllowanceMax: 3100,
  },
  2027: {
    bands: denmarkBands([55700, 659900, 800500, 2668200]),
    employmentAllowanceMax: 65200,
    jobAllowanceFrom: 242100,
    jobAllowanceMax: 3200,
  },
};

export function denmarkTaxes(gross: number, year: RateYear): SalaryTaxes {
  const rates = DK_RATES[year];
  const socialSecurity = gross * 0.08; // AM-bidrag
  // Both allowances give relief at the municipal rate
  const employment = Math.min(rates.employmentAllowanceMax, 0.1275 * gross);
  const job = Math.max(0, 0.045 * (gross - rates.jobAllowanceFrom));
  const allowances = employment + Math.min(rates.jobAllowanceMax, job);
  const tax = bandTax(gross - socialSecurity, rates.bands) - 0.25 * allowances;
  return { socialSecurity, incomeTax: Math.max(0, tax) };
}

const BE_BANDS: readonly TaxBand[] = [
  { threshold: 16720, rate: 25 },
  { threshold: 29510, rate: 40 },
  { threshold: 51070, rate: 45 },
  { threshold: Infinity, rate: 50 },
];
// 4,945 (law DOC 56 1243, from tax year 2027) x index 2.3356; it falls in the 25% band
const BE_TAX_FREE = 11550;
// Special social security contribution, taxed alone (socialsecurity.be 2026/4), per year
const BE_SPECIAL_BANDS: readonly TaxBand[] = [
  { threshold: 12 * 1945.38, rate: 0 },
  { threshold: 12 * 2190.18, rate: 4.22 },
  { threshold: 12 * 3737, rate: 1.1 },
  { threshold: 12 * 4100, rate: 3.38 },
  { threshold: 12 * 6038.82, rate: 1.1 },
  { threshold: Infinity, rate: 0 },
];

/** Work bonus for a full-time employee: contributions given back in part A and part B, a year. */
function belgiumWorkBonus(gross: number, contributions: number): { a: number; b: number } {
  const monthly = gross / 12;
  // The April 2026 amounts, near the year's average: they rose four times in 2026
  const a = Math.max(0, 125.04 - 0.2738 * Math.max(0, monthly - 2880.32)) * 12;
  const b = Math.max(0, 168.62 - 0.2699 * Math.max(0, monthly - 2255.5)) * 12;
  const usedA = Math.min(a, contributions);
  return { a: usedA, b: Math.min(b, contributions - usedA) };
}

export function belgiumTaxes(gross: number): SalaryTaxes {
  const full = gross * 0.1307;
  const bonus = belgiumWorkBonus(gross, full);
  const contributions = full - bonus.a - bonus.b;
  const pay = gross - contributions;
  // Work costs: 30% of pay, at most 6,070 (2,950 x index 2.0591)
  const base = pay - Math.min(6070, pay * 0.3);
  const tax = Math.max(0, bandTax(base, BE_BANDS) - bandTax(BE_TAX_FREE, BE_BANDS));
  // 7% is the average town surcharge; the tax side of the work bonus is paid out if tax is lower
  return {
    socialSecurity: contributions + bandTax(gross, BE_SPECIAL_BANDS),
    incomeTax: tax * 1.07 - (bonus.a * 0.3314 + bonus.b * 0.63),
  };
}
