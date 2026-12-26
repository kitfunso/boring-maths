/**
 * UKEmployerCostCalculator - Figure Pinning Tests
 *
 * These tests pin the numeric behavior of calculateEmployerCost() as
 * of the 2026/27 tax-year constants in
 * src/components/calculators/UKEmployerCostCalculator/types.ts. During the
 * 2026/27 tax-year refresh (Task D1-D5) the employer NIC rate/threshold,
 * Employment Allowance, auto-enrolment band and Apprenticeship Levy were all
 * confirmed unchanged against GOV.UK, so these pins carried over unchanged.
 */

import { describe, it, expect, afterAll, beforeAll, vi } from 'vitest';
import { calculateEmployerCost } from '../../src/components/calculators/UKEmployerCostCalculator/calculations';

beforeAll(() => vi.setSystemTime(new Date('2026-12-24T12:00:00')));
afterAll(() => vi.useRealTimers());

describe('UKEmployerCostCalculator', () => {
  describe('calculateEmployerCost', () => {
    it('below employer NIC threshold and below auto-enrolment lower limit: pins EMPLOYER_NIC_2025.threshold=5000 at types.ts:53 and AUTO_ENROLMENT.lowerLimit=6240 at types.ts:61', () => {
      const result = calculateEmployerCost({
        grossSalary: 4000,
        taxRegion: 'england',
        pensionRate: 3,
        includeApprenticeshipLevy: false,
        includeEmploymentAllowance: false,
        hasNICRelief: false,
      });

      expect(result.employerNIC).toBe(0);
      expect(result.employerNICRate).toBe(0);
      expect(result.pensionContribution).toBe(0);
      expect(result.apprenticeshipLevy).toBe(0);
      expect(result.totalEmployerCost).toBe(4000);
      expect(result.hiddenCostPercentage).toBe(0);
      expect(result.monthlySalary).toBeCloseTo(333.33, 2);
    });

    it('standard salary: pins EMPLOYER_NIC_2025.rate=0.15 at types.ts:52 and AUTO_ENROLMENT.upperLimit=50270 cap at types.ts:62', () => {
      const result = calculateEmployerCost({
        grossSalary: 60000,
        taxRegion: 'england',
        pensionRate: 3,
        includeApprenticeshipLevy: false,
        includeEmploymentAllowance: false,
        hasNICRelief: false,
      });

      expect(result.employerNIC).toBe(8250);
      expect(result.employerNICRate).toBe(13.8);
      // qualifying earnings capped at upperLimit (50270) even though gross
      // salary (60000) exceeds it: (50270 - 6240) * 0.03 = 1320.9
      expect(result.pensionContribution).toBeCloseTo(1320.9, 2);
      expect(result.totalEmployerCost).toBeCloseTo(69570.9, 2);
      expect(result.hiddenCostPercentage).toBe(16);
    });

    // GOV.UK, Rates and thresholds for employers 2026 to 2027: upper secondary threshold (under 21),
    // apprentice under 25 and veterans, each £50,270 per year, with 0% employer NIC up to it.
    it.each([
      { grossSalary: 25000, nic: 0 },
      { grossSalary: 50270, nic: 0 },
      { grossSalary: 60000, nic: 1459.5 },
    ])(
      'charges no employer NIC up to £50,270 for young staff, apprentices and veterans: $grossSalary gives $nic',
      ({ grossSalary, nic }) => {
        const result = calculateEmployerCost({
          grossSalary,
          taxRegion: 'england',
          pensionRate: 0,
          includeApprenticeshipLevy: false,
          includeEmploymentAllowance: false,
          hasNICRelief: true,
        });

        expect(result.employerNIC).toBe(nic);
      }
    );

    it('treats a negative salary as no salary', () => {
      const result = calculateEmployerCost({
        grossSalary: -5000,
        taxRegion: 'england',
        pensionRate: 3,
        includeApprenticeshipLevy: true,
        includeEmploymentAllowance: false,
        hasNICRelief: false,
      });

      expect(result.totalEmployerCost).toBe(0);
      expect(result.apprenticeshipLevy).toBe(0);
    });

    it('with employment allowance: pins EMPLOYMENT_ALLOWANCE=10500 at types.ts:57 fully offsetting employer NIC', () => {
      const result = calculateEmployerCost({
        grossSalary: 60000,
        taxRegion: 'england',
        pensionRate: 3,
        includeApprenticeshipLevy: false,
        includeEmploymentAllowance: true,
        hasNICRelief: false,
      });

      // (60000 - 5000) * 0.15 = 8250, minus 10500 allowance, floored at 0
      expect(result.employerNIC).toBe(0);
      expect(result.employerNICRate).toBe(0);
      expect(result.pensionContribution).toBeCloseTo(1320.9, 2);
      expect(result.totalEmployerCost).toBeCloseTo(61320.9, 2);
      expect(result.hiddenCostPercentage).toBe(2.2);
    });

    // GOV.UK, Pay Apprenticeship Levy: 0.5% of the annual pay bill, less £15,000 across the year,
    // so the levy starts at a £3 million pay bill. An employer past that point has used the £15,000,
    // and each extra salary adds the full 0.5%.
    it.each([
      { grossSalary: 60000, levy: 300 },
      { grossSalary: 100000, levy: 500 },
      { grossSalary: 0, levy: 0 },
    ])(
      'apprenticeship levy adds 0.5% of this salary: $grossSalary gives $levy',
      ({ grossSalary, levy }) => {
        const inputs = {
          grossSalary,
          taxRegion: 'england' as const,
          pensionRate: 3,
          includeEmploymentAllowance: false,
          hasNICRelief: false,
        };
        const without = calculateEmployerCost({ ...inputs, includeApprenticeshipLevy: false });
        const result = calculateEmployerCost({ ...inputs, includeApprenticeshipLevy: true });

        expect(result.apprenticeshipLevy).toBe(levy);
        expect(result.totalEmployerCost - without.totalEmployerCost).toBeCloseTo(levy, 2);
      }
    );

    it('boundary-exact: employer NIC before the allowance exactly equals EMPLOYMENT_ALLOWANCE=10500 at types.ts:57, leaving zero slack', () => {
      const result = calculateEmployerCost({
        grossSalary: 75000,
        taxRegion: 'england',
        pensionRate: 3,
        includeApprenticeshipLevy: false,
        includeEmploymentAllowance: true,
        hasNICRelief: false,
      });

      // (75000 - 5000) * 0.15 = 10500, exactly equal to EMPLOYMENT_ALLOWANCE
      expect(result.employerNIC).toBe(0);
      expect(result.employerNICRate).toBe(0);
      expect(result.pensionContribution).toBeCloseTo(1320.9, 2);
      expect(result.totalEmployerCost).toBeCloseTo(76320.9, 2);
      expect(result.hiddenCostPercentage).toBe(1.8);
    });
  });
});
