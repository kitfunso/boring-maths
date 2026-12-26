/**
 * MarketplaceFeesCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculateMarketplaceFees } from '../../src/components/calculators/MarketplaceFees/calculations';
import { getDefaultInputs } from '../../src/components/calculators/MarketplaceFees/types';

describe('MarketplaceFeesCalculator', () => {
  describe('calculateMarketplaceFees', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateMarketplaceFees(inputs);

      expect(result.currency).toBe('USD');
      expect(result.lowestFeePlatform).toBe('etsy');
      expect(result.highestProfitPlatform).toBe('etsy');
      expect(result.feeDifferenceRange).toBeCloseTo(2.74, 2);
      expect(result.profitDifferenceRange).toBeCloseTo(2.74, 2);
    });

    // Rates read 2026-12-24.
    // Etsy: "6.5% of the total order amount", US "3% + 0.25 USD", UK "4% + 0.20 GBP", euro "4% + 0.30 EUR", UK regulatory fee 0.48%.
    // eBay US: "13.6% on total amount of the sale up to $7,500"; "for orders over $10.00 the per order fee is $0.40".
    // eBay UK business: 10.9% + £0.40, "regulatory operating fee of 0.35%", 30p per listing without a Shop.
    // eBay euro: "Fixed price €0.35" per listing without a Shop (ebay.ie and ebay.de, read 2026-12-26).
    // Amazon: Individual plan "$0.99 / item sold", UK £0.75, euro "€0.99 per unit sold".
    it.each([
      ['USD', 4.25, 5.84, 6.99], // on 40
      ['GBP', 3.87, 4.3, 5.55], // on 32
      ['EUR', 4.38, 4.77, 6.54], // on 37
    ] as const)('charges the published fees in %s', (currency, etsy, ebay, amazon) => {
      const { platforms } = calculateMarketplaceFees(getDefaultInputs(currency));
      expect(platforms.map((p) => p.totalFees)).toEqual([etsy, ebay, amazon]);
    });

    it.each([
      [10, 1.66], // 1.36 + 0.30
      [10.01, 1.76], // 1.36 + 0.40
      [10000, 1079.15], // 7,500 x 13.6% + 2,500 x 2.35% + 0.40
    ])('charges eBay by order size (%f)', (itemPrice, fees) => {
      const inputs = { ...getDefaultInputs(), itemPrice, shippingCharged: 0 };
      expect(calculateMarketplaceFees(inputs).platforms[1].totalFees).toBe(fees);
    });

    it('caps Etsy Offsite Ads at 100 dollars an order', () => {
      const inputs = { ...getDefaultInputs(), itemPrice: 1000, etsyOffsiteAds: true };
      const ads = calculateMarketplaceFees(inputs).platforms[0].feeItems.find(
        (f) => f.name === 'Offsite Ads'
      );
      expect(ads?.amount).toBe(100);
    });

    it('charges a UK private seller nothing on eBay', () => {
      const inputs = { ...getDefaultInputs('GBP'), ebayPrivateSeller: true };
      expect(calculateMarketplaceFees(inputs).platforms[1].totalFees).toBe(0);
    });

    it('does not charge own shipping on top of the FBA fee', () => {
      const inputs = { ...getDefaultInputs(), amazonFBA: true };
      const amazon = calculateMarketplaceFees(inputs).platforms[2];
      expect(amazon.netProfit).toBe(16.01); // 40 - 6 - 0.99 - 5 - 12
    });

    it.each([
      ['defaults', {}],
      ['a dear item', { productCost: 900 }],
      ['ads and FBA', { etsyOffsiteAds: true, amazonFBA: true, targetMargin: 60 }],
    ])('gives an item price that reaches the target margin: %s', (_name, change) => {
      const inputs = { ...getDefaultInputs(), ...change };
      calculateMarketplaceFees(inputs).platforms.forEach((p, i) => {
        const itemPrice = p.priceForTargetMargin;
        const check = calculateMarketplaceFees({ ...inputs, itemPrice }).platforms[i];
        expect(check.profitMargin).toBe(inputs.targetMargin);
      });
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.itemPrice = 0;

      const result = calculateMarketplaceFees(inputs);

      expect(result).toBeDefined();
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.itemPrice = 3500;

      const result = calculateMarketplaceFees(inputs);

      expect(result).toBeDefined();
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateMarketplaceFees(inputs);
      const result2 = calculateMarketplaceFees(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
