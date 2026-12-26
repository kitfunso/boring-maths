/** What the loans and investing calculators show on screen after a user types. */

import { describe, it, expect } from 'vitest';
import { render, fireEvent, act } from '@testing-library/preact';
import BuyVsRent from '../../src/components/calculators/BuyVsRent/BuyVsRent';
import CompoundInterestCalculator from '../../src/components/calculators/CompoundInterest/CompoundInterestCalculator';
import DebtPayoffCalculator from '../../src/components/calculators/DebtPayoff/DebtPayoffCalculator';
import EmergencyFundCalculator from '../../src/components/calculators/EmergencyFund/EmergencyFundCalculator';
import FIRECalculator from '../../src/components/calculators/FIRECalculator/FIRECalculator';
import InflationCalculator from '../../src/components/calculators/InflationCalculator/InflationCalculator';
import HomeAffordabilityCalculator from '../../src/components/calculators/HomeAffordabilityCalculator/HomeAffordabilityCalculator';
import LoanCalculator from '../../src/components/calculators/LoanCalculator/LoanCalculator';
import MortgageCalculator from '../../src/components/calculators/MortgageCalculator/MortgageCalculator';
import MortgageOverpaymentCalculator from '../../src/components/calculators/MortgageOverpaymentCalculator/MortgageOverpaymentCalculator';
import NetWorthCalculator from '../../src/components/calculators/NetWorthCalculator/NetWorthCalculator';
import RentalPropertyROI from '../../src/components/calculators/RentalPropertyROI/RentalPropertyROI';
import SavingsGoalCalculator from '../../src/components/calculators/SavingsGoal/SavingsGoalCalculator';

const box = (root: ParentNode, id: string) => root.querySelector<HTMLInputElement>(`#${id}`)!;

function type(input: HTMLInputElement, value: string) {
  fireEvent.input(input, { target: { value } });
}

/** One input event for each key, the way a person types over a selected value. */
function typeKeys(input: HTMLInputElement, value: string) {
  for (let i = 1; i <= value.length; i++) type(input, value.slice(0, i));
}

// fireEvent.change is renamed to input once preact/compat is loaded, which a select ignores.
function setCurrency(root: ParentNode, currency: string) {
  const select = root.querySelector<HTMLSelectElement>('select[aria-label="Select currency"]')!;
  act(() => {
    select.value = currency;
    fireEvent(select, new Event('change', { bubbles: true }));
  });
}

describe('Mortgage calculator', () => {
  it.each([
    ['400000', '80000', '$2,023'],
    ['250000', '50000', '$1,264'],
    ['300000', '60000', '$1,517'],
  ])('keeps the 20% deposit while %s is typed', (price, deposit, payment) => {
    const { container } = render(<MortgageCalculator />);
    typeKeys(box(container, 'homePrice'), price);
    expect(box(container, 'downPayment').value).toBe(deposit);
    expect(container.textContent).toContain(payment);
  });

  it('gets the deposit back after the price box was cleared', () => {
    const { container } = render(<MortgageCalculator />);
    type(box(container, 'homePrice'), '');
    typeKeys(box(container, 'homePrice'), '400000');
    expect(box(container, 'downPayment').value).toBe('80000');
    expect(container.textContent).not.toContain('NaN');
  });

  it('uses a new share after the deposit is typed', () => {
    const { container } = render(<MortgageCalculator />);
    type(box(container, 'downPayment'), '35000');
    typeKeys(box(container, 'homePrice'), '400000');
    expect(box(container, 'downPayment').value).toBe('40000');
  });

  it('shows an eighth-point rate as it is used in the sum', () => {
    const { container } = render(<MortgageCalculator />);
    type(container.querySelector<HTMLInputElement>('input[type="range"]')!, '6.125');
    expect(container.textContent).toContain('30-year fixed at 6.125%');
    expect(container.textContent).not.toContain('6.100%');
  });

  it('warns about PMI for a US loan only', () => {
    const { container } = render(<MortgageCalculator />);
    typeKeys(box(container, 'homePrice'), '412337');
    expect(container.textContent).not.toContain('PMI Required');
    typeKeys(box(container, 'homePrice'), '350000');
    type(box(container, 'downPayment'), '35000');
    expect(container.textContent).toContain('PMI Required');
    setCurrency(container, 'GBP');
    type(box(container, 'downPayment'), '14000');
    expect(container.textContent).not.toContain('PMI Required');
  });
});

describe('Loan calculator', () => {
  it('asks for the APR in pounds and the interest rate in dollars', () => {
    const { container } = render(<LoanCalculator />);
    const label = () => container.querySelector('label[for="interestRate"]')!.textContent;
    expect(label()).toContain('Annual Interest Rate');
    setCurrency(container, 'GBP');
    expect(label()).toContain('APR');
    expect(container.textContent).toContain('£398.42');
  });
});

