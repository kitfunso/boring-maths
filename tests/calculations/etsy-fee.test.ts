/**
 * EtsyFeeCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculateMarketplaceFees } from '../../src/components/calculators/EtsyFeeCalculator/calculations';
import { getDefaultInputs } from '../../src/components/calculators/EtsyFeeCalculator/types';
import { calculateMarketplaceFees as compareMarketplaces } from '../../src/components/calculators/MarketplaceFees/calculations';
import { getDefaultInputs as getMarketplaceDefaults } from '../../src/components/calculators/MarketplaceFees/types';

describe('EtsyFeeCalculator', () => {
  describe('calculateMarketplaceFees', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateMarketplaceFees(inputs);

      expect(result.currency).toBe('USD');
      expect(result.lowerFeePlatform).toBe('Etsy');
      expect(result.feeSavings).toBeCloseTo(1.59, 2);
      expect(result.higherProfitPlatform).toBe('Etsy');
      expect(result.profitDifference).toBeCloseTo(1.59, 2);
    });

    // The published rates are pinned with their quotes in marketplace-fees.test.ts.
    it.each(['USD', 'GBP', 'EUR'] as const)(
      'agrees with the marketplace page in %s',
      (currency) => {
        const inputs = { ...getDefaultInputs(currency), etsyOffsiteAds: true };
        const own = calculateMarketplaceFees(inputs);
        const [etsy, ebay] = compareMarketplaces({
          ...getMarketplaceDefaults(currency),
          itemPrice: inputs.salePrice,
          shippingCharged: inputs.shippingCharged,
          etsyOffsiteAds: true,
        }).platforms;
        expect(own.etsy.totalFees).toBeCloseTo(etsy.totalFees, 2);
        expect(own.ebay.totalFees).toBeCloseTo(ebay.totalFees, 2);
      }
    );

    it('charges three items as three sales prices, costs and listings in one order', () => {
      const result = calculateMarketplaceFees({ ...getDefaultInputs(), quantity: 3 });
      expect(result.etsy.totalRevenue).toBe(110);
      expect(result.etsy.listingFee).toBeCloseTo(0.6, 2);
      expect(result.etsy.netProfit).toBeCloseTo(110 - 34 - (0.6 + 110 * 0.095 + 0.25), 2);
      expect(result.ebay.netProfit).toBeCloseTo(110 - 34 - (110 * 0.136 + 0.4), 2);
    });

    it.each([
      ['GBP', 0.3],
      ['EUR', 0.35],
    ] as const)('charges one eBay listing for three items in %s', (currency, listing) => {
      const { ebay } = calculateMarketplaceFees({ ...getDefaultInputs(currency), quantity: 3 });
      expect(ebay.listingFee).toBe(listing);
    });

    it('counts an empty quantity box as one item', () => {
      const one = calculateMarketplaceFees({ ...getDefaultInputs(), quantity: 1 });
      expect(calculateMarketplaceFees({ ...getDefaultInputs(), quantity: 0 })).toEqual(one);
    });

    it('charges a UK private seller nothing on eBay', () => {
      const inputs = { ...getDefaultInputs('GBP'), ebayCategory: 'uk_private_seller' as const };
      expect(calculateMarketplaceFees(inputs).ebay.totalFees).toBe(0);
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.salePrice = 0;

      const result = calculateMarketplaceFees(inputs);

      expect(result).toBeDefined();
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.salePrice = 3500;

      const result = calculateMarketplaceFees(inputs);

      expect(result).toBeDefined();
    });

    it('should yield finite outputs for NaN inputs (cleared/invalid fields)', () => {
      const inputs = getDefaultInputs();
      inputs.salePrice = NaN;
      inputs.shippingCharged = NaN;
      inputs.shippingCost = NaN;
      inputs.itemCost = NaN;
      inputs.quantity = NaN;

      const result = calculateMarketplaceFees(inputs);

      expect(Number.isFinite(result.etsy.totalFees)).toBe(true);
      expect(Number.isFinite(result.etsy.effectiveFeeRate)).toBe(true);
      expect(Number.isFinite(result.etsy.netProfit)).toBe(true);
      expect(Number.isFinite(result.ebay.totalFees)).toBe(true);
      expect(Number.isFinite(result.ebay.netProfit)).toBe(true);
      expect(Number.isFinite(result.feeSavings)).toBe(true);
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateMarketplaceFees(inputs);
      const result2 = calculateMarketplaceFees(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
