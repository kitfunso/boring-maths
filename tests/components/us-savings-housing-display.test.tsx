import { beforeEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/preact';
import BusinessMileageCalculator from '../../src/components/calculators/BusinessMileageCalculator/BusinessMileageCalculator';
import DebtToIncomeCalculator from '../../src/components/calculators/DebtToIncomeCalculator/DebtToIncomeCalculator';
import HSACalculator from '../../src/components/calculators/HSACalculator/HSACalculator';
import RentAffordabilityCalculator from '../../src/components/calculators/RentAffordabilityCalculator/RentAffordabilityCalculator';
import USCapitalGainsTaxCalculator from '../../src/components/calculators/USCapitalGainsTaxCalculator/USCapitalGainsTaxCalculator';
import USMortgageCalculator from '../../src/components/calculators/USMortgageCalculator/USMortgageCalculator';

const pageText = () => document.body.textContent ?? '';

describe('US savings and housing calculators on the page', () => {
  beforeEach(() => {
    cleanup();
    localStorage.clear();
  });

  it('shows the IRS mileage deduction in dollars when the visitor picks euros', () => {
    render(<BusinessMileageCalculator />);
    const picker = screen.getByRole('combobox', { name: /currency/i }) as HTMLSelectElement;
    picker.value = 'EUR';
    act(() => {
      fireEvent(picker, new Event('change', { bubbles: true }));
    });
    expect(pageText()).toContain('$3,564');
    expect(pageText()).not.toMatch(/3[.,]564[.,]00\s*\u20ac|\u20ac3/);
  });

  it('shows a loan just over 80 percent LTV as over 80, next to its PMI', () => {
    render(<USMortgageCalculator />);
    fireEvent.input(screen.getByLabelText(/Down payment/i), { target: { value: '79000' } });
    expect(pageText()).toContain('80.25 percent LTV');
  });

  it('shows no debt-to-income ratio while the income is 0', () => {
    render(<DebtToIncomeCalculator />);
    fireEvent.input(screen.getByLabelText(/Gross monthly income/i), { target: { value: '0' } });
    expect(pageText()).toContain('n/aEnter your gross monthly income');
    expect(pageText()).not.toContain('0.0%');
  });

  it('says that the savings goal does not move the rent limit', () => {
    render(<RentAffordabilityCalculator />);
    expect(pageText()).toContain('Only changes the money left over, not the rent limit.');
  });

  it('names the 28 percent rate on collectibles under Other', () => {
    render(<USCapitalGainsTaxCalculator />);
    expect(pageText()).not.toContain('up to 28%');
    fireEvent.click(screen.getByRole('radio', { name: 'Other' }));
    expect(pageText()).toContain('up to 28%');
  });

  it('says that the HSA balance is in future dollars', () => {
    render(<HSACalculator />);
    expect(pageText()).toContain('In future dollars, before inflation');
  });
});
