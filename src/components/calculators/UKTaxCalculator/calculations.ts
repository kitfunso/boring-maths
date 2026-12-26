/**
 * UK Tax Calculator - Calculation Logic
 */

import { ukTaxYear, type RateYear } from '../../../lib/rateYear';
import type {
  StudentLoanPlan,
  TaxBandBreakdown,
  TaxRegion,
  UKTaxInputs,
  UKTaxResult,
} from './types';
import { FLAT_RATE_CODES, PA_TAPER_RATE, RELIEF_AT_SOURCE_RATE, UK_TAX_RATES } from './types';
import { pensionAnnualAllowance } from '../UK100kTaxTrapCalculator/taxData';

interface TaxCode {
  allowance: number; // negative for a K code, which adds to taxable pay
  flat: { name: string; rate: number } | null; // one rate on all pay, such as BR
  known: boolean;
  region: TaxRegion | null; // S and C codes fix the rates, whatever the region button says
}

/** Read a tax code. A code we do not know counts as 1257L and is reported as unknown. */
function parseTaxCode(code: string, year: RateYear): TaxCode {
  // The emergency endings change the pay period only, and C (Wales) has the England rates
  const full = code
    .toUpperCase()
    .replace(/\s+/g, '')
    .replace(/(W1|M1|X|NONCUM)$/, '');
  const trimmed = full.replace(/^C/, '');
  const region = full.startsWith('S') ? 'scotland' : full.startsWith('C') ? 'england' : null;

  const flat = FLAT_RATE_CODES[trimmed];
  if (flat) {
    return {
      allowance: 0,
      flat: { name: `${flat.name} (${trimmed} code)`, rate: flat.rate },
      known: true,
      region,
    };
  }

  // 1257L means £12,570 of allowance
  const match = trimmed.match(/^S?(K?)(\d+)[A-Z]?$/);
  if (match) {
    const amount = parseInt(match[2], 10) * 10;
    return { allowance: match[1] ? -amount : amount, flat: null, known: true, region };
  }

  return {
    allowance: UK_TAX_RATES[year].personalAllowance,
    flat: null,
    known: false,
    region: null,
  };
}

/**
 * Calculate the effective personal allowance after tapering
 */
function calculatePersonalAllowance(
  grossSalary: number,
  blindAllowance: boolean,
  taxCodeOverride: string,
  year: RateYear
): number {
  const { personalAllowance, taperThreshold, blindPersonsAllowance } = UK_TAX_RATES[year];
  const { allowance, flat } = parseTaxCode(taxCodeOverride, year);
  if (flat) return 0;

  let pa = allowance;

  // Only the standard allowance tapers here; HMRC has already reduced any other code
  if (allowance === personalAllowance && grossSalary > taperThreshold) {
    const reduction = Math.floor((grossSalary - taperThreshold) * PA_TAPER_RATE);
    pa = Math.max(0, pa - reduction);
  }

  // Added after the taper: Income Tax Act 2007 s.35 reduces the personal allowance only
  return blindAllowance ? pa + blindPersonsAllowance : pa;
}

/** The bands for one allowance, each with its width in pounds of pay */
function buildBands(
  personalAllowance: number,
  taxRegion: 'england' | 'scotland',
  year: RateYear,
  reliefAtSource: number
) {
  const rates = UK_TAX_RATES[year];
  const rawBands = taxRegion === 'scotland' ? rates.scotlandBands : rates.englandBands;

  // Bands are fixed widths of income after the allowance, so they move with it and never stretch
  const shift = personalAllowance - rates.personalAllowance;
  return rawBands.map((band, i) => {
    // A K code makes this first width negative, which adds the amount to the pay taxed below
    if (i === 0) return { ...band, to: personalAllowance, width: personalAllowance };
    if (band.to === Infinity) return { ...band, width: Infinity };
    const from = band.from + shift;
    // The top limit is £125,140 of taxable income; the other limits in the table include the allowance
    if (band.to === rates.allowanceFullyLost) {
      return { ...band, from, width: rates.allowanceFullyLost - (from - personalAllowance - 1) };
    }
    // Finance Act 2004 s.192: relief at source lets this much more income through at the 20% rate
    const extra = band.rate === RELIEF_AT_SOURCE_RATE ? reliefAtSource : 0;
    return { ...band, from, to: band.to + shift, width: band.to - band.from + 1 + extra };
  });
}

/**
 * Calculate income tax with band-by-band breakdown
 */
