import type { Currency } from './regions';
import { litresPerGallon } from './fuelUnits';

/** Starting price of home electricity per kWh, the same in every tool. */
export const HOME_ELECTRICITY_PER_KWH: Record<Currency, number> = {
  USD: 0.18, // EIA Table 5.3, residential, January to October 2026: 18.22 cents per kWh
  GBP: 0.3, // Between the Ofgem caps: 26.32p to 31 December 2026, 32.69p from 1 January 2027
  EUR: 0.28, // Eurostat, first half of 2026: EU household average "€0.2832 per kWh"
};

/** Starting petrol price: per US gallon in dollars, per litre in pounds and euros. */
export const PETROL_PRICE: Record<Currency, number> = {
  USD: 3.5, // EIA: 3.32 on 21 December 2026, 3.84 average for 2026
  GBP: 1.48, // GOV.UK weekly road fuel prices, 21 December 2026: 148.3p
  EUR: 1.73, // EU Weekly Oil Bulletin, 21 December 2026: 1,732.117 for 1,000 litres
};

/** The same price per gallon that drivers mean: US for dollars, UK elsewhere. */
export function petrolPerGallon(currency: Currency): number {
  const gallons = currency === 'USD' ? 1 : litresPerGallon(currency);
  return Math.round(PETROL_PRICE[currency] * gallons * 100) / 100;
}
