/**
 * SaaSMetricsCalculator Calculator - Unit Tests
 */

import { fireEvent, render, screen } from '@testing-library/preact';
import { h } from 'preact';
import { describe, it, expect } from 'vitest';
import SaaSMetrics from '../../src/components/calculators/SaaSMetrics/SaaSMetrics';
import { calculateSaaSMetrics } from '../../src/components/calculators/SaaSMetrics/calculations';
import { getDefaultInputs } from '../../src/components/calculators/SaaSMetrics/types';

describe('SaaSMetricsCalculator', () => {
  describe('calculateSaaSMetrics', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateSaaSMetrics(inputs);

      expect(result.currency).toBe('USD');
      expect(result.mrr).toBe(9900);
      expect(result.arr).toBe(118800);
      expect(result.ltv).toBe(1485);
      expect(result.ltvCacRatio).toBe(2.97); // under 3, as the warning says
      expect(result.cacPaybackMonths).toBeCloseTo(6.7, 1);
      expect(result.netRevenueRetention).toBe(95);
      expect(result.quickRatio).toBe(2);
      expect(result.ruleOf40).toBe(3); // 1.05^12 - 1 = 79.6% growth, less a 76.5% loss
      expect(result.magicNumber).toBe(1.19); // (990 - 495) x 12 / (10 x 500)
    });

    it('asks for no extra customer when a whole number covers the loss', () => {
      const inputs = { ...getDefaultInputs(), arpu: 6, grossMargin: 70, monthlyOpex: 462 };
      const text = calculateSaaSMetrics(inputs).insights.join(' ');
      expect(text).toContain('You need 10 more customers'); // 110 x 4.20 = 462
    });

    it('asks for enough customers to cover the costs from gross profit', () => {
      const text = calculateSaaSMetrics(getDefaultInputs()).insights.join(' ');
      expect(text).toContain('You need 103 more customers'); // 7,575 / 74.25 = 102.02
      expect(203 * 99 * 0.75).toBeGreaterThan(15000);
    });

    it.each([
      [9, 10, 5, 16],
      [19, 0, 5, 10],
    ])(
      'projects %i customers with growth %i and churn %i to %i',
      (customers, growthRate, churnRate, end) => {
        const result = calculateSaaSMetrics({
          ...getDefaultInputs(),
          customers,
          growthRate,
          churnRate,
        });
        expect(result.projections[11].customers).toBe(end);
      }
    );

    it('never lowers LTV when churn falls', () => {
      const ltv = [2, 1, 0.5, 0].map(
        (churnRate) => calculateSaaSMetrics({ ...getDefaultInputs(), churnRate }).ltv
      );
      expect(ltv).toEqual([...ltv].sort((a, b) => a - b));
    });

    it.each([
      ['no churn', { churnRate: 0 }, 'No churn'],
      ['no customers', { customers: 0 }, undefined],
    ])('makes up no quick ratio with %s', (_name, change, value) => {
      const result = calculateSaaSMetrics({ ...getDefaultInputs(), ...change });
      expect(result.healthScores.find((s) => s.metric === 'Quick Ratio')?.value).toBe(value);
    });

    it('scores a churn of 3% as excellent, like its text and the page', () => {
      const result = calculateSaaSMetrics({ ...getDefaultInputs(), churnRate: 3 });
      expect(result.healthScores.find((s) => s.metric === 'Monthly Churn')?.score).toBe(
        'excellent'
      );
    });

    // At 0.5% churn and 10% growth the ratio is 20; at 0% it was an invented 10, so worse.
    it('gives no invented quick ratio without churn', () => {
      const scores = (churnRate: number) =>
        calculateSaaSMetrics({ ...getDefaultInputs(), churnRate }).healthScores;
      const quick = (churnRate: number) =>
        scores(churnRate).find((s) => s.metric === 'Quick Ratio');
      expect(quick(0.5)?.value).toBe('20.0');
      expect(quick(0)?.value).toBe('No churn');
    });

    it('shows n/a for the Magic Number without an acquisition cost', () => {
      render(h(SaaSMetrics, {}));
      const magic = () => screen.getByText('Magic Number').nextElementSibling?.textContent;
      expect(magic()).toBe('1.19');
      fireEvent.input(screen.getByLabelText(/Customer Acquisition Cost/), {
        target: { value: '0' },
      });
      expect(magic()).toBe('n/a');
    });

    it('gives no acquisition score without an acquisition cost', () => {
      const result = calculateSaaSMetrics({ ...getDefaultInputs(), cac: 0 });
      expect(result.healthScores.map((s) => s.metric)).not.toContain('LTV:CAC Ratio');
    });

    it.each([{ arpu: 0 }, { customers: 0 }, { grossMargin: 0 }, { cac: 0, churnRate: 0 }])(
      'prints no Infinity or NaN with %o',
      (change) => {
        const result = calculateSaaSMetrics({ ...getDefaultInputs(), ...change });
        expect(JSON.stringify(result)).not.toMatch(/Infinity|NaN|null/);
      }
    );

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.customers = 0;

      const result = calculateSaaSMetrics(inputs);

      expect(result).toBeDefined();
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.customers = 10000;

      const result = calculateSaaSMetrics(inputs);

      expect(result).toBeDefined();
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateSaaSMetrics(inputs);
      const result2 = calculateSaaSMetrics(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
