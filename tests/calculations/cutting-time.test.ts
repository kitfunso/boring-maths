/**
 * CuttingTime Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import {
  calculateCuttingTime,
  formatTime,
} from '../../src/components/calculators/CuttingTimeCalculator/calculations';
import type { CuttingTimeInputs } from '../../src/components/calculators/CuttingTimeCalculator/types';

const DRILLING: CuttingTimeInputs = {
  operationType: 'drilling',
  pathLength: 0,
  pathUnit: 'inches',
  feedRate: 20,
  feedUnit: 'ipm',
  numberOfPasses: 1,
  partLength: 0,
  holeDepth: 1,
  numberOfHoles: 100,
  peckDepth: 0.25,
  rapidRate: 400,
  rapidDistance: 0,
  toolChangeTime: 0,
  numberOfToolChanges: 0,
  setupTime: 0,
  quantity: 1,
};

describe('CuttingTimeCalculator', () => {
  // Between pecks the drill leaves the hole and goes back at the rapid rate.
  it.each([
    ['no peck', 1, 0, 5],
    ['a peck deeper than the hole', 1, 2, 5],
    ['4 pecks: returns 2 x (0.25 + 0.5 + 0.75) = 3 in', 1, 0.25, 5.75],
    ['11 pecks: returns 2 x 0.1 x 55 = 11 in', 1.1, 0.1, 8.25],
    ['30 pecks: returns 2 x 0.1 x 435 = 87 in', 3, 0.1, 36.75],
  ])('times 100 holes with %s', (_, holeDepth, peckDepth, minutes) => {
    const result = calculateCuttingTime({ ...DRILLING, holeDepth, peckDepth });

    expect(result.cuttingTime).toBe(minutes);
  });

  it.each([
    ['feed rate 0', { feedRate: 0 }],
    ['rapid rate 0 with moves to make', { rapidRate: 0 }],
    ['quantity 0', { quantity: 0 }],
    ['quantity below 0', { quantity: -5 }],
  ])('asks for a value and gives no numbers for %s', (_, change) => {
    const result = calculateCuttingTime({ ...DRILLING, ...change });

    expect(result.isValid).toBe(false);
    expect(Object.values(result).filter((v) => typeof v === 'number' && v !== 0)).toEqual([]);
  });

  it('prices the default drilling job of 10 parts at $31.13', () => {
    const result = calculateCuttingTime({
      ...DRILLING,
      numberOfHoles: 8,
      rapidDistance: 12,
      toolChangeTime: 0.25,
      numberOfToolChanges: 2,
      setupTime: 15,
      quantity: 10,
    });

    // 8 x 0.0575 + 0.03 + 0.5 = 0.99 min a part; 15 + 9.9 = 24.9 min at $75 an hour
    expect(result.costEstimate).toBe(31.13);
  });

  it('needs no rapid rate without rapid moves', () => {
    const result = calculateCuttingTime({ ...DRILLING, peckDepth: 0, rapidRate: 0 });

    expect(result.isValid).toBe(true);
    expect(result.totalCycleTime).toBe(5);
  });

  it.each([
    [0.996, '1.0 min'],
    [59.96, '1h 0m'],
    [239.9, '4h 0m'],
    [188, '3h 8m'],
  ])('shows %s minutes as %s', (minutes, text) => {
    expect(formatTime(minutes)).toBe(text);
  });

  describe('calculateCuttingTime', () => {
    it('should calculate milling time correctly', () => {
      const inputs: CuttingTimeInputs = {
        operationType: 'milling',
        pathLength: 60,
        pathUnit: 'inches',
        feedRate: 30,
        feedUnit: 'ipm',
        numberOfPasses: 2,
        partLength: 0,
        holeDepth: 0,
        numberOfHoles: 0,
        peckDepth: 0,
        rapidRate: 200,
        rapidDistance: 10,
        toolChangeTime: 15,
        numberOfToolChanges: 1,
        setupTime: 10,
        quantity: 1,
      };

      const result = calculateCuttingTime(inputs);

      // 60 inches at 30 IPM = 2 min per pass * 2 passes = 4 min cutting
      expect(result.cuttingTime).toBeGreaterThan(0);
      expect(result.totalCycleTime).toBeGreaterThan(result.cuttingTime);
      expect(result.partsPerHour).toBeGreaterThan(0);
    });

    it('should handle drilling operations', () => {
      const inputs: CuttingTimeInputs = {
        operationType: 'drilling',
        pathLength: 0,
        pathUnit: 'inches',
        feedRate: 5,
        feedUnit: 'ipm',
        numberOfPasses: 1,
        partLength: 0,
        holeDepth: 1,
        numberOfHoles: 10,
        peckDepth: 0.25,
        rapidRate: 200,
        rapidDistance: 5,
        toolChangeTime: 15,
        numberOfToolChanges: 0,
        setupTime: 5,
        quantity: 5,
      };

      const result = calculateCuttingTime(inputs);

      expect(result.cuttingTime).toBeGreaterThan(0);
      expect(result.totalJobTime).toBeGreaterThan(result.totalCycleTime);
    });

    it('should scale with quantity', () => {
      const base: CuttingTimeInputs = {
        operationType: 'milling',
        pathLength: 30,
        pathUnit: 'inches',
        feedRate: 30,
        feedUnit: 'ipm',
        numberOfPasses: 1,
        partLength: 0,
        holeDepth: 0,
        numberOfHoles: 0,
        peckDepth: 0,
        rapidRate: 200,
        rapidDistance: 5,
        toolChangeTime: 0,
        numberOfToolChanges: 0,
        setupTime: 0,
        quantity: 1,
      };

      const r1 = calculateCuttingTime({ ...base, quantity: 1 });
      const r10 = calculateCuttingTime({ ...base, quantity: 10 });

      expect(r10.totalJobTime).toBeGreaterThan(r1.totalJobTime);
    });

    it('should produce consistent results', () => {
      const inputs: CuttingTimeInputs = {
        operationType: 'milling',
        pathLength: 60,
        pathUnit: 'inches',
        feedRate: 30,
        feedUnit: 'ipm',
        numberOfPasses: 2,
        partLength: 0,
        holeDepth: 0,
        numberOfHoles: 0,
        peckDepth: 0,
        rapidRate: 200,
        rapidDistance: 10,
        toolChangeTime: 15,
        numberOfToolChanges: 1,
        setupTime: 10,
        quantity: 1,
      };

      const result1 = calculateCuttingTime(inputs);
      const result2 = calculateCuttingTime(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
