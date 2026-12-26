import { beforeEach, describe, expect, it, beforeAll, afterAll, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/preact';
import OvertimeCalculator from '../../src/components/calculators/OvertimeCalculator/OvertimeCalculator';

// The figures below are the 2026 ones; rates-2027-*.test.ts covers the switch
beforeAll(() => {
  vi.setSystemTime(new Date('2026-12-24T12:00:00'));
});
afterAll(() => {
  vi.useRealTimers();
});

const type = (label: RegExp, value: string) =>
  fireEvent.input(screen.getByLabelText(label), { target: { value } });

describe('OvertimeCalculator', () => {
  beforeEach(() => {
    cleanup();
    localStorage.clear();
  });

  it('shows the state tax rate it uses, with its decimals', () => {
    render(<OvertimeCalculator />);
    type(/State Tax Rate/, '9.3');
    expect((screen.getByLabelText(/State Tax Rate/) as HTMLInputElement).value).toBe('9.3');
  });

  it('names the threshold of the bracket reached when overtime jumps two brackets', () => {
    render(<OvertimeCalculator />);
    type(/Regular Hourly Rate/, '100');
    type(/Current Annual Income/, '215000');
    // taxable 198,900 (24%) goes to about 277,000 (35%), and the 35% band starts at 256,225
    expect(document.body.textContent).toContain('$256,225');
    expect(document.body.textContent).not.toContain('$201,775');
  });
});
