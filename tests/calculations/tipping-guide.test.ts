/**
 * Tipping Guide Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculateTippingGuide } from '../../src/components/calculators/TippingGuideCalculator/calculations';
import {
  TIPPING_DATA,
  type TippingGuideInputs,
} from '../../src/components/calculators/TippingGuideCalculator/types';

describe('TippingGuideCalculator', () => {
  describe('calculateTippingGuide', () => {
    it('calculates US restaurant tip correctly (20%)', () => {
      const inputs: TippingGuideInputs = {
        country: 'US',
        serviceType: 'restaurant',
        billAmount: 100,
      };

      const result = calculateTippingGuide(inputs);

      expect(result.suggestedTipPercent).toBe(0.2);
      expect(result.tipAmount).toBe(20);
      expect(result.totalWithTip).toBe(120);
      expect(result.isServiceIncluded).toBe(false);
    });

    it('returns zero tip for Japan restaurant', () => {
      const inputs: TippingGuideInputs = {
        country: 'Japan',
        serviceType: 'restaurant',
        billAmount: 5000,
      };

      const result = calculateTippingGuide(inputs);

      expect(result.suggestedTipPercent).toBe(0);
      expect(result.tipAmount).toBe(0);
      expect(result.totalWithTip).toBe(5000);
      expect(result.isServiceIncluded).toBe(true);
      expect(result.culturalNote).toContain('rude');
    });

    it('adds up on screen: bill plus tip is the total', () => {
      const result = calculateTippingGuide({ country: 'US', serviceType: 'taxi', billAmount: 6.7 });
      expect(result.totalWithTip).toBeCloseTo(6.7 + result.tipAmount, 5);
    });

    it('marks service as included for France restaurant', () => {
      const inputs: TippingGuideInputs = {
        country: 'France',
        serviceType: 'restaurant',
        billAmount: 80,
      };

      const result = calculateTippingGuide(inputs);

      expect(result.isServiceIncluded).toBe(true);
      expect(result.suggestedTipPercent).toBe(0.05);
      expect(result.tipAmount).toBe(4);
      expect(result.totalWithTip).toBe(84);
    });

    it('calculates UK restaurant tip (10%)', () => {
      const inputs: TippingGuideInputs = {
        country: 'UK',
        serviceType: 'restaurant',
        billAmount: 60,
      };

      const result = calculateTippingGuide(inputs);

      expect(result.suggestedTipPercent).toBe(0.1);
      expect(result.tipAmount).toBe(6);
      expect(result.totalWithTip).toBe(66);
      // A service charge is common but not on every UK bill: the note says to check first.
      expect(result.isServiceIncluded).toBe(false);
    });

    it('calculates Canada delivery tip (15%)', () => {
      const inputs: TippingGuideInputs = {
        country: 'Canada',
        serviceType: 'delivery',
        billAmount: 40,
      };

      const result = calculateTippingGuide(inputs);

      expect(result.suggestedTipPercent).toBe(0.15);
      expect(result.tipAmount).toBe(6);
      expect(result.totalWithTip).toBe(46);
    });

    it('rounds to 2 decimal places', () => {
      const inputs: TippingGuideInputs = {
        country: 'Germany',
        serviceType: 'restaurant',
        billAmount: 33.33,
      };

      const result = calculateTippingGuide(inputs);

      // 33.33 * 0.10 = 3.333, should round to 3.33
      expect(result.tipAmount).toBe(3.33);
      expect(result.totalWithTip).toBe(36.66);
    });

    it('rounds total up to nearest whole number', () => {
      const inputs: TippingGuideInputs = {
        country: 'US',
        serviceType: 'restaurant',
        billAmount: 47.5,
      };

      const result = calculateTippingGuide(inputs);

      // 47.5 * 0.20 = 9.50, total = 57.00
      expect(result.totalWithTip).toBe(57);
      expect(result.roundedTotal).toBe(57);
    });

    it('rounds up when total is not whole', () => {
      const inputs: TippingGuideInputs = {
        country: 'US',
        serviceType: 'taxi',
        billAmount: 23,
      };

      const result = calculateTippingGuide(inputs);

      // 23 * 0.15 = 3.45, total = 26.45
      expect(result.tipAmount).toBe(3.45);
      expect(result.totalWithTip).toBe(26.45);
      expect(result.roundedTotal).toBe(27);
    });

    it('preserves currency in result', () => {
      const inputs: TippingGuideInputs = {
        country: 'Italy',
        serviceType: 'hotel',
        billAmount: 200,
      };

      const result = calculateTippingGuide(inputs);

      expect(result.currency).toBe('EUR');
    });

    it.each([
      ['Japan', 'JPY'],
      ['Australia', 'AUD'],
      ['Canada', 'CAD'],
      ['Brazil', 'BRL'],
      ['Mexico', 'MXN'],
      ['UK', 'GBP'],
    ] as const)('shows a bill from %s in %s', (country, currency) => {
      const result = calculateTippingGuide({ country, serviceType: 'taxi', billAmount: 100 });
      expect(result.currency).toBe(currency);
    });

    it.each([
      ['Brazil', 'restaurant', 100, 100, 100], // the 10% is on the bill already
      ['US', 'hotel', 200.5, 200.5, 200.5], // $2-5 a night, not 15% of the room
      ['Japan', 'bar', 10.5, 10.5, 10.5], // no tip, so no rounding up
      ['US', 'delivery', 10, 13, 13], // $3 minimum
      ['US', 'delivery', 0, 0, 0],
      ['Canada', 'delivery', 12, 15, 15],
      ['France', 'taxi', 100, 100, 100], // "Round up to the nearest euro": already whole
      ['France', 'taxi', 23.4, 24, 24],
      ['Australia', 'taxi', 41.2, 42, 42],
      ['Italy', 'delivery', 30.5, 30.5, 30.5], // "A euro or two", not 5%
    ] as const)(
      '%s %s bill of %f comes to %f, rounded %f',
      (country, serviceType, billAmount, total, rounded) => {
        const result = calculateTippingGuide({ country, serviceType, billAmount });
        expect(result.totalWithTip).toBe(total);
        expect(result.roundedTotal).toBe(rounded);
      }
    );

    it('handles zero bill amount gracefully', () => {
      const inputs: TippingGuideInputs = {
        country: 'US',
        serviceType: 'restaurant',
        billAmount: 0,
      };

      const result = calculateTippingGuide(inputs);

      expect(result.tipAmount).toBe(0);
      expect(result.totalWithTip).toBe(0);
      expect(result.roundedTotal).toBe(0);
    });

    it('returns correct data for Mexico bar', () => {
      const inputs: TippingGuideInputs = {
        country: 'Mexico',
        serviceType: 'bar',
        billAmount: 500,
      };

      const result = calculateTippingGuide(inputs);

      expect(result.suggestedTipPercent).toBe(0.1);
      expect(result.tipAmount).toBe(50);
      expect(result.totalWithTip).toBe(550);
      expect(result.isServiceIncluded).toBe(false);
    });

    it('returns correct data for Australia hairdresser', () => {
      const inputs: TippingGuideInputs = {
        country: 'Australia',
        serviceType: 'hairdresser',
        billAmount: 80,
      };

      const result = calculateTippingGuide(inputs);

      expect(result.suggestedTipPercent).toBe(0.1);
      expect(result.tipAmount).toBe(8);
      expect(result.totalWithTip).toBe(88);
      expect(result.isServiceIncluded).toBe(false);
    });
  });

  // Emily Post: "Wait service (sit down) 15-20%, pre-tax"; the tip tool and the guide say the same
  it('gives the US restaurant range that the rest of the site gives', () => {
    expect(TIPPING_DATA.US.services.restaurant.culturalNote).toContain('15-20%');
  });
});
