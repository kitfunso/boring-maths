/** A loss typed as a gain amount must stay a loss while the visitor types it. */
import { expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/preact';
import ROICalculator from '../../src/components/calculators/ROICalculator/ROICalculator';

it('keeps the minus sign of a typed loss', () => {
  const { container } = render(<ROICalculator />);
  fireEvent.click(screen.getByText('Gain Amount'));
  const box = container.querySelector('#gainAmount') as HTMLInputElement;

  const native = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!;
  box.focus();
  fireEvent.input(box, { target: { value: '-' } });
  expect(native.get!.call(box)).toBe('-');

  fireEvent.input(box, { target: { value: '-2000' } });
  // 2,000 lost on 10,000 = -20%
  expect(container.textContent).toContain('-20.00%');
  expect(container.textContent).toContain('You lost $2,000.00');
});
