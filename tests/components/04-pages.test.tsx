/** Faults that a reader met on the pages from dog age to fence. */
import { act, cleanup, fireEvent, render } from '@testing-library/preact';
import type { ComponentType } from 'preact';
import { afterEach, describe, expect, it } from 'vitest';
import DogAgeCalculator from '../../src/components/calculators/DogAgeCalculator/DogAgeCalculator';
import { EIDosingCalculator } from '../../src/components/calculators/EIDosingCalculator/EIDosingCalculator';
import ElectricityCostCalculator from '../../src/components/calculators/ElectricityCost/ElectricityCostCalculator';
import EmergencyFundCalculator from '../../src/components/calculators/EmergencyFund/EmergencyFundCalculator';
import EmployeeCost from '../../src/components/calculators/EmployeeCost/EmployeeCost';
import { calculateEmployeeCost } from '../../src/components/calculators/EmployeeCost/calculations';
import { getDefaultInputs as getEmployeeDefaults } from '../../src/components/calculators/EmployeeCost/types';
import { calculateMarketplaceFees } from '../../src/components/calculators/EtsyFeeCalculator/calculations';
import { getDefaultInputs as getEtsyDefaults } from '../../src/components/calculators/EtsyFeeCalculator/types';
import EUSalaryCalculator from '../../src/components/calculators/EUSalaryCalculator/EUSalaryCalculator';
import EVChargingCostCalculator from '../../src/components/calculators/EVChargingCostCalculator/EVChargingCostCalculator';
import { calculateEVvsGas } from '../../src/components/calculators/EVvsGasCalculator/calculations';
import {
  convertUnits,
  getDefaultInputs as getEvDefaults,
} from '../../src/components/calculators/EVvsGasCalculator/types';
import FenceCalculator from '../../src/components/calculators/FenceCalculator/FenceCalculator';
import { calculateFence } from '../../src/components/calculators/FenceCalculator/calculations';
import { getDefaultInputs as getFenceDefaults } from '../../src/components/calculators/FenceCalculator/types';

afterEach(() => {
  cleanup();
  localStorage.clear();
});

const box = (root: Element, selector: string) => root.querySelector<HTMLInputElement>(selector)!;

function type(root: Element, selector: string, value: string): void {
  act(() => {
    box(root, selector).value = value;
    fireEvent(box(root, selector), new Event('input', { bubbles: true }));
  });
}

function choose(root: Element, selector: string, value: string): void {
  act(() => {
    const select = root.querySelector<HTMLSelectElement>(selector)!;
    select.value = value;
    fireEvent(select, new Event('change', { bubbles: true }));
  });
}

describe('dog age', () => {
  it('keeps the age inside the limits of the boxes', () => {
    const { container } = render(<DogAgeCalculator />);
    type(container, '#dogYears', '30');
    type(container, '#dogMonths', '15');

    expect([box(container, '#dogYears').value, box(container, '#dogMonths').value]).toEqual([
      '25',
      '11',
    ]);
    expect(container.textContent).toContain('Your dog is 25 years, 11 months old');
  });
});

describe('EI dosing', () => {
  it('keeps the dose when the tank volume changes to liters and back', () => {
    const { container, getByText } = render(<EIDosingCalculator />);
    const dose = () => container.textContent?.match(/KNO₃ \(Potassium Nitrate\)([\d.]+)g/)?.[1];
    act(() => void fireEvent.click(getByText('75 gallon')));
    expect(dose()).toBe('4.63');

    act(() => void fireEvent.click(getByText('Liters')));
    expect(box(container, '#tank-volume').value).toBe('283.906');
    expect(dose()).toBe('4.63');

    act(() => void fireEvent.click(getByText('Gallons')));
    expect(box(container, '#tank-volume').value).toBe('75');
  });
});

describe('electricity cost', () => {
  it('takes 24 hours a day at most and counts CO2 over the same year as the cost', () => {
    const { container, getByText } = render(<ElectricityCostCalculator />);
    act(() => void fireEvent.click(getByText(/Space Heater/)));
    const hours = '[aria-label="Hours per day, Space Heater"]';
    type(container, hours, '30');

    expect(box(container, hours).value).toBe('24');
    // 1.5 kW x 24 h x 365 days x 0.36 kg
    expect(container.textContent).toContain('Annual CO2 emissions~4730 kg');
  });
});

/** Results that an empty box would turn into nonsense stay off the page, with Share and Print. */
const shown = (root: Element, text: string): boolean =>
  Array.from(root.querySelectorAll('*')).some(
    (el) => el.childElementCount === 0 && el.textContent === text && !el.closest('[hidden]')
  );

