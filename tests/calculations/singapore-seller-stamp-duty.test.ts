/** Table A: purchased on/after 4 Jul 2025 (16/12/8/4/0%). Table B: 11 Mar 2017-3 Jul 2025 (12/8/4/0%). */

import { afterEach, describe, it, expect, vi } from 'vitest';
import {
  calculateSingaporeSellerStampDuty,
  getDefaultInputs,
} from '../../src/components/calculators/SingaporeSellerStampDuty/calculations';

describe('SingaporeSellerStampDuty', () => {
  describe('sale date', () => {
    const originalTz = process.env.TZ;
    afterEach(() => {
      vi.useRealTimers();
      if (originalTz === undefined) delete process.env.TZ;
      else process.env.TZ = originalTz;
    });

    it('is the day in Singapore, not the UTC day before, for the default and an empty box', () => {
      process.env.TZ = 'Asia/Singapore';
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-07-06T23:00:00Z')); // 7 July, 7 am in Singapore
      expect(getDefaultInputs().saleDate).toBe('2026-07-07');
      const result = calculateSingaporeSellerStampDuty({
        salePrice: 1_000_000,
        purchaseDate: '2025-07-07',
        saleDate: '',
      });
      expect(result.rate).toBe(0.12);
    });
  });
  describe('calculateSingaporeSellerStampDuty', () => {
    it('charges 16% on Table A for a 5-month hold', () => {
      const result = calculateSingaporeSellerStampDuty({
        salePrice: 1_000_000,
        purchaseDate: '2026-01-01',
        saleDate: '2026-06-01',
      });
      expect(result.table).toBe('A');
      expect(result.totalMonthsHeld).toBe(5);
      expect(result.rate).toBe(0.16);
      expect(result.ssdPayable).toBeCloseTo(160_000, 2);
    });

    it('charges 12% on Table A for a 17-month hold', () => {
      const result = calculateSingaporeSellerStampDuty({
        salePrice: 1_000_000,
        purchaseDate: '2026-01-01',
        saleDate: '2027-06-01',
      });
      expect(result.table).toBe('A');
      expect(result.totalMonthsHeld).toBe(17);
      expect(result.rate).toBe(0.12);
      expect(result.ssdPayable).toBeCloseTo(120_000, 2);
    });

    it('charges 8% on Table B for a 17-month hold', () => {
      const result = calculateSingaporeSellerStampDuty({
        salePrice: 1_000_000,
        purchaseDate: '2020-01-01',
        saleDate: '2021-06-01',
      });
      expect(result.table).toBe('B');
      expect(result.totalMonthsHeld).toBe(17);
      expect(result.rate).toBe(0.08);
      expect(result.ssdPayable).toBeCloseTo(80_000, 2);
    });

    // IRAS example: bought 17 Mar 2017, "if the sale of the property is on or after 17 Mar 2020, no SSD is payable"
    it.each([
      ['2017-03-17', '2020-03-16', 0.04],
      ['2017-03-17', '2020-03-17', 0],
      ['2023-01-01', '2026-01-15', 0],
      ['2025-07-07', '2026-07-06', 0.16],
      ['2025-07-07', '2026-07-07', 0.12],
      ['2025-07-07', '2029-07-06', 0.04],
      ['2025-07-07', '2029-07-07', 0],
    ])('bought %s and sold %s is charged at %d', (purchaseDate, saleDate, rate) => {
      const result = calculateSingaporeSellerStampDuty({
        salePrice: 1_000_000,
        purchaseDate,
        saleDate,
      });
      expect(result.rate).toBe(rate);
    });

    // IRAS: "SSD payable to be rounded down to the nearest dollar"
    it.each([
      [1_234_567, 197_530], // 197,530.72
      [1_000_000, 160_000],
    ])('rounds 16% of %d down to %d', (salePrice, duty) => {
      const result = calculateSingaporeSellerStampDuty({
        salePrice,
        purchaseDate: '2025-07-07',
        saleDate: '2026-07-06',
      });
      expect(result.ssdPayable).toBe(duty);
    });

    it('charges 0% on Table B for a 6-year hold', () => {
      const result = calculateSingaporeSellerStampDuty({
        salePrice: 1_000_000,
        purchaseDate: '2020-01-01',
        saleDate: '2026-01-01',
      });
      expect(result.table).toBe('B');
      expect(result.totalMonthsHeld).toBe(72);
      expect(result.rate).toBe(0);
      expect(result.ssdPayable).toBe(0);
    });

    it('picks Table A for a purchase on 4 July 2025 exactly', () => {
      const result = calculateSingaporeSellerStampDuty({
        salePrice: 1_000_000,
        purchaseDate: '2025-07-04',
        saleDate: '2025-08-04',
      });
      expect(result.table).toBe('A');
    });

    it('picks Table B for a purchase on 3 July 2025 exactly', () => {
      const result = calculateSingaporeSellerStampDuty({
        salePrice: 1_000_000,
        purchaseDate: '2025-07-03',
        saleDate: '2025-08-03',
      });
      expect(result.table).toBe('B');
    });

    it('flags a purchase before 11 March 2017 as out of scope, never guessing a rate', () => {
      const result = calculateSingaporeSellerStampDuty({
        salePrice: 1_000_000,
        purchaseDate: '2017-03-10',
        saleDate: '2018-01-01',
      });
      expect(result.table).toBe('out-of-scope');
      expect(result.ssdPayable).toBe(0);
      expect(result.rate).toBe(0);
    });

    it('handles a sale date before the purchase date without crashing', () => {
      const result = calculateSingaporeSellerStampDuty({
        salePrice: 1_000_000,
        purchaseDate: '2026-01-01',
        saleDate: '2025-01-01',
      });
      expect(result.invalidDateRange).toBe(true);
      expect(result.ssdPayable).toBe(0);
    });
  });
});
