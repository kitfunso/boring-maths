/**
 * UK Salary Sacrifice Calculator Types
 * For pension, cycle-to-work, childcare, and EV schemes
 */

import { ukTaxYearLabel, type RateYear } from '../../../lib/rateYear';

export type SacrificeType = 'pension' | 'cycle' | 'childcare' | 'ev';
export type TaxRegion = 'england' | 'scotland';

export interface UKSalarySacrificeInputs {
  grossSalary: number;
  sacrificeAmount: number;
  sacrificeType: SacrificeType;
  taxRegion: TaxRegion;
}

export interface UKSalarySacrificeResult {
  /** The sacrifice used in the sums: never negative, never above the salary */
  sacrificeApplied: number;
  grossSalaryBefore: number;
  grossSalaryAfter: number;
  incomeTaxBefore: number;
  incomeTaxAfter: number;
  incomeTaxSaved: number;
  niBeforeEmployee: number;
  niAfterEmployee: number;
  niSavedEmployee: number;
  niSavedEmployer: number;
  netPayBefore: number;
  netPayAfter: number;
  trueCostOfBenefit: number;
  effectiveDiscount: number;
  totalSavings: number;
}

export function getDefaultInputs(): UKSalarySacrificeInputs {
  return {
    grossSalary: 50000,
    sacrificeAmount: 5000,
    sacrificeType: 'pension',
    taxRegion: 'england',
  };
}

// "You can take up to £55 a week of your wages, which you do not pay tax or National Insurance on"
export const CHILDCARE_TAX_FREE_LIMIT = 55 * 52;

/** Company car tax on an electric car (0 g/km), as a percentage of the list price */
export const EV_CAR_TAX_PERCENT: Record<RateYear, number> = { 2026: 4, 2027: 5 };

const sacrificeTypes = (year: RateYear) => ({
  pension: {
    name: 'Pension',
    description:
      'Counts towards your £60,000 pension annual allowance, with everything else you and your employer pay in. Above that you may pay a tax charge.',
  },
  cycle: {
    name: 'Cycle to Work',
    description: 'Tax-free bike and equipment. Your employer sets the price limit.',
  },
  childcare: {
    name: 'Childcare Vouchers',
    description:
      'Closed to new joiners since October 2018. The tax-free limit is up to £55 a week (£2,860 a year); you pay tax and NI on the rest.',
  },
  ev: {
    name: 'Electric Vehicle',
    description: `Company car tax is not included. For an electric car it is ${EV_CAR_TAX_PERCENT[year]}% of the list price in ${ukTaxYearLabel(year)}, times your income tax rate.`,
  },
});

export const SACRIFICE_TYPES: Record<RateYear, ReturnType<typeof sacrificeTypes>> = {
  2026: sacrificeTypes(2026),
  2027: sacrificeTypes(2027),
};

const EMPLOYER_NI_2026 = { rate: 0.15, threshold: 5000 };

export const EMPLOYER_NI: Record<RateYear, typeof EMPLOYER_NI_2026> = {
  2026: EMPLOYER_NI_2026,
  2027: EMPLOYER_NI_2026,
};