const EMPTY_BOXES: [string, ComponentType, string, string, string][] = [
  [
    'emergency fund',
    EmergencyFundCalculator,
    '#monthlyExpenses',
    'Your Emergency Fund Target',
    'Enter your monthly expenses',
  ],
  ['EU salary', EUSalaryCalculator, '#grossSalary', 'Annual Net Salary', 'Enter a salary'],
  [
    'EV charging',
    EVChargingCostCalculator,
    '#batterySize',
    'Full Charge Cost',
    'Enter your battery size',
  ],
  ['employee cost', EmployeeCost, '#annualSalary', 'True Hourly Cost', 'Enter a salary'],
];

describe.each(EMPTY_BOXES)('%s with an empty %s', (_page, Calculator, selector, result, ask) => {
  it('asks for the number and shows no result', () => {
    const { container } = render(<Calculator />);
    expect(shown(container, result)).toBe(true);
    expect(container.textContent).not.toContain(ask);
    type(container, selector, '');
    expect(shown(container, result)).toBe(false);
    expect(container.textContent).toContain(ask);
  });
});

it('employee cost states the hourly cost as one amount', () => {
  const inputs = { ...getEmployeeDefaults('USD'), ptoDays: 0 };
  // 84,990 / 2,000 hours = 42.495
  expect(calculateEmployeeCost(inputs).trueHourlyCost).toBe(42.5);
  expect(calculateEmployeeCost(inputs).insights.join()).toContain('true cost ($42.50/hr)');
  const euro = calculateEmployeeCost(getEmployeeDefaults('EUR'));
  expect(euro.insights.join()).not.toContain('€4');
});

it('Etsy and eBay: the saving in fees is the extra profit', () => {
  const r = calculateMarketplaceFees(getEtsyDefaults('EUR'));
  // Etsy takes 4.375, which is 4.38 in cents
  expect([r.etsy.totalFees, r.ebay.totalFees]).toEqual([4.38, 4.42]);
  expect([r.feeSavings, r.profitDifference]).toEqual([0.04, 0.04]);
});

it('EU salary does not read 50,000 euro as 50,000 kronor', () => {
  const { container } = render(<EUSalaryCalculator />);
  type(container, '#grossSalary', '45000');
  choose(container, '#country', 'FR');
  expect(box(container, '#grossSalary').value).toBe('45000');
  choose(container, '#country', 'SE');
  expect(box(container, '#grossSalary').value).toBe('500000');
  expect(container.textContent).toContain('79.5% take-home');
  choose(container, '#country', 'DE');
  expect(box(container, '#grossSalary').value).toBe('50000');
});

it('EV charging: a target of 120% is a target of 100%', () => {
  const { container } = render(<EVChargingCostCalculator />);
  type(container, '#targetCharge', '120');
  expect(box(container, '#targetCharge').value).toBe('100');
  expect(container.textContent).toContain('from 20% to 100% adds 48 kWh');
});

describe('EV vs gas', () => {
  const usd = getEvDefaults('USD');

  it('keeps the money the same when the units change there and back', () => {
    const metric = convertUnits(usd, true);
    const back = convertUnits(metric, false);
    expect(calculateEVvsGas(usd).totalSavings).toBe(-4669);
    expect(calculateEVvsGas(metric).totalSavings).toBe(-4669);
    expect(calculateEVvsGas(back).totalSavings).toBe(-4669);
  });

  it('says when a cheaper EV falls behind, not that it breaks even at once', () => {
    const r = calculateEVvsGas({ ...usd, evPrice: 34000, evInsuranceYearly: 3700 });
    // 1,000 less to buy, 834 a year more to run
    expect(r.gasAheadAfterYears).toBe(1.2);
    expect(calculateEVvsGas({ ...usd, evPrice: 34000 }).gasAheadAfterYears).toBe(-1);
  });
});

describe('fence', () => {
  it('says when the gates are wider than the fence', () => {
    const short = { ...getFenceDefaults('USD'), totalLength: 20, walkGates: 1 };
    expect(calculateFence({ ...short, driveGates: 2 }).gateWidthTooWide).toBe(28);
    expect(calculateFence({ ...short, driveGates: 1 }).gateWidthTooWide).toBeNull();
  });

  it.each([
    ['USD', /Call 811 before digging/],
    ['GBP', /Ask your local utility companies/],
  ] as const)('keeps the safety tip on the page for a tall fence in %s', (currency, tip) => {
    const { container, getByText } = render(<FenceCalculator />);
    choose(container, 'select', currency);
    act(() => void fireEvent.click(getByText('8 ft', { selector: 'button *, button' })));
    type(container, 'input[type="range"]', '10');
    expect(container.textContent).toMatch(tip);
  });
});
