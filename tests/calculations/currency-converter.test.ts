/**
 * CurrencyConverter - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { convertCurrency } from '../../src/components/calculators/CurrencyConverter/calculations';
import { CURRENCIES, USD_RATES } from '../../src/components/calculators/CurrencyConverter/types';

describe('CurrencyConverter', () => {
  // ECB euro reference rates of 23 December 2026: USD 1.0678, GBP 0.83670, JPY 172.73, MXN 21.4044.
  // Central Bank of the UAE: 1 USD = 3.6725 AED.
  it.each([
    ['EUR', 'USD', 106.78],
    ['USD', 'GBP', 78.36],
    ['EUR', 'JPY', 17273],
    ['EUR', 'MXN', 2140.44],
    ['USD', 'AED', 367.25],
  ])('converts 100 %s to %s at the published rate', (fromCurrency, toCurrency, expected) => {
    const { convertedAmount } = convertCurrency({ amount: 100, fromCurrency, toCurrency });
    expect(Math.abs(convertedAmount / expected - 1)).toBeLessThan(0.0002);
  });

  it('has a rate for every currency in the menu', () => {
    expect(Object.keys(USD_RATES).sort()).toEqual(CURRENCIES.map((c) => c.code).sort());
  });
});
