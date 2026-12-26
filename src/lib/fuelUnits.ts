import type { Currency } from './regions';

/** Both exact by definition: international mile, and the US gallon of 231 cubic inches. */
export const KM_PER_MILE = 1.609344;
export const LITRES_PER_US_GALLON = 3.785411784;

/** Units of Measurement Regulations 1995 (UK): "4.54609 litres" */
export const LITRES_PER_UK_GALLON = 4.54609;

/** The gallon that drivers mean: US for dollars, UK elsewhere. */
export function litresPerGallon(currency: Currency): number {
  return currency === 'USD' ? LITRES_PER_US_GALLON : LITRES_PER_UK_GALLON;
}
