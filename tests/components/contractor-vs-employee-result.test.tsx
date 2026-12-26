/** The words around the contractor result must fit the numbers and the country. */
import { expect, it } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/preact';
import ContractorVsEmployeeCalculator from '../../src/components/calculators/ContractorVsEmployeeCalculator/ContractorVsEmployeeCalculator';

it('names no winner when both sides are worth the same', () => {
  render(<ContractorVsEmployeeCalculator />);
  expect(screen.getByText('Contractor Wins!')).toBeVisible();
  for (const box of screen.getAllByRole('spinbutton')) {
    fireEvent.input(box, { target: { value: '0' } });
    fireEvent.change(box, { target: { value: '0' } });
  }
  expect(screen.getByText('No Difference')).toBeVisible();
  expect(screen.queryByText('Employee Wins!')).toBeNull();
});

it.each(['GBP', 'EUR'])('gives no S-Corp tip in %s, which has no such tax status', (currency) => {
  render(<ContractorVsEmployeeCalculator />);
  expect(screen.getByText(/S-Corp/)).toBeVisible();
  const [picker] = screen.getAllByRole('combobox'); // the currency list in the header
  Object.assign(picker, { value: currency });
  act(() => {
    fireEvent(picker, new globalThis.Event('change', { bubbles: true }));
  });
  expect(screen.queryByText(/S-Corp/)).toBeNull();
});
