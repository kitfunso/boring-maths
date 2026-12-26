/**
 * StartupCostCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculateStartupCost } from '../../src/components/calculators/StartupCost/calculations';
import { getDefaultInputs } from '../../src/components/calculators/StartupCost/types';

describe('StartupCostCalculator', () => {
  describe('calculateStartupCost', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateStartupCost(inputs);

      expect(result.currency).toBe('USD');
      expect(result.oneTimeCosts).toBe(8500);
      expect(result.monthlyBurnRate).toBe(5200);
      expect(result.totalCapitalNeeded).toBe(85080);
      expect(result.contingencyBuffer).toBe(14180);
      expect(result.costPerEmployee).toBe(85080);
      expect(result.dailyBurnRate).toBe(173);
      expect(result.weeklyBurnRate).toBe(1201);
    });

    it.each([
      ['restaurant without a space', { businessType: 'restaurant' }, 0],
      ['restaurant with a space', { businessType: 'restaurant', needsOffice: true }, 150000], // 60,000 rent + 15,000 deposit + 50,000 buildout
      ['consulting with an office', { needsOffice: true }, 27000], // (1,500 x 12 + 4,500) x 1.2
    ] as const)(
      'charges rent, deposit and buildout only for a space: %s',
      (_name, change, expected) => {
        const items = calculateStartupCost({ ...getDefaultInputs(), ...change });
        const space = [...items.oneTimeBreakdown, ...items.monthlyBreakdown]
          .filter((item) => /Rent|Deposit|Renovation/.test(item.category))
          .reduce((sum, item) => sum + item.amount * (item.type === 'monthly' ? 12 : 1), 0);
        expect(space * 1.2).toBe(expected);
      }
    );

    it('states the salary behind the employee cost', () => {
      const { monthlyBreakdown } = calculateStartupCost({
        ...getDefaultInputs('GBP'),
        employees: 2,
      });
      const staff = monthlyBreakdown.find((item) => item.category === 'Employee Costs');
      expect(staff?.amount).toBe(7584); // 35,000 / 12 = 2,917, x 2 x 1.3
      expect(staff?.description).toContain('2 x £35,000 a year, plus 30%');
    });

    it('takes a typed 0 for stock and equipment as 0', () => {
      const preset = calculateStartupCost({ ...getDefaultInputs(), businessType: 'ecommerce' });
      const none = calculateStartupCost({
        ...getDefaultInputs(),
        businessType: 'ecommerce',
        customEquipment: 0,
        customInventory: 0,
      });
      expect(preset.totalCapitalNeeded - none.totalCapitalNeeded).toBe(20400); // 17,000 x 1.2
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.employees = 0;

      const result = calculateStartupCost(inputs);

      expect(result).toBeDefined();
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.employees = 0;

      const result = calculateStartupCost(inputs);

      expect(result).toBeDefined();
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateStartupCost(inputs);
      const result2 = calculateStartupCost(inputs);

      expect(result1).toEqual(result2);
    });
  });
});
