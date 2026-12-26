/**
 * BatchCost Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculateBatchCost } from '../../src/components/calculators/BatchCostCalculator/calculations';
import {
  DEFAULT_UNITS,
  MATERIAL_PRESETS,
} from '../../src/components/calculators/BatchCostCalculator/types';
import type { BatchCostInputs } from '../../src/components/calculators/BatchCostCalculator/types';

describe('BatchCostCalculator', () => {
  describe('calculateBatchCost', () => {
    it('should calculate with valid inputs', () => {
      const inputs: BatchCostInputs = {
        craftType: 'soap',
        batchName: 'Test Batch',
        unitsProduced: 10,
        materials: MATERIAL_PRESETS.soap,
        laborHours: 2,
        laborRate: 15,
        overheadPercent: 10,
        packagingCostPerUnit: 0.5,
        targetProfitMargin: 50,
        wholesaleDiscount: 30,
      };

      const result = calculateBatchCost(inputs);

      expect(result).toBeDefined();
      expect(result.totalMaterialCost).toBeGreaterThan(0);
      expect(result.totalCostPerUnit).toBeGreaterThan(0);
      expect(result.suggestedRetailPrice).toBeGreaterThan(result.totalCostPerUnit);
      expect(result.costBreakdown).toBeDefined();
    });

    it('should handle empty materials array', () => {
      const inputs: BatchCostInputs = {
        craftType: 'custom',
        batchName: 'Test',
        unitsProduced: 5,
        materials: [],
        laborHours: 1,
        laborRate: 20,
        overheadPercent: 10,
        packagingCostPerUnit: 0,
        targetProfitMargin: 50,
        wholesaleDiscount: 0,
      };

      const result = calculateBatchCost(inputs);

      expect(result).toBeDefined();
      expect(result.totalMaterialCost).toBe(0);
      expect(result.totalLaborCost).toBeGreaterThan(0);
    });

    it('should calculate profit margin correctly', () => {
      const inputs: BatchCostInputs = {
        craftType: 'candle',
        batchName: 'Test',
        unitsProduced: 10,
        materials: MATERIAL_PRESETS.candle,
        laborHours: 2,
        laborRate: 15,
        overheadPercent: 10,
        packagingCostPerUnit: 0.5,
        targetProfitMargin: 50,
        wholesaleDiscount: 0,
      };

      const result = calculateBatchCost(inputs);

      expect(result.profitPerUnit).toBeGreaterThan(0);
      expect(result.suggestedRetailPrice).toBeGreaterThan(result.totalCostPerUnit);
    });

    // Cost per unit is $5.00; margin is a share of the price, so price = 5 / (1 - margin)
    it.each([
      [0, 5],
      [50, 10],
      [75, 20],
      [80, 25],
      [90, 50],
      [100, 50],
      [150, 50],
    ])('gives a real price at a %d%% margin', (targetProfitMargin, price) => {
      const result = calculateBatchCost({
        craftType: 'custom',
        batchName: 'Test',
        unitsProduced: 10,
        materials: [{ id: '1', name: 'Wax', quantity: 10, unit: 'oz', costPerUnit: 2 }],
        laborHours: 2,
        laborRate: 15,
        overheadPercent: 0,
        packagingCostPerUnit: 0,
        targetProfitMargin,
        wholesaleDiscount: 50,
      });

      expect(result.suggestedRetailPrice).toBe(price);
    });

    // Cost per unit is $5.00, and shops pay half of the retail price
    it.each([
      [30, -1.43],
      [50, 0],
      [60, 1.25],
    ])('gives the wholesale profit at a %d%% margin', (targetProfitMargin, profit) => {
      const result = calculateBatchCost({
        craftType: 'custom',
        batchName: 'Test',
        unitsProduced: 10,
        materials: [{ id: '1', name: 'Wax', quantity: 10, unit: 'oz', costPerUnit: 2 }],
        laborHours: 2,
        laborRate: 15,
        overheadPercent: 0,
        packagingCostPerUnit: 0,
        targetProfitMargin,
        wholesaleDiscount: 50,
      });

      expect(result.wholesaleProfitPerUnit).toBeCloseTo(profit, 2);
    });

    it('has one wick and one container for each candle in the preset batch', () => {
      const each = MATERIAL_PRESETS.candle.filter((m) => m.unit === 'ea');

      expect(each.map((m) => m.quantity)).toEqual([DEFAULT_UNITS.candle, DEFAULT_UNITS.candle]);
    });

    it('should produce consistent results', () => {
      const inputs: BatchCostInputs = {
        craftType: 'soap',
        batchName: 'Test',
        unitsProduced: 10,
        materials: MATERIAL_PRESETS.soap,
        laborHours: 2,
        laborRate: 15,
        overheadPercent: 10,
        packagingCostPerUnit: 0.5,
        targetProfitMargin: 50,
        wholesaleDiscount: 30,
      };

      const result1 = calculateBatchCost(inputs);
      const result2 = calculateBatchCost(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