describe('Housing result lines', () => {
  it('does not show a negative down payment', () => {
    const { container } = render(<HomeAffordabilityCalculator />);
    fireEvent.input(box(container, 'downPayment'), { target: { value: '-5' } });
    // The box takes no minus sign, so "-5" reads as 5
    expect(container.textContent).toContain('With a $5 down payment');
  });

  it.each([
    ['1', 'This is too little to clear the mortgage a month early'],
    ['200', 'You clear the mortgage 6 years 2 months early'],
  ])('says what an overpayment of %s saves', (value, text) => {
    const { container } = render(<MortgageOverpaymentCalculator />);
    fireEvent.input(box(container, 'monthlyOverpayment'), { target: { value } });
    expect(container.textContent).toContain(text);
  });
});

describe('FIRE calculator', () => {
  it('says a target out of reach is not possible', () => {
    const { container } = render(<FIRECalculator />);
    type(box(container, 'currentAge'), '45');
    expect(container.textContent).toContain('$16,416/month');
    expect(container.textContent).toContain('Not possible on this income');
  });

  it('keeps a quarter-point withdrawal rate when the box loses focus', () => {
    const { container } = render(<FIRECalculator />);
    type(box(container, 'swr'), '3.25');
    fireEvent.blur(box(container, 'swr'));
    expect(box(container, 'swr').value).toBe('3.25');
    expect(container.textContent).toContain('with 3.25% withdrawal rate');
  });

  it('gives the same years in the headline and on the FIRE card', () => {
    const { container } = render(<FIRECalculator />);
    type(box(container, 'monthlySavings'), '0');
    // 50,000 grows alone: ln(1,125,000 / 50,000) / ln(1.07 / 1.03) = 81.7
    expect(container.textContent).toContain('Time to FIRE: 81.7 years');
    expect(container.textContent).toContain('FIRE$1.1M81.7 years (age 112)');
  });

  it('shows the monthly income at FIRE to the dollar', () => {
    const { container } = render(<FIRECalculator />);
    expect(container.textContent).toContain('$3,750');
  });
});

describe('Buy vs rent calculator', () => {
  it.each([
    ['maintenancePercent', '1.25'],
    ['mortgageRate', '6.625'],
    ['sellingCostsPercent', '6.25'],
  ])('shows %s as typed', (id, value) => {
    const { container } = render(<BuyVsRent />);
    type(box(container, id), value);
    expect(box(container, id).value).toBe(value);
  });

  it('says PMI is not counted under 20% down', () => {
    const { container } = render(<BuyVsRent />);
    expect(container.textContent).not.toContain('PMI');
    type(container.querySelector<HTMLInputElement>('input[type="range"]')!, '10');
    expect(container.textContent).toContain('PMI');
  });
});

describe('Rental property calculator', () => {
  it('says what the 5-year table and the closing costs assume', () => {
    const { container } = render(<RentalPropertyROI />);
    expect(container.textContent).toContain('the price and the rent rise 3% a year');
    setCurrency(container, 'GBP');
    expect(container.textContent).toContain('£13,250 stamp duty');
  });
});

describe('Compound interest calculator', () => {
  it('shows a quarter-point rate as typed and hides the Rule of 72 at 0%', () => {
    const { container } = render(<CompoundInterestCalculator />);
    type(box(container, 'interestRate'), '4.25');
    expect(box(container, 'interestRate').value).toBe('4.25');
    expect(container.textContent).toContain('After 10 years at 4.25% annual return');
    type(box(container, 'interestRate'), '0');
    expect(container.textContent).not.toContain('Rule of 72');
    expect(container.textContent).not.toContain('Infinity');
  });
});

describe('Inflation calculator', () => {
  it('names the years the right way round when going back in time', () => {
    const { container } = render(<InflationCalculator />);
    type(box(container, 'startYear'), '2025');
    type(box(container, 'endYear'), '2000');
    expect(container.textContent).toContain('$100.00 in 2025 was worth$53.6');
    expect(container.textContent).toContain('in 2000 dollars');
    // Prices rose over these years, so a minus is the change of the amount and not inflation
    expect(container.textContent).toContain('Total Change-46.37%');
    expect(container.textContent).not.toContain('Total Inflation');
  });

  it('does not call 2010 today, and flags a year without data', () => {
    const { container } = render(<InflationCalculator />);
    type(box(container, 'endYear'), '2010');
    expect(container.textContent).not.toContain('today');
    expect(container.textContent).not.toContain('No data for that year');
    type(box(container, 'endYear'), '2045');
    expect(container.textContent).toContain('No data for that year');
  });
});

