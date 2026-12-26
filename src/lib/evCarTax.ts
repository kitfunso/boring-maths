import { rateYear, type RateYear } from './rateYear';

interface EvCarTax {
  readonly firstYear: number;
  readonly standard: number;
}

// Budget 2026 Annex A: cars with 0 g/km first registered on or after 1 April 2017.
const EV_CAR_TAX: Record<RateYear, EvCarTax> = {
  2026: { firstYear: 10, standard: 200 },
  2027: { firstYear: 10, standard: 210 },
};

/** Yearly car tax in pounds; new rates start on 1 April. */
export const evCarTax = (year: RateYear = rateYear('04-01')): EvCarTax => EV_CAR_TAX[year];
