import { describe, expect, it } from 'vitest';
import { calculate401k } from '../../src/components/calculators/401kCalculator/calculations';
import { getDefaultInputs as get401kDefaults } from '../../src/components/calculators/401kCalculator/types';
import { calculateHSA } from '../../src/components/calculators/HSACalculator/calculations';
import { getDefaultInputs as getHSADefaults } from '../../src/components/calculators/HSACalculator/types';
import { calculateOvertime } from '../../src/components/calculators/OvertimeCalculator/calculations';
import { getDefaultInputs as getOvertimeDefaults } from '../../src/components/calculators/OvertimeCalculator/types';
import {
  calculateRothIRA,
  getDefaultInputs as getRothDefaults,
} from '../../src/components/calculators/RothIRACalculator/calculations';
import { calculateCapitalGainsTax } from '../../src/components/calculators/USCapitalGainsTaxCalculator/calculations';
import { getDefaultInputs as getGainDefaults } from '../../src/components/calculators/USCapitalGainsTaxCalculator/types';

const total401k = (change: object) =>
  calculate401k({ ...get401kDefaults(), ...change }).totalAtRetirement;
const hsaBalance = (change: object) =>
  calculateHSA({ ...getHSADefaults(), ...change }).projectedBalance;
const roth = (change: object) => calculateRothIRA({ ...getRothDefaults(), ...change }).futureValue;
const overtime = (change: object) =>
  calculateOvertime({ ...getOvertimeDefaults(), ...change }).annualGrossOT;
const gainTax = (change: object) =>
  calculateCapitalGainsTax({ ...getGainDefaults(), ...change }).totalTax;

describe('values a user can type into the savings calculators', () => {
  it.each([
    ['401k contribution', total401k, 'contributionPercent'],
    ['401k match limit', total401k, 'employerMatchLimit'],
    ['401k salary', total401k, 'annualSalary'],
    ['HSA contribution', hsaBalance, 'annualContribution'],
    ['overtime hourly rate', overtime, 'hourlyRate'],
    ['purchase price', gainTax, 'purchasePrice'],
  ])('reads a negative %s as zero', (_name, run, field) => {
    expect(run({ [field]: -100 })).toBe(run({ [field]: 0 }));
  });

  it.each([
    ['401k return', total401k, 'annualReturn'],
    ['401k retirement age', total401k, 'retirementAge'],
    ['HSA return', hsaBalance, 'expectedReturn'],
    ['Roth return', roth, 'expectedReturn'],
    ['Roth retirement age', roth, 'retirementAge'],
  ])('keeps a very large %s finite', (_name, run, field) => {
    expect(Number.isFinite(run({ [field]: 1e12 }))).toBe(true);
  });
});
