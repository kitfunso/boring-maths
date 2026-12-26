/**
 * UK Inheritance Tax Calculations
 * Nil-rate band frozen until April 2031 (extended at Budget 2025)
 */

import { ukTaxYear, type RateYear } from '../../../lib/rateYear';
import type { IHTInputs, IHTResult } from './types';

const Y2026 = {
  nilRateBand: 325000,
  residenceNilRateBand: 175000,
  standardRate: 0.4,
  charitableReducedRate: 0.36,
  residenceTaperThreshold: 2000000,
};

export const IHT_RATES: Record<RateYear, typeof Y2026> = { 2026: Y2026, 2027: Y2026 };

export function calculateIHT(inputs: IHTInputs, year: RateYear = ukTaxYear()): IHTResult {
  const rates = IHT_RATES[year];
  const estateValue = Math.max(0, inputs.estateValue);
  const homeValue = Math.min(Math.max(0, inputs.mainResidenceValue), estateValue);
  const gifts = Math.max(0, inputs.giftsInLast7Years);
  const { leavingToDirectDescendants, marriedOrCivilPartner, spouseInheritingEstate } = inputs;

  // A deceased spouse's unused bands double the allowances (full transfer assumed)
  const transferredNilRateBand = marriedOrCivilPartner ? rates.nilRateBand : 0;
  const nilRateBand = rates.nilRateBand + transferredNilRateBand;

  // IHTA 1984 s8D(5) and s8E: taper the whole allowance once, then cap it at the home value
  let residenceBand = 0;
  if (leavingToDirectDescendants && !spouseInheritingEstate) {
    const allowance = rates.residenceNilRateBand * (marriedOrCivilPartner ? 2 : 1);
    const taper = Math.floor(Math.max(0, estateValue - rates.residenceTaperThreshold) / 2);
    residenceBand = Math.min(homeValue, Math.max(0, allowance - taper));
  }
  const residenceNilRateBand = Math.min(rates.residenceNilRateBand, residenceBand);

  // Gifts use the nil-rate band first and never get the residence band or the 36% rate
  const taxableGifts = Math.max(0, gifts - nilRateBand);
  const nilRateBandLeft = Math.max(0, nilRateBand - gifts);
  const giftTax = Math.round(taxableGifts * rates.standardRate);

  // The 10% charity test (Sch 1A para 5) ignores the residence band
  const charitableDeduction = spouseInheritingEstate
    ? 0
    : Math.min(Math.max(0, inputs.charitableDonation), estateValue);
  const charityBaseline = estateValue - nilRateBandLeft;
  const qualifiesForReducedRate =
    charityBaseline > 0 && charitableDeduction >= charityBaseline * 0.1;
  const taxRate = qualifiesForReducedRate ? rates.charitableReducedRate : rates.standardRate;

  const taxableEstate = spouseInheritingEstate
    ? 0
    : Math.max(0, estateValue - charitableDeduction - nilRateBandLeft - residenceBand);
  const estateTax = Math.round(taxableEstate * taxRate);
  const ihtDue = estateTax + giftTax;
  const estateAndGifts = estateValue + gifts;

  return {
    taxableEstate: taxableEstate + taxableGifts,
    totalNilRateBand: nilRateBandLeft + residenceBand,
    nilRateBandUsedByGifts: nilRateBand - nilRateBandLeft,
    nilRateBand,
    residenceNilRateBand,
    transferredNilRateBand,
    transferredResidenceNilRateBand: residenceBand - residenceNilRateBand,
    charitableDeduction,
    giftTax,
    ihtDue,
    effectiveRate: estateAndGifts > 0 ? (ihtDue / estateAndGifts) * 100 : 0,
    taxRate: taxRate * 100,
    netEstate: estateValue - charitableDeduction - estateTax,
  };
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatPercent(value: number, decimals: number = 2): string {
  return `${value.toFixed(decimals)}%`;
}
