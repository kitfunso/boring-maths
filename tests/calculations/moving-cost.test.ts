/**
 * MovingCostCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculateMovingCost } from '../../src/components/calculators/MovingCost/calculations';
import { getDefaultInputs } from '../../src/components/calculators/MovingCost/types';

describe('MovingCostCalculator', () => {
  describe('calculateMovingCost', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateMovingCost(inputs);

      expect(result.currency).toBe('USD');
      expect(result.totalCost).toBe(1420);
      expect(result.lowEstimate).toBe(1136);
      expect(result.highEstimate).toBe(1704);
      expect(result.movingServiceCost).toBe(1000);
      expect(result.packingCost).toBe(0);
      expect(result.suppliesCost).toBe(90);
      expect(result.storageCost).toBe(0);
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.distance = 0;

      const result = calculateMovingCost(inputs);

      expect(result).toBeDefined();
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.distance = 2000;

      const result = calculateMovingCost(inputs);

      expect(result).toBeDefined();
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateMovingCost(inputs);
      const result2 = calculateMovingCost(inputs);

      expect(result1).toEqual(result2);
    });

    it.each([
      // two-bed base 900 + 250 for the first 50 miles + 5,000 lb x $0.50 per 1,000 lb-mile
      ['long_distance', 200, 1525, 1961],
      ['cross_country', 1000, 3525, 4321],
    ] as const)(
      'prices a %s move of %i miles by weight and distance',
      (moveType, d, svc, total) => {
        const result = calculateMovingCost({ ...getDefaultInputs(), moveType, distance: d });

        expect(result.movingServiceCost).toBe(svc);
        expect(result.totalCost).toBe(total);
      }
    );

    it('50 miles cost the same as a local and as a long distance move', () => {
      const service = (moveType: 'local' | 'long_distance') =>
        calculateMovingCost({ ...getDefaultInputs(), homeSize: 'studio', moveType, distance: 50 })
          .movingServiceCost;
      expect(service('long_distance')).toBe(service('local'));
    });

    it('a DIY mover pays no stairs fee and no mover insurance', () => {
      const { costItems } = calculateMovingCost({
        ...getDefaultInputs(),
        moveMethod: 'diy',
        hasStairs: true,
      });
      const names = costItems.map((item) => item.category);
      expect(names).not.toContain('Access Fees');
      expect(names).not.toContain('Moving Insurance');
    });

    it.each(['local', 'long_distance', 'cross_country'] as const)(
      'DIY cuts the whole service cost of a %s move, distance included',
      (moveType) => {
        const inputs = { ...getDefaultInputs(), moveType, distance: 50 };
        const full = calculateMovingCost(inputs).movingServiceCost;
        const diy = calculateMovingCost({ ...inputs, moveMethod: 'diy' });

        expect(Math.abs(diy.movingServiceCost - full * 0.3)).toBeLessThan(1);
        expect(Math.abs(diy.savingsVsFullService - full * 0.7)).toBeLessThan(1);
      }
    );

    it('peak premium is the difference between the peak and the off-peak service cost', () => {
      const offPeak = calculateMovingCost(getDefaultInputs());
      const peak = calculateMovingCost({ ...getDefaultInputs(), season: 'peak' });

      expect(peak.peakSeasonPremium).toBe(peak.movingServiceCost - offPeak.movingServiceCost);
    });

    it('charges insurance only as cover above the included basic liability', () => {
      const item = calculateMovingCost(getDefaultInputs()).costItems.find(
        (i) => i.category === 'Moving Insurance'
      );
      expect(item?.description).toContain('above the basic liability');
    });

    it.each([
      ['local', 'off_peak', '4-6'],
      ['cross_country', 'off_peak', '6-8'],
      ['local', 'peak', '8-12'],
    ] as const)('tells a %s %s mover to book %s weeks ahead', (moveType, season, weeks) => {
      const { tips } = calculateMovingCost({ ...getDefaultInputs(), moveType, season });
      expect(tips.join(' ')).toContain(`Book movers ${weeks} weeks`);
    });
  });
});
