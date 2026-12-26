/** UK income tax tools: warnings on the screen, and saved inputs of an earlier visit. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from '@testing-library/preact';
import type { ComponentType } from 'preact';
import UK100kTaxTrapCalculator from '../../src/components/calculators/UK100kTaxTrapCalculator/UK100kTaxTrapCalculator';
import UKTaxCalculator from '../../src/components/calculators/UKTaxCalculator/UKTaxCalculator';

const screenWith = (key: string, inputs: object, Component: ComponentType) => {
  vi.mocked(localStorage.getItem).mockImplementation((k: string) =>
    k === key ? JSON.stringify(inputs) : null
  );
  const { container } = render(<Component />);
  return (container.textContent ?? '').replace(/\s+/g, ' ');
};

afterEach(() => {
  cleanup();
  vi.mocked(localStorage.getItem).mockReset().mockReturnValue(null);
});

describe('UK100kTaxTrapCalculator screen', () => {
  // GOV.UK Tax-Free Childcare: not if "expected adjusted net income ... is over £100,000"
  it.each([
    [100000, false],
    [100001, true],
    [140000, true],
  ])('pay after pension of %i warns parents: %s', (grossSalary, warns) => {
    const text = screenWith(
      'calc-uk100k-inputs',
      { grossSalary, currentPensionPercent: 0 },
      UK100kTaxTrapCalculator
    );
    expect(text.includes('Tax-Free Childcare')).toBe(warns);
  });
});

describe('UK100kTaxTrapCalculator pension', () => {
  // £60,000, less half of the pay above £260,000
  it.each([
    [200000, 30, false],
    [200000, 31, true],
    [300000, 14, true], // 42,000 against 40,000
  ])(
    'pay of %i with %i percent in a pension warns: %s',
    (grossSalary, currentPensionPercent, warns) => {
      const text = screenWith(
        'calc-uk100k-inputs',
        { grossSalary, currentPensionPercent },
        UK100kTaxTrapCalculator
      );
      expect(text.includes('Pension above the annual allowance')).toBe(warns);
    }
  );
});

describe('UKTaxCalculator screen', () => {
  // The shape that the page saved before the postgraduate loan switch existed
  const saved = {
    grossSalary: 50000,
    taxRegion: 'england',
    payFrequency: 'annual',
    studentLoanPlan: 'plan2',
    pensionRate: 0,
    pensionType: 'relief_at_source',
    blindPersonsAllowance: false,
    taxCodeOverride: '1257L',
  };
  const screen = (change: object) =>
    screenWith('calc-uk-tax-inputs', { ...saved, ...change }, UKTaxCalculator);

  it('loads inputs saved by an earlier version', () => {
    // 39,519.60 less a Plan 2 repayment of (50,000 - 29,385) x 9% = 1,855.35
    expect(screen({})).toContain('Your Take-Home Pay£37,664');
  });

  it('says so when the letter in the tax code sets the rates', () => {
    expect(screen({ taxCodeOverride: 'S1257L' })).toContain('has the Scottish rates');
    cleanup();
    expect(screen({})).not.toContain('has the Scottish rates');
  });

  it('warns only when the pension is above the annual allowance', () => {
    expect(screen({ grossSalary: 200000, pensionRate: 40 })).toContain(
      '£80,000 is above your £60,000 pension annual allowance'
    );
    cleanup();
    expect(screen({ grossSalary: 150000, pensionRate: 40 })).not.toContain('annual allowance');
  });
});
