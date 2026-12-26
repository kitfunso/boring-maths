/** Business tools: the hints that stop a user from reading a total or a price wrongly. */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/preact';
import type { ComponentType } from 'preact';
import JobQuoteCalculator from '../../src/components/calculators/JobQuoteCalculator/JobQuoteCalculator';
import MaterialsMarkupCalculator from '../../src/components/calculators/MaterialsMarkupCalculator/MaterialsMarkupCalculator';
import StartupCost from '../../src/components/calculators/StartupCost/StartupCost';

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe('business tool hints', () => {
  it.each<[string, ComponentType, string]>([
    ['startup total', StartupCost, 'with no sales income counted'],
    ['job quote materials', JobQuoteCalculator, 'without the VAT you reclaim'],
    // Cost 100: a 50% margin sells at 200, a 50% markup at 150
    ['markup tip', MaterialsMarkupCalculator, '50% margin makes 100 of profit'],
  ])('%s', (_name, Tool, hint) => {
    const { container } = render(<Tool />);
    expect((container.textContent ?? '').replace(/\s+/g, ' ')).toContain(hint);
  });
});