describe('Debt payoff calculator', () => {
  it('asks for the APR in pounds and the interest rate in dollars', () => {
    const { container } = render(<DebtPayoffCalculator />);
    const label = () => container.querySelector('label[for^="rate-"]')!.textContent;
    expect(label()).toBe('Interest Rate');
    setCurrency(container, 'GBP');
    expect(label()).toBe('APR');
    expect(container.textContent).toContain('£1,959');
  });

  it('judges each method alone when only avalanche clears the debts', () => {
    const { container, getByText } = render(<DebtPayoffCalculator />);
    const fill = (prefix: string, values: string[]) =>
      container
        .querySelectorAll<HTMLInputElement>(`input[id^="${prefix}-"]`)
        .forEach((input, i) => type(input, values[i]));
    fill('balance', ['20000', '10000', '0']);
    fill('rate', ['30', '5', '0']);
    fill('min', ['300', '100', '0']);
    type(box(container, 'extraPayment'), '250');
    // 650 a month: the 30% card falls first and all is paid in month 102
    expect(container.textContent).toContain('Debt-Free In8 years 6 months');
    expect(container.textContent).toContain('SnowballNot in 30 years');
    expect(container.textContent).not.toContain('Avalanche saves');
    fireEvent.click(getByText('Snowball (Lowest Balance)'));
    expect(container.textContent).toContain('These payments do not clear the debt');
    expect(container.textContent).toContain('the avalanche method clears it in 8 years 6 months');
  });
});

describe('Emergency fund calculator', () => {
  it('says complete only when the fund is full', () => {
    const { container } = render(<EmergencyFundCalculator />);
    type(box(container, 'monthlySavingsCapacity'), '0');
    expect(container.textContent).not.toContain('Complete!');
    type(box(container, 'currentSavings'), '900000');
    expect(container.textContent).toContain('Complete!');
    type(box(container, 'monthlyExpenses'), '0');
    expect(container.textContent).not.toContain('Complete!');
  });
});

describe('Savings goal calculator', () => {
  it('does not name dollars when the user saves in pounds', () => {
    const { container } = render(<SavingsGoalCalculator />);
    setCurrency(container, 'GBP');
    expect(container.textContent).toContain("today's money");
    expect(container.textContent).not.toContain('dollars');
  });

  it.each(['annualReturn', 'inflationRate'])('shows %s as typed', (id) => {
    const { container } = render(<SavingsGoalCalculator />);
    type(box(container, id), '4.25');
    expect(box(container, id).value).toBe('4.25');
  });
});

describe('Net worth calculator', () => {
  it('does not call debts without assets healthy', () => {
    const { container } = render(<NetWorthCalculator />);
    const boxes = [...container.querySelectorAll<HTMLInputElement>('input[inputmode], input')];
    const assetsEnd = container.textContent!.indexOf('Liabilities');
    expect(assetsEnd).toBeGreaterThan(0);
    boxes.forEach((b) => b.value !== '' && Number(b.value) >= 0 && type(b, '0'));
    const last = [...container.querySelectorAll<HTMLInputElement>('input')].at(-1)!;
    type(last, '5000');
    expect(container.textContent).toContain('No assets');
    expect(container.textContent).not.toContain('healthy');
  });

  it('quotes the latest Federal Reserve survey', () => {
    // Survey of Consumer Finances 2025, table 2, published October 2026
    const text = render(<NetWorthCalculator />).container.textContent;
    expect(text).toContain('net worth of $215,900 in 2025');
    expect(text).toContain('average was $1,241,500');
  });
});

describe('A rate or year far too large', () => {
  it.each([
    ['compound interest', CompoundInterestCalculator, 'interestRate'],
    ['savings goal', SavingsGoalCalculator, 'annualReturn'],
    ['buy vs rent rate', BuyVsRent, 'mortgageRate'],
    ['buy vs rent term', BuyVsRent, 'mortgageTerm'],
    ['inflation', InflationCalculator, 'endYear'],
  ])('%s still shows numbers', (_name, Calculator, id) => {
    const { container } = render(<Calculator />);
    type(box(container, id), '999999999999');
    expect(container.textContent).not.toMatch(/NaN|Infinity|∞/);
  });
});

it('inflation asks for a year, and names the first it takes, when a year box is empty', () => {
  const { container } = render(<InflationCalculator />);
  type(box(container, 'endYear'), '');
  expect(container.textContent).toContain('Enter a year');
  expect(container.textContent).toContain('of 1500 or later');
  expect(container.textContent).not.toContain('in 0');
});
