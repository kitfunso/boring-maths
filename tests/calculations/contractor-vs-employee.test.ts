/** Contractor vs employee. Goldens are hand-computed from the 2026 US, 2026/27 UK and EU country rules. */

import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import {
  calculateComparison_main,
  formatHourlyRate,
} from '../../src/components/calculators/ContractorVsEmployeeCalculator/calculations';
import { getDefaultInputs } from '../../src/components/calculators/ContractorVsEmployeeCalculator/types';
import type { ContractorVsEmployeeInputs } from '../../src/components/calculators/ContractorVsEmployeeCalculator/types';
import { contractorTax } from '../../src/components/calculators/ContractorVsEmployeeCalculator/taxModels';
import { calculateSalary } from '../../src/components/calculators/EUSalaryCalculator/calculations';

// The figures below are the 2026 ones; rates-2027-*.test.ts covers the switch
beforeAll(() => {
  vi.setSystemTime(new Date('2026-12-24T12:00:00'));
});
afterAll(() => {
  vi.useRealTimers();
});

describe('ContractorVsEmployeeCalculator', () => {
  describe('USD', () => {
    it('taxes the contractor on profit with SE tax, the standard and QBI deductions and state tax', () => {
      // Revenue 144,000; profit 139,100 after 2,400 expenses and 2,500 services
      // SE 19,654.20; AGI 139,100 - 9,827.10 - 21,600 - 7,200 = 100,472.90
      // Taxable 84,372.90 less QBI 16,874.58 = 67,498.32 -> federal 9,561.63; state 5% of AGI 5,023.64
      const { contractor } = calculateComparison_main(getDefaultInputs('USD'));
      expect(contractor.grossIncome).toBe(144000);
      expect(contractor.socialTax).toBeCloseTo(19654.20405, 4);
      expect(contractor.incomeTax).toBeCloseTo(14585.274943, 4);
      expect(contractor.netIncome).toBeCloseTo(76060.521007, 4);
    });

    it('taxes the employee on brackets after the standard deduction plus FICA', () => {
      // Pay 110,000: federal on 93,900 = 15,370; state 5,500; FICA 6,820 + 1,595
      const { employee, comparison } = calculateComparison_main(getDefaultInputs('USD'));
      expect(employee.incomeTax).toBeCloseTo(20870, 6);
      expect(employee.socialTax).toBeCloseTo(8415, 6);
      expect(employee.netIncome).toBeCloseTo(80715, 6);
      // Contractor 76,060.52 + 21,600 own retirement; employee 80,715 + 12,960 benefits (no PTO on top)
      expect(employee.totalValue).toBeCloseTo(93675, 6);
      expect(comparison.winner).toBe('contractor');
      expect(comparison.annualDifference).toBeCloseTo(3985.521007, 4);
    });

    it('gives no extra value for paid days off, which the salary already pays', () => {
      const inputs = getDefaultInputs('USD');
      const none = { ...inputs, paidTimeOffDays: 0, paidHolidaysDays: 0 };
      expect(calculateComparison_main(none).employee.totalValue).toBeCloseTo(
        calculateComparison_main(inputs).employee.totalValue,
        6
      );
    });

    it('values the employer match as a percentage of salary', () => {
      const inputs = { ...getDefaultInputs('USD'), employer401kMatch: 3 };
      expect(inputs).not.toHaveProperty('employer401kMatchLimit');
      expect(calculateComparison_main(inputs).employee.retirementMatchValue).toBeCloseTo(3000, 6);
    });

    it('never makes the contractor worse off for saving into their own retirement', () => {
      const value = (contractorRetirementContribPercent: number) =>
        calculateComparison_main({
          ...getDefaultInputs('USD'),
          contractorRetirementContribPercent,
        }).contractor.totalValue;
      expect(value(15)).toBeGreaterThan(value(0));
    });

    it('adds the 0.9% Additional Medicare above the filing threshold', () => {
      const inputs: ContractorVsEmployeeInputs = {
        ...getDefaultInputs('USD'),
        employeeSalary: 250000,
        employeeBonusPercent: 0,
      };
      // 184,500 x 6.2% + 250,000 x 1.45% + 50,000 x 0.9%
      expect(calculateComparison_main(inputs).employee.socialTax).toBeCloseTo(15514, 6);
      const joint = calculateComparison_main({ ...inputs, filingStatus: 'married_jointly' });
      expect(joint.employee.socialTax).toBeCloseTo(15064, 6);
    });

    it('caps contractor Social Security at the 2026 wage base', () => {
      const inputs: ContractorVsEmployeeInputs = {
        ...getDefaultInputs('USD'),
        contractorHourlyRate: 125,
        contractorWeeksPerYear: 50,
      };
      // Profit 245,100 x 92.35% = 226,349.85; 184,500 x 12.4% + 226,349.85 x 2.9% + 26,349.85 x 0.9%
      const { contractor } = calculateComparison_main(inputs);
      expect(contractor.socialTax).toBeCloseTo(29679.29, 2);
    });

    it('solves break-even on the same tax model', () => {
      const result = calculateComparison_main(getDefaultInputs('USD'));
      const atBreakEven = calculateComparison_main({
        ...getDefaultInputs('USD'),
        contractorHourlyRate: result.comparison.breakEvenContractRate ?? 0,
      });
      expect(atBreakEven.contractor.totalValue).toBeCloseTo(93675, 2);
      expect(result.comparison.recommendedContractRate).toBe(
        Math.ceil(((result.comparison.breakEvenContractRate ?? 0) * 1.1) / 5) * 5
      );

      const salaryEven = calculateComparison_main({
        ...getDefaultInputs('USD'),
        employeeSalary: result.comparison.breakEvenSalary ?? 0,
      });
      expect(salaryEven.employee.totalValue).toBeCloseTo(result.contractor.totalValue, 2);
    });
  });

  describe('GBP', () => {
    it('charges the contractor Class 4 NI on profit and income tax after pension relief', () => {
      // Profit 105,600 - 2,400 - 2,000 = 101,200; Class 4: 37,700 x 6% + 50,930 x 2% = 3,280.60
      // Income tax on 101,200 - 15,840 pension = 85,360: 37,700 x 20% + 35,090 x 40% = 21,576
      const { contractor } = calculateComparison_main(getDefaultInputs('GBP'));
      expect(contractor.socialTax).toBeCloseTo(3280.6, 6);
      expect(contractor.incomeTax).toBeCloseTo(21576, 6);
      expect(contractor.netIncome).toBeCloseTo(58703.4, 6);
    });

    it('charges the employee income tax and Class 1 NI, not US FICA', () => {
      // Pay 77,000: tax 37,700 x 20% + 26,730 x 40% = 18,232; NI 37,700 x 8% + 26,730 x 2% = 3,550.60
      const { employee } = calculateComparison_main(getDefaultInputs('GBP'));
      expect(employee.incomeTax).toBeCloseTo(18232, 6);
      expect(employee.socialTax).toBeCloseTo(3550.6, 6);
    });

    it('taxes pay above 100,000 on the fixed 37,700 basic band', () => {
      // Pay 110,000, allowance 7,570: 37,700 x 20% + 64,730 x 40% = 33,432
      const { employee } = calculateComparison_main({
        ...getDefaultInputs('GBP'),
        employeeSalary: 110000,
        employeeBonusPercent: 0,
      });
      expect(employee.incomeTax).toBeCloseTo(33432, 6);
    });
  });

  describe('EUR', () => {
    it('uses the chosen country model for the employee', () => {
      const inputs = { ...getDefaultInputs('EUR'), euCountry: 'IE' };
      const pay = inputs.employeeSalary * (1 + inputs.employeeBonusPercent / 100);
      const ireland = calculateSalary({ countryCode: 'IE', grossSalary: pay });
      const { employee } = calculateComparison_main(inputs);
      expect(employee.incomeTax).toBeCloseTo(ireland.incomeTax, 6);
      expect(employee.socialTax).toBeCloseTo(ireland.socialSecurity, 6);
    });

    it('charges the contractor the entered social rate on profit', () => {
      // Profit 115,200 - 2,400 - 2,200 = 110,600 at 15%
      const { contractor } = calculateComparison_main(getDefaultInputs('EUR'));
      expect(contractor.socialTax).toBeCloseTo(16590, 6);
      const germany = calculateSalary({ countryCode: 'DE', grossSalary: 110600 - 17280 });
      expect(contractor.incomeTax).toBeCloseTo(germany.incomeTax, 6);
    });

    // Taxed on 93,320 less employee contributions, straight through the 2026 bands. As a salary the
    // same amount is taxed 17,791 in Austria (13th and 14th salary) and 13,877 in France (10% off)
    it.each([
      ['AT', 22581.39],
      ['FR', 15387.94],
    ])('gives a contractor in %s no tax relief that only employees get', (euCountry, tax) => {
      const inputs = { ...getDefaultInputs('EUR'), euCountry };
      expect(calculateComparison_main(inputs).contractor.incomeTax).toBeCloseTo(tax, 2);
    });

    // 93,320 less contributions of 16,729.61: 1,729 + 4,438.20 + 13,870 + 48% of 4,630.39.
    // France, less 19,050.18 (ceiling 48,900): 18,375 x 11% + 30% of 44,039.82
    it.each([
      ['AT', 22259.79],
      ['FR', 15233.2],
    ])('taxes a contractor in %s on the 2027 scale from 1 January', (euCountry, tax) => {
      const inputs = { ...getDefaultInputs('EUR'), euCountry };
      expect(calculateComparison_main(inputs, 2027).contractor.incomeTax).toBeCloseTo(tax, 2);
    });

    it('pays no employee wage bonus to a contractor with a small profit', () => {
      // Profit 15,000. A Belgian employee on 15,000 gets money back through the work bonus
      const { contractor } = calculateComparison_main({
        ...getDefaultInputs('EUR'),
        euCountry: 'BE',
        contractorHourlyRate: (15000 + 4600) / 1920,
        contractorRetirementContribPercent: 0,
      });
      expect(contractor.incomeTax).toBe(0);
    });

    it('charges a French contractor the extra 3% and 4% on a high income', () => {
      // Section F31130: 3% from 250,000 to 500,000 and 4% above, on top of the 45% band
      const at = (income: number) =>
        contractorTax(income, 0, 0, {
          year: 2026,
          currency: 'EUR',
          filingStatus: 'single',
          stateTaxRate: 0,
          euCountry: 'FR',
          selfEmployedSocialRate: 0,
        }).incomeTax;
      const social = (income: number) =>
        calculateSalary({ countryCode: 'FR', grossSalary: income }).socialSecurity;
      const step = 1000 - (social(1001000) - social(1000000));
      expect(at(1001000) - at(1000000)).toBeCloseTo(step * 0.49, 6);
    });

    it('charges a Dutch contractor the national insurance in box 1', () => {
      // 38,883 x 27.65% = 10,751.15, less 27.65/35.75 of the labour credit of 2,577.94 (1,993.85)
      const { contractor } = calculateComparison_main({
        ...getDefaultInputs('EUR'),
        euCountry: 'NL',
        selfEmployedSocialRate: 0,
      });
      expect(contractor.socialTax).toBeCloseTo(8757.3, 0);
    });

    it('keeps the French relief on small tax bills, which everyone gets', () => {
      // Profit 25,000, contributions 5,210.06, tax 900.89 less 489.35 of relief
      const { contractor } = calculateComparison_main({
        ...getDefaultInputs('EUR'),
        euCountry: 'FR',
        contractorHourlyRate: (25000 + 4600) / 1920,
        contractorRetirementContribPercent: 0,
      });
      expect(contractor.incomeTax).toBeCloseTo(411.55, 2);
    });
  });

  it.each([
    ['GBP', 'inside-IR35'],
    ['EUR', 'rough guide'],
  ] as const)('says next to the %s tax row what the contractor model leaves out', (cur, words) => {
    const { lineItems } = calculateComparison_main(getDefaultInputs(cur));
    expect(lineItems.some((item) => item.note?.includes(words))).toBe(true);
  });

  it('stops the US retirement contribution at the 2026 plan limit', () => {
    // Notice 2025-67: "increased in 2026 from $70,000 to $72,000". 300 x 2,000 hours x 15% = 90,000
    const inputs = {
      ...getDefaultInputs('USD'),
      contractorHourlyRate: 300,
      contractorWeeksPerYear: 50,
    };
    expect(calculateComparison_main(inputs).contractor.retirementContribution).toBe(72000);
  });

  it.each([
    [40, 200000, 1.3],
    [40, 60000, 1.7],
    [35, 200000, 1.5],
    [35, 60000, 2.0],
  ])(
    'at %i billed hours and $%i breaks even at the multiple the page names',
    (hours, salary, x) => {
      const inputs = {
        ...getDefaultInputs('USD'),
        contractorBillableHoursPerWeek: hours,
        employeeSalary: salary,
      };
      const rate = calculateComparison_main(inputs).comparison.breakEvenContractRate ?? 0;
      expect(rate / (salary / 2080)).toBeCloseTo(x, 1);
    }
  );

  it('gives no break-even rate when there are no billable hours', () => {
    const inputs = { ...getDefaultInputs('USD'), contractorBillableHoursPerWeek: 0 };
    const { comparison } = calculateComparison_main(inputs);
    expect(comparison.breakEvenContractRate).toBeNull();
    expect(comparison.recommendedContractRate).toBeNull();
  });

  it.each(['USD', 'GBP', 'EUR'] as const)('reads a negative %s amount as 0', (currency) => {
    const base = getDefaultInputs(currency);
    expect(calculateComparison_main({ ...base, employeeSalary: -50000 })).toEqual(
      calculateComparison_main({ ...base, employeeSalary: 0 })
    );
    expect(calculateComparison_main({ ...base, contractorBusinessExpensesMonthly: -500 })).toEqual(
      calculateComparison_main({ ...base, contractorBusinessExpensesMonthly: 0 })
    );
  });

  it.each(['USD', 'GBP', 'EUR'] as const)('stays finite in %s from zero to very large', (cur) => {
    for (const amount of [0, 0.5, 1, 1e4, 1e9]) {
      const { contractor, employee, comparison } = calculateComparison_main({
        ...getDefaultInputs(cur),
        contractorHourlyRate: amount,
        employeeSalary: amount,
      });
      for (const n of [contractor, employee, comparison].flatMap((o) => Object.values(o))) {
        if (n !== comparison.winner) expect(Number.isFinite(n)).toBe(true);
      }
    }
  });

  it('puts the minus sign before the currency symbol', () => {
    expect(formatHourlyRate(-6.3, 'USD')).toBe('-$6.30/hr');
    expect(formatHourlyRate(50, 'GBP')).toBe('£50.00/hr');
  });

  it('should produce consistent results', () => {
    const inputs = getDefaultInputs('USD');
    expect(calculateComparison_main(inputs)).toEqual(calculateComparison_main(inputs));
  });

  it('should yield finite outputs when numeric inputs are NaN', () => {
    const nanInputs: ContractorVsEmployeeInputs = {
      ...getDefaultInputs('USD'),
      contractorHourlyRate: NaN,
      employeeSalary: NaN,
      stateTaxRate: NaN,
    };

    const result = calculateComparison_main(nanInputs);

    expect(Number.isFinite(result.contractor.netIncome)).toBe(true);
    expect(Number.isFinite(result.employee.netIncome)).toBe(true);
    expect(Number.isFinite(result.comparison.annualDifference)).toBe(true);
    expect(Number.isFinite(result.comparison.breakEvenContractRate)).toBe(true);
  });
});