function calculateIncomeTax(
  taxableIncome: number,
  personalAllowance: number,
  taxRegion: 'england' | 'scotland',
  taxCodeOverride: string,
  year: RateYear,
  reliefAtSource: number = 0
): { totalTax: number; bands: TaxBandBreakdown[] } {
  const { flat } = parseTaxCode(taxCodeOverride, year);

  if (flat) {
    const tax = round(taxableIncome * flat.rate);
    if (tax === 0) return { totalTax: 0, bands: [] };
    return {
      totalTax: tax,
      bands: [
        {
          band: flat.name,
          rate: round(flat.rate * 100, 0),
          from: 0,
          to: taxableIncome,
          taxableAmount: taxableIncome,
          tax,
        },
      ],
    };
  }

  const bands = buildBands(personalAllowance, taxRegion, year, reliefAtSource);

  let totalTax = 0;
  const breakdown: TaxBandBreakdown[] = [];
  let remaining = taxableIncome;

  for (const band of bands) {
    if (remaining <= 0) break;

    const amountInBand = Math.min(remaining, band.width);

    if (amountInBand > 0 && band.rate > 0) {
      const tax = round(amountInBand * band.rate);
      totalTax += tax;
      breakdown.push({
        band: band.name,
        rate: round(band.rate * 100, 0),
        from: band.from,
        to: band.to === Infinity ? taxableIncome : band.to,
        taxableAmount: round(amountInBand),
        tax,
      });
    }

    remaining -= amountInBand;
  }

  // GOV.UK: employers "cannot take more than half of your pre-tax wages" with a K code
  if (personalAllowance < 0) totalTax = Math.min(totalTax, taxableIncome / 2);

  return { totalTax: round(totalTax), bands: breakdown };
}

/**
 * Calculate employee National Insurance contributions
 */
function calculateEmployeeNIC(grossSalary: number, year: RateYear): number {
  const { primaryThreshold, upperEarningsLimit, mainRate, upperRate } = UK_TAX_RATES[year].nic;

  if (grossSalary <= primaryThreshold) return 0;

  let nic = 0;

  // Main rate: 8% between primary threshold and upper earnings limit
  const mainBand = Math.min(grossSalary, upperEarningsLimit) - primaryThreshold;
  if (mainBand > 0) {
    nic += mainBand * mainRate;
  }

  // Upper rate: 2% above upper earnings limit
  if (grossSalary > upperEarningsLimit) {
    nic += (grossSalary - upperEarningsLimit) * upperRate;
  }

  return round(nic);
}

/**
 * Calculate student loan repayment (undergraduate plans)
 */
function calculateStudentLoan(
  grossSalary: number,
  plan: 'none' | 'plan1' | 'plan2' | 'plan4' | 'plan5' | 'postgraduate',
  year: RateYear
): number {
  if (plan === 'none' || plan === 'postgraduate') return 0;

  const config = UK_TAX_RATES[year].studentLoans[plan];
  if (grossSalary <= config.threshold) return 0;

  return round((grossSalary - config.threshold) * config.rate);
}

/**
 * Calculate postgraduate loan repayment
 */
function calculatePostgraduateLoan(grossSalary: number, hasLoan: boolean, year: RateYear): number {
  if (!hasLoan) return 0;

  const config = UK_TAX_RATES[year].studentLoans.postgraduate;
  if (grossSalary <= config.threshold) return 0;

  return round((grossSalary - config.threshold) * config.rate);
}

/**
 * Calculate pension contribution
 */
function calculatePension(grossSalary: number, pensionRate: number): number {
  if (pensionRate <= 0) return 0;
  return round(grossSalary * (pensionRate / 100));
}

/** Income tax rate on the next pound of taxed pay */
function nextPoundTaxRate(
  pay: number,
  personalAllowance: number,
  taxRegion: 'england' | 'scotland',
  taxCodeOverride: string,
  inTaper: boolean,
  year: RateYear,
  reliefAtSource: number
): number {
  const { flat } = parseTaxCode(taxCodeOverride, year);
  if (flat) return flat.rate;

  let left = pay;
  let rate = 0;
  for (const band of buildBands(personalAllowance, taxRegion, year, reliefAtSource)) {
    rate = band.rate;
    if (left < band.width) break;
    left -= band.width;
  }

  // Each pound here also takes away 50p of allowance, taxed at the same rate
  return inTaper ? rate * (1 + PA_TAPER_RATE) : rate;
}

/** National Insurance and loan rate on the next pound of pay */
function nextPoundDeductionRate(
  pay: number,
  plan: StudentLoanPlan,
  hasPostgraduate: boolean,
  year: RateYear
) {
  const { primaryThreshold, upperEarningsLimit, mainRate, upperRate } = UK_TAX_RATES[year].nic;
  let rate = 0;
  if (pay >= upperEarningsLimit) rate += upperRate;
  else if (pay >= primaryThreshold) rate += mainRate;

  if (plan !== 'none' && plan !== 'postgraduate') {
    const loan = UK_TAX_RATES[year].studentLoans[plan];
    if (pay >= loan.threshold) rate += loan.rate;
  }
  const { threshold, rate: postgraduateRate } = UK_TAX_RATES[year].studentLoans.postgraduate;
  if (hasPostgraduate && pay >= threshold) rate += postgraduateRate;
  return rate;
}

/**
 * Main calculation function
 */
