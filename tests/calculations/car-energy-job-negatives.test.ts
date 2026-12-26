import { describe, expect, it } from 'vitest';
import { calculateCarBuyLease } from '../../src/components/calculators/CarBuyLease/calculations';
import { getDefaultInputs as carInputs } from '../../src/components/calculators/CarBuyLease/types';
import { calculateCollegeROI } from '../../src/components/calculators/CollegeROI/calculations';
import { getDefaultInputs as collegeInputs } from '../../src/components/calculators/CollegeROI/types';
import { calculateComparison_main } from '../../src/components/calculators/ContractorVsEmployeeCalculator/calculations';
import { getDefaultInputs as contractorInputs } from '../../src/components/calculators/ContractorVsEmployeeCalculator/types';
import { calculateEmployeeCost } from '../../src/components/calculators/EmployeeCost/calculations';
import { getDefaultInputs as employeeInputs } from '../../src/components/calculators/EmployeeCost/types';
import { calculateEVvsGas } from '../../src/components/calculators/EVvsGasCalculator/calculations';
import { getDefaultInputs as evInputs } from '../../src/components/calculators/EVvsGasCalculator/types';
import { calculateHouseFlip } from '../../src/components/calculators/HouseFlipCalculator/calculations';
import { getDefaultInputs as flipInputs } from '../../src/components/calculators/HouseFlipCalculator/types';
import { calculateComparison } from '../../src/components/calculators/JobOfferComparison/calculations';
import { getDefaultInputs as offerInputs } from '../../src/components/calculators/JobOfferComparison/types';
import { calculateRaise } from '../../src/components/calculators/RaiseCalculator/calculations';
import { getDefaultInputs as raiseInputs } from '../../src/components/calculators/RaiseCalculator/types';
import { calculateSolar } from '../../src/components/calculators/SolarCalculator/calculations';
import { getDefaultInputs as solarInputs } from '../../src/components/calculators/SolarCalculator/types';

/** A pasted "-5" gets past the min of the box, so the sums must read it as 0. */
const CASES = [
  ['car lease payment', calculateCarBuyLease, carInputs, 'leaseMonthlyPayment'],
  ['EV incentive', calculateEVvsGas, evInputs, 'evTaxCredit'],
  ['solar credit', calculateSolar, solarInputs, 'federalTaxCredit'],
  ['college scholarship', calculateCollegeROI, collegeInputs, 'scholarshipAmount'],
  ['employee salary', calculateEmployeeCost, employeeInputs, 'annualSalary'],
  ['employee insurance', calculateEmployeeCost, employeeInputs, 'healthInsurance'],
  ['raise salary', calculateRaise, raiseInputs, 'currentSalary'],
] as unknown as [string, (i: object) => object, (c: string) => object, string][];

describe('a negative or empty figure counts as zero', () => {
  it.each(CASES)('%s', (_, calculate, defaults, field) => {
    const zero = calculate({ ...defaults('USD'), [field]: 0 });
    expect(calculate({ ...defaults('USD'), [field]: -5 })).toEqual(zero);
    expect(calculate({ ...defaults('USD'), [field]: NaN })).toEqual(zero);
  });
});

/** [name, sum, defaults, field, most it can be, a typed figure above that] */
const LIMITS = [
  ['house flip down payment', calculateHouseFlip, flipInputs, 'downPaymentPercent', 100, 1e9],
  ['EV incentive', calculateEVvsGas, evInputs, 'evTaxCredit', evInputs('USD').evPrice, 1e9],
  ['solar federal credit', calculateSolar, solarInputs, 'federalTaxCredit', 100, 1e9],
  ['solar state credit', calculateSolar, solarInputs, 'stateTaxCredit', 100, 1e9],
  // $25,000 tuition and $15,000 living costs a year
  ['college scholarship', calculateCollegeROI, collegeInputs, 'scholarshipAmount', 40000, 1e9],
] as unknown as [string, (i: object) => object, (c: string) => object, string, number, number][];

describe('a share or a grant never goes above the price', () => {
  it.each(LIMITS)('%s', (_, calculate, defaults, field, most, typed) => {
    const atMost = calculate({ ...defaults('USD'), [field]: most });
    expect(calculate({ ...defaults('USD'), [field]: typed })).toEqual(atMost);
  });
});

it('a week has no more than 7 office days', () => {
  const inputs = offerInputs('USD');
  const withDays = (officeDaysPerWeek: number) =>
    calculateComparison({ ...inputs, offer1: { ...inputs.offer1, officeDaysPerWeek } });
  expect(withDays(120)).toEqual(expect.objectContaining({ offer1: withDays(7).offer1 }));
});

it('more days off than the year has leaves 0 hours of work, not minus hours', () => {
  const result = calculateComparison_main({
    ...contractorInputs('USD'),
    paidTimeOffDays: 999,
  });
  expect(result.hoursWorkedEmployee).toBe(0);
});

it('gives a solar loan payment for any term', () => {
  const loan = { ...solarInputs('USD'), financed: true, loanInterestRate: 7, loanTermYears: 1e9 };
  // With no end date the payment is the interest alone: 7% of the net cost over 12 months
  const { monthlyPayment, netCost } = calculateSolar(loan);
  expect(monthlyPayment).toBe(Math.round((netCost * 0.07) / 12));
});
