/**
 * FenceCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculateFence } from '../../src/components/calculators/FenceCalculator/calculations';
import { getDefaultInputs } from '../../src/components/calculators/FenceCalculator/types';

describe('FenceCalculator', () => {
  describe('calculateFence', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateFence(inputs);

      expect(result.currency).toBe('USD');
      expect(result.panelsNeeded).toBe(12);
      expect(result.postsNeeded).toBe(19);
      expect(result.concreteBags).toBe(38);
      expect(result.postCaps).toBe(19);
      expect(result.railsNeeded).toBe(24);
      expect(result.hardwareKits).toBe(6);
      expect(result.walkGateCount).toBe(1);
    });

    // 96 ft of fence, no gates or corners. A rigid panel sits between two posts; mesh runs past them.
    it.each([
      ['wood', 8, 12, 13],
      ['aluminum', 8, 16, 17],
      ['composite', 6, 16, 17],
      ['wood', 6, 16, 17],
      ['wood', 10, 12, 13],
      ['chain_link', 10, 10, 11],
      ['chain_link', 8, 10, 13],
    ] as const)('%s at %s ft spacing needs %s panels and %s posts', (material, spacing, panels, posts) => {
      const result = calculateFence({
        ...getDefaultInputs(),
        totalLength: 96,
        material,
        postSpacing: spacing,
        walkGates: 0,
        cornerCount: 0,
      });

      expect(result.panelsNeeded).toBe(panels);
      expect(result.postsNeeded).toBe(posts);
    });

    it.each([0, -20])('orders nothing for a fence of %s ft', (totalLength) => {
      const result = calculateFence({ ...getDefaultInputs(), totalLength });

      expect(result.postsNeeded).toBe(0);
      expect(result.concreteBags).toBe(0);
      expect(result.totalCostWithLabor).toBe(0);
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.totalLength = 0;

      const result = calculateFence(inputs);

      expect(result).toBeDefined();
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.totalLength = 10000;

      const result = calculateFence(inputs);

      expect(result).toBeDefined();
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateFence(inputs);
      const result2 = calculateFence(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