export function calculateUKTax(inputs: UKTaxInputs, year: RateYear = ukTaxYear()): UKTaxResult {
  const {
    studentLoanPlan,
    alsoPostgraduateLoan = false,
    pensionType,
    blindPersonsAllowance,
    taxCodeOverride,
  } = inputs;
  const {
    personalAllowance: fullAllowance,
    taperThreshold,
    allowanceFullyLost,
  } = UK_TAX_RATES[year];
  const code = parseTaxCode(taxCodeOverride, year);
  const taxRegion = code.region ?? inputs.taxRegion;
  // An empty field arrives as NaN
  const grossSalary = Math.max(0, inputs.grossSalary || 0);
  const pensionRate = Math.min(100, Math.max(0, inputs.pensionRate || 0));

  // For salary sacrifice: pension comes off gross before tax/NIC
  const pensionContribution = calculatePension(grossSalary, pensionRate);
  const taxableGross =
    pensionType === 'salary_sacrifice' ? grossSalary - pensionContribution : grossSalary;

  const personalAllowance = calculatePersonalAllowance(
    taxableGross,
    blindPersonsAllowance,
    taxCodeOverride,
    year
  );
  const { totalTax: incomeTax, bands: taxBands } = calculateIncomeTax(
    taxableGross,
    personalAllowance,
    taxRegion,
    taxCodeOverride,
    year
  );

  // Relief at source: the provider adds 20%, and HMRC gives anything above that back on a claim
  let pensionFromPay = pensionContribution;
  let pensionReliefToClaim = 0;
  let allowanceAfterClaim = personalAllowance;
  if (pensionType === 'relief_at_source') {
    pensionFromPay = round(pensionContribution * (1 - RELIEF_AT_SOURCE_RATE));
    allowanceAfterClaim = calculatePersonalAllowance(
      taxableGross - pensionContribution,
      blindPersonsAllowance,
      taxCodeOverride,
      year
    );
    const taxAfterClaim = calculateIncomeTax(
      taxableGross,
      allowanceAfterClaim,
      taxRegion,
      taxCodeOverride,
      year,
      pensionContribution
    ).totalTax;
    pensionReliefToClaim = Math.max(0, round(incomeTax - taxAfterClaim));
  }

  // NIC - salary sacrifice reduces NIC-able pay
  const nicableGross =
    pensionType === 'salary_sacrifice' ? grossSalary - pensionContribution : grossSalary;
  const nationalInsurance = calculateEmployeeNIC(nicableGross, year);

  const hasPostgraduateLoan =
    studentLoanPlan === 'postgraduate' || (studentLoanPlan !== 'none' && alsoPostgraduateLoan);
  // Student loans use the pay that National Insurance uses, so after any salary sacrifice
  const studentLoanRepayment = calculateStudentLoan(nicableGross, studentLoanPlan, year);
  const postgraduateLoanRepayment = calculatePostgraduateLoan(
    nicableGross,
    hasPostgraduateLoan,
    year
  );

  // Total deductions
  const totalDeductions =
    incomeTax +
    nationalInsurance +
    studentLoanRepayment +
    postgraduateLoanRepayment +
    pensionFromPay;

  // Take home pay
  const takeHomePay = round(grossSalary - totalDeductions);

  // Effective tax rate
  const effectiveTaxRate = grossSalary > 0 ? round((totalDeductions / grossSalary) * 100, 1) : 0;

  const adjustedNetIncome =
    pensionType === 'relief_at_source' ? taxableGross - pensionContribution : taxableGross;
  // GOV.UK threshold income: relief at source payments come off it, sacrificed pay does not
  const annualAllowance = pensionAnnualAllowance(
    grossSalary,
    year,
    pensionType === 'relief_at_source' ? adjustedNetIncome : grossSalary
  );
  const inAllowanceTaper =
    code.allowance === fullAllowance &&
    adjustedNetIncome >= taperThreshold &&
    adjustedNetIncome < allowanceFullyLost;
  // The rate counts the relief to claim, so a pound that the pension pulls down to 20% is not at 40%
  const marginalRate = round(
    (nextPoundTaxRate(
      taxableGross,
      allowanceAfterClaim,
      taxRegion,
      taxCodeOverride,
      inAllowanceTaper,
      year,
      taxableGross - adjustedNetIncome
    ) +
      nextPoundDeductionRate(nicableGross, studentLoanPlan, hasPostgraduateLoan, year)) *
      100,
    1
  );

  return {
    grossSalary,
    personalAllowance,
    taxableIncome: Math.max(0, taxableGross - personalAllowance),
    incomeTax,
    nationalInsurance,
    studentLoanRepayment,
    postgraduateLoanRepayment,
    pensionContribution,
    pensionFromPay,
    pensionReliefToClaim,
    pensionAnnualAllowance: annualAllowance,
    totalDeductions,
    takeHomePay,
    effectiveTaxRate,
    marginalRate,
    inAllowanceTaper,
    taxBands,
    taxCodeKnown: code.known,
    taxRegion,
    monthly: round(takeHomePay / 12),
    weekly: round(takeHomePay / 52),
    daily: round(takeHomePay / 365),
  };
}

/**
 * Round to specified decimal places
 */
function round(value: number, decimals: number = 2): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

/**
 * Format a number as GBP currency
 */
export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.round(value) || 0); // no "-£0"
}
