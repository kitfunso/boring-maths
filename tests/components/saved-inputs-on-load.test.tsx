/**
 * The server page always holds the default inputs. When a visitor has saved others,
 * the boxes must show the numbers that the result is worked out from.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act } from 'preact/test-utils';
import { h, render, type ComponentType } from 'preact';
import renderToString from 'preact-render-to-string';
import mount from '../../src/lib/preactClient';
import AgeCalculator from '../../src/components/calculators/AgeCalculator/AgeCalculator';
import BMICalculator from '../../src/components/calculators/BMICalculator/BMICalculator';
import GravelCalculator from '../../src/components/calculators/GravelCalculator/GravelCalculator';
import NurseryCostCalculator from '../../src/components/calculators/NurseryCostCalculator/NurseryCostCalculator';
import MarginCalculator from '../../src/components/calculators/MarginCalculator/MarginCalculator';

async function loadPage(
  Component: ComponentType,
  storage: Record<string, unknown>,
  prebuilt = renderToString(h(Component, {}))
): Promise<HTMLElement> {
  const island = document.createElement('div');
  island.setAttribute('ssr', '');
  island.innerHTML = prebuilt;
  document.body.append(island);
  vi.mocked(localStorage.getItem).mockImplementation((key: string) => {
    const value = storage[key];
    return value === undefined ? null : typeof value === 'string' ? value : JSON.stringify(value);
  });
  await act(() => mount(island)(Component, {}));
  return island;
}

const boxValue = (page: HTMLElement, id: string): string =>
  page.querySelector<HTMLInputElement>(`#${id}`)?.value ?? 'no box';

describe('a page that loads with saved inputs', () => {
  afterEach(() => {
    vi.mocked(localStorage.getItem).mockReset().mockReturnValue(null);
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('shows the saved cost and revenue, not the default 60 and 100', async () => {
    const page = await loadPage(MarginCalculator, {
      'calc-margin-inputs': { cost: 250, revenue: 1000 },
    });
    expect(boxValue(page, 'cost')).toBe('250');
    expect(boxValue(page, 'revenue')).toBe('1000');
    expect(page.textContent).toContain('750.00');
  });

  it('shows the dollar price that the gravel cost uses', async () => {
    const page = await loadPage(GravelCalculator, { 'boring-math-currency': 'USD' });
    expect(boxValue(page, 'gravelPrice')).toBe('45');
    expect(page.textContent).toContain('$45.00 per tonne');
  });

  // The nursery tool saved one household income up to December 2026 and halved it for a couple
  it.each([
    { employmentStatus: 'both-working', parent: '75000', partner: '75000' },
    { employmentStatus: 'single-working', parent: '150000', partner: 'no box' },
  ])(
    'keeps an old household income of 150,000 for $employmentStatus',
    async ({ employmentStatus, parent, partner }) => {
      const page = await loadPage(NurseryCostCalculator, {
        'calc-nursery-cost-inputs': {
          region: 'rest-of-uk',
          children: [{ id: '1', age: '2-years', hoursPerWeek: 30, hasDisability: false }],
          employmentStatus,
          householdIncome: 150000,
          benefitStatus: 'tax-credits',
          useTaxFreeChildcare: true,
          weeksPerYear: 38,
        },
      });
      expect(boxValue(page, 'parentIncome')).toBe(parent);
      expect(boxValue(page, 'partnerIncome')).toBe(partner);
      expect(page.querySelector<HTMLSelectElement>('#benefitStatus')?.value).toBe('none');
    }
  );

  it('marks the saved unit button as the pressed one', async () => {
    const fresh = await loadPage(GravelCalculator, {});
    const saved = await loadPage(GravelCalculator, {
      'calc-gravel-calculator-inputs-v2': { unit: 'ft' },
    });
    const classOf = (page: HTMLElement, label: string): string | undefined =>
      [...page.querySelectorAll('button')].find((b) => b.textContent?.trim() === label)?.className;
    expect(classOf(saved, 'Feet')).toBe(classOf(fresh, 'Metres'));
    expect(classOf(saved, 'Metres')).toBe(classOf(fresh, 'Feet'));
  });

  it('shows the saved weight, height boxes and unit, not the defaults', async () => {
    const page = await loadPage(BMICalculator, {
      'calc-bmi-inputs': { unitSystem: 'imperial', heightFeet: 6, heightInches: 1, weightLbs: 240 },
    });
    expect(['heightFeet', 'heightInches', 'weight'].map((id) => boxValue(page, id))).toEqual([
      '6',
      '1',
      '240',
    ]);
    expect(page.textContent).toContain('31.7');
    const fresh = document.createElement('div');
    await act(() => render(h(BMICalculator, {}), fresh));
    const styles = (el: Element) => [...el.querySelectorAll('button')].map((b) => b.className);
    expect(styles(page)).toEqual(styles(fresh));
  });

  it("shows today in a date box, not the day of the site's last build", async () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 24, 12), toFake: ['Date'] });
    const prebuilt = renderToString(h(AgeCalculator, {}));
    vi.setSystemTime(new Date(2027, 6, 1, 12));
    const page = await loadPage(AgeCalculator, {}, prebuilt);
    expect(boxValue(page, 'targetDate')).toBe('2027-07-01');
  });
});
