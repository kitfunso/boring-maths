/**
 * Currency Converter - Type Definitions
 */

export interface CurrencyConverterInputs {
  amount: number;
  fromCurrency: string;
  toCurrency: string;
}

export interface CurrencyConverterResult {
  convertedAmount: number;
  rate: number;
  inverseRate: number;
  fromCurrency: string;
  toCurrency: string;
}

export interface CurrencyInfo {
  code: string;
  name: string;
  symbol: string;
}

export const CURRENCIES: CurrencyInfo[] = [
  { code: 'USD', name: 'US Dollar', symbol: '$' },
  { code: 'EUR', name: 'Euro', symbol: '€' },
  { code: 'GBP', name: 'British Pound', symbol: '£' },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥' },
  { code: 'AUD', name: 'Australian Dollar', symbol: 'A$' },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$' },
  { code: 'CHF', name: 'Swiss Franc', symbol: 'CHF' },
  { code: 'CNY', name: 'Chinese Yuan', symbol: '¥' },
  { code: 'INR', name: 'Indian Rupee', symbol: '₹' },
  { code: 'NZD', name: 'New Zealand Dollar', symbol: 'NZ$' },
  { code: 'SEK', name: 'Swedish Krona', symbol: 'kr' },
  { code: 'SGD', name: 'Singapore Dollar', symbol: 'S$' },
  { code: 'HKD', name: 'Hong Kong Dollar', symbol: 'HK$' },
  { code: 'NOK', name: 'Norwegian Krone', symbol: 'kr' },
  { code: 'MXN', name: 'Mexican Peso', symbol: '$' },
  { code: 'ZAR', name: 'South African Rand', symbol: 'R' },
  { code: 'KRW', name: 'South Korean Won', symbol: '₩' },
  { code: 'BRL', name: 'Brazilian Real', symbol: 'R$' },
  { code: 'AED', name: 'UAE Dirham', symbol: 'د.إ' },
  { code: 'PLN', name: 'Polish Zloty', symbol: 'zł' },
];

/** The day of the rates below; change both together. */
export const RATES_AS_OF = '23 December 2026';

// ECB euro reference rates of that day divided by its dollar rate (1.0678).
// AED is the dollar peg published by the Central Bank of the UAE.
export const USD_RATES: Record<string, number> = {
  USD: 1,
  EUR: 0.9365,
  GBP: 0.78357,
  JPY: 161.76,
  AUD: 1.5393,
  CAD: 1.4381,
  CHF: 0.86617,
  CNY: 6.703,
  INR: 92.85,
  NZD: 1.8608,
  SEK: 10.511,
  SGD: 1.3012,
  HKD: 7.8371,
  NOK: 9.9504,
  MXN: 20.045,
  ZAR: 17.786,
  KRW: 1338.7,
  BRL: 5.652,
  AED: 3.6725,
  PLN: 4.1511,
};

export function getDefaultInputs(): CurrencyConverterInputs {
  return {
    amount: 100,
    fromCurrency: 'USD',
    toCurrency: 'GBP',
  };
}
