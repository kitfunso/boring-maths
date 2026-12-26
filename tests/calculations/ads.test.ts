/**
 * AdsCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculateADS } from '../../src/components/calculators/ADSCalculator/calculations';
import { getDefaultInputs } from '../../src/components/calculators/ADSCalculator/types';

describe('AdsCalculator', () => {
  describe('calculateADS', () => {
    it('opens on a second home, the case the tool is for', () => {
      const result = calculateADS(getDefaultInputs());

      // The page's own worked example: a buy-to-let at £250,000
      expect(result.adsAmount).toBe(20000);
      expect(result.lbttAmount).toBe(2100);
      expect(result.totalTax).toBe(22100);
      expect(result.effectiveRate).toBeCloseTo(8.84, 2);
      expect(result.firstTimeBuyerSaving).toBe(0);
    });

    it('charges a first-time buyer with no other home £1,500 at £250,000', () => {
      const result = calculateADS({
        ...getDefaultInputs(),
        buyerType: 'first-time',
        isAdditionalProperty: false,
      });

      expect([result.adsAmount, result.lbttAmount, result.totalTax]).toEqual([0, 1500, 1500]);
      expect(result.effectiveRate).toBeCloseTo(0.6, 1);
      expect(result.firstTimeBuyerSaving).toBe(600);
    });

    it('gives no first-time buyer relief when ADS applies', () => {
      // LBTT(S)A 2013 sch 4A para 1(e): the relief needs a transaction schedule 2A does not apply to
      const result = calculateADS({
        ...getDefaultInputs(),
        buyerType: 'first-time',
        isAdditionalProperty: true,
      });

      expect(result.totalTax).toBe(22100);
      expect(result.firstTimeBuyerSaving).toBe(0);
    });

    it('should apply the 8% ADS rate for an additional property', () => {
      // £250,000, buyerType 'additional' (standard bands, since only
      // first-time buyers get the higher nil band):
      // band1: (145000-0+1)*0 = 0
      // band2: (250000-145001+1)*0.02 = 105000*0.02 = 2100
      // lbttAmount = 0+2100 = 2100
      // adsAmount = round(250000 * 0.08) = 20000
      // total = 2100 + 20000 = 22100
      const inputs = getDefaultInputs();
      inputs.propertyPrice = 250000;
      inputs.buyerType = 'additional';
      inputs.isAdditionalProperty = true;

      const result = calculateADS(inputs);

      expect(result.adsAmount).toBe(20000);
      expect(result.lbttAmount).toBe(2100);
      expect(result.totalTax).toBe(22100);
      expect(result.effectiveRate).toBeCloseTo(8.84, 4);
      expect(result.firstTimeBuyerSaving).toBe(0);
    });

    it('should not apply ADS below the £40,000 threshold', () => {
      // revenue.scot: ADS does not apply when the consideration for the
      // property being purchased is less than £40,000.
      // £39,999 additional property: LBTT bands give 0 (below the £145k nil
      // band) and ADS is 0 because the price is under the floor, so total = 0.
      const inputs = getDefaultInputs();
      inputs.propertyPrice = 39999;
      inputs.buyerType = 'additional';
      inputs.isAdditionalProperty = true;

      const result = calculateADS(inputs);

      expect(result.adsAmount).toBe(0);
      expect(result.lbttAmount).toBe(0);
      expect(result.totalTax).toBe(0);
    });

    it('should apply ADS at exactly £40,000', () => {
      // ADS = round(40000 * 0.08) = 3200; LBTT bands give 0 below £145k.
      const inputs = getDefaultInputs();
      inputs.propertyPrice = 40000;
      inputs.buyerType = 'additional';
      inputs.isAdditionalProperty = true;

      const result = calculateADS(inputs);

      expect(result.adsAmount).toBe(3200);
      expect(result.totalTax).toBe(3200);
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.propertyPrice = 0;

      const result = calculateADS(inputs);

      expect(result).toBeDefined();
      expect(typeof result.adsAmount).toBe('number');
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.propertyPrice = 25000000;

      const result = calculateADS(inputs);

      expect(result).toBeDefined();
      expect(typeof result.adsAmount).toBe('number');
      expect(isFinite(result.adsAmount)).toBe(true);
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateADS(inputs);
      const result2 = calculateADS(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
