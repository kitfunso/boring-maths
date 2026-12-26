/** Saves from before the Other Income box: one total, of which the other boxes were a part. */
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/preact';
import { rateYear } from '../../src/lib/rateYear';
import USQuarterlyTaxCalculator from '../../src/components/calculators/USQuarterlyTaxCalculator/USQuarterlyTaxCalculator';

const oldSave = {
  filingStatus: 'single',
  expectedAnnualIncome: 150000,
  selfEmploymentIncome: 60000,
  w2Wages: 40000,
  withholdingsFromW2: 5000,
  priorYearTax: 15000,
  priorYearAGI: 90000,
};

describe('quarterly tax with inputs saved by an older version', () => {
  it.each([
    ['moves the unnamed part of the old total', oldSave, 50000, '$150,000'],
    [
      'adds nothing when the old boxes were above the total',
      { ...oldSave, expectedAnnualIncome: 80000 },
      0,
      '$100,000',
    ],
    ['keeps a new save as it is', { ...oldSave, otherIncome: 1000 }, 1000, '$101,000'],
  ])('%s', (_name, saved, otherIncome, total) => {
    vi.mocked(globalThis.localStorage.getItem).mockReturnValue(JSON.stringify(saved));
    render(<USQuarterlyTaxCalculator />);
    expect(screen.getByLabelText('Other Income')).toHaveValue(String(otherIncome));
    expect(
      screen.getByText(`Expected income for ${rateYear()}: ${total}`, { exact: false })
    ).toBeVisible();
  });
});
