/** Wrong or misleading results that readers met on the US tax, home, water, wedding and yeast pages. */

import { describe, expect, it } from 'vitest';
import { act, fireEvent, render } from '@testing-library/preact';
import type { ComponentType } from 'preact';
import {
  calculateSalesTax,
  type SalesTaxMode,
} from '../../src/components/calculators/USSalesTaxCalculator/calculations';
import USQuarterlyTaxCalculator from '../../src/components/calculators/USQuarterlyTaxCalculator/USQuarterlyTaxCalculator';
import USSelfEmploymentTaxCalculator from '../../src/components/calculators/USSelfEmploymentTaxCalculator/USSelfEmploymentTaxCalculator';
import calculateWallpaper from '../../src/components/calculators/WallpaperCalculator/calculations';
import { getDefaultInputs as wallpaperDefaults } from '../../src/components/calculators/WallpaperCalculator/types';
import W2To1099Calculator from '../../src/components/calculators/W2To1099Calculator/W2To1099Calculator';
import { WaterChangeCalculator } from '../../src/components/calculators/WaterChangeCalculator/WaterChangeCalculator';
import WallpaperCalculator from '../../src/components/calculators/WallpaperCalculator/WallpaperCalculator';
import { calculateWeddingBudget } from '../../src/components/calculators/WeddingBudget/calculations';
import { getDefaultInputs as weddingDefaults } from '../../src/components/calculators/WeddingBudget/types';
import WeddingBudget from '../../src/components/calculators/WeddingBudget/WeddingBudget';
import { YeastPitchRateCalculator } from '../../src/components/calculators/YeastPitchRateCalculator/YeastPitchRateCalculator';

const open = (Calculator: ComponentType) => {
  localStorage.clear();
  const page = render(<Calculator />);
  const box = (id: string) => page.container.querySelector<HTMLInputElement>(`[id="${id}"]`)!;
  return {
    ...page,
    box,
    type: (id: string, value: string) => fireEvent.input(box(id), { target: { value } }),
    // fireEvent.change is renamed to input once preact/compat is loaded, which a select ignores
    choose: (id: string, value: string) =>
      act(() => {
        box(id).value = value;
        fireEvent(box(id), new Event('change', { bubbles: true }));
      }),
    press: (name: string) => fireEvent.click(page.getByText(name)),
    text: () => page.container.textContent ?? '',
  };
};

it.each([
  ['add', 50, 50, 3.63, 53.63], // 50 x 7.25% = 3.625
  ['add', 0.5, 0.5, 0.04, 0.54],
  ['remove', 53.63, 50, 3.63, 53.63],
  ['remove', 10, 9.32, 0.68, 10],
] as [SalesTaxMode, number, number, number, number][])(
  'sales tax: %s 7.25%% on $%d gives parts that add up',
  (mode, amount, net, tax, total) => {
    expect(calculateSalesTax({ amount, salesTaxRate: 7.25, mode })).toMatchObject({
      netAmount: net,
      taxAmount: tax,
      totalAmount: total,
    });
  }
);

it.each([
  [
    { roomPerimeter: 8.4, rollWidth: 0.7 },
    { dropsNeeded: 12, rolls: 3 },
  ],
  [
    { roomPerimeter: 4.2, rollWidth: 0.7 },
    { dropsNeeded: 6, rolls: 2 },
  ],
  [{ wallHeight: 1.54, rollLength: 8.2 }, { dropsPerRoll: 5 }], // 5 x 1.64 m
])('wallpaper: strips that fit exactly do not need one more, %o', (sizes, expected) => {
  expect(calculateWallpaper({ ...wallpaperDefaults(), ...sizes })).toMatchObject(expected);
});

describe('a unit button keeps the size and changes the number', () => {
  it('wallpaper: a room of exactly 12 strips stays at 3 rolls in feet and back', () => {
    const page = open(WallpaperCalculator);
    page.type('rollWidth', '0.7');
    page.type('roomPerimeter', '8.4');
    for (const unit of ['Metres', 'Feet', 'Metres']) {
      page.press(unit);
      expect(page.text()).toContain('Based on 12 drops');
    }
    expect(page.box('roomPerimeter').value).toBe('8.4');
    expect(page.box('rollLength').value).toBe('10.05');
  });

  it('water change: 55 gallons is 208.2 liters, with a preset too', () => {
    const page = open(WaterChangeCalculator);
    page.press('Liters');
    expect(Number(page.box('tank-volume').value)).toBeCloseTo(208.2, 1);
    expect(page.text()).toContain('52.05L');
    page.press('20 gal');
    page.press('Gallons');
    expect(page.box('tank-volume').value).toBe('20');
  });

  it('yeast: a 5 gallon batch is 18.9 liters and needs the same cells', () => {
    const page = open(YeastPitchRateCalculator);
    page.press('Liters');
    expect(Number(page.box('batch-volume').value)).toBeCloseTo(18.93, 2);
    expect(page.text()).toContain('176 billion');
    page.press('5 gal');
    page.press('Gallons');
    expect(page.box('batch-volume').value).toBe('5');
  });

  it('wallpaper: the summary is in feet when the boxes are', () => {
    const page = open(WallpaperCalculator);
    page.press('Feet');
    expect(page.text()).toMatch(/perimeter52\.5 ft.*height7\.9 ft.*repeat\)8\.2 ft/);
  });
});

describe('a box that cannot be used gives a question, not a result', () => {
  it.each([
    [
      'tank volume',
      WaterChangeCalculator,
      'tank-volume',
      'Enter your tank volume',
      'Weekly Volume',
    ],
    ['W2 pay', W2To1099Calculator, 'w2HourlyRate', 'Enter your W2 pay', '0.00x'],
    ['wedding budget', WeddingBudget, 'totalBudget', 'Enter your total budget', 'tight'],
    [
      'room length',
      WallpaperCalculator,
      'roomLength',
      'Add your room measurements',
      'Rolls Needed',
    ],
  ] as [string, ComponentType, string, string, string][])(
    '%s',
    (_name, Calculator, id, question, nonsense) => {
      const page = open(Calculator);
      page.type(id, '');
      expect(page.text()).toContain(question);
      expect(page.text()).not.toContain(nonsense);
      expect(page.queryByRole('button', { name: /share/i })).toBeNull();
    }
  );
});

describe('water change: the current level', () => {
  it.each(['ammonia', 'tds', 'custom'])('a nitrate reading is not read as %s', (parameter) => {
    const page = open(WaterChangeCalculator);
    page.choose('parameter-type', parameter);
    expect(page.box('current-level').value).toBe('');
    expect(page.text()).toContain('Enter your current level');
    expect(page.text()).not.toMatch(/dangerously|After Change|Increase|To Reach Target/);
    expect(page.text()).toContain('13.75');

    page.type('current-level', '1');
    expect(page.text()).toContain('After Change');
  });

  it.each([
    ['15', false],
    ['30', true],
    ['50', true],
  ])('%s ppm nitrate gets the word of the legend', (level, isElevated) => {
    const page = open(WaterChangeCalculator);
    expect(page.text()).toContain('20-80Elevated');
    page.type('current-level', level);
    expect(page.text().includes('Current level is elevated')).toBe(isElevated);
  });
});

describe('yeast', () => {
  it('a slurry is never 120 days old, as its scale stops at 14', () => {
    const page = open(YeastPitchRateCalculator);
    fireEvent.input(page.getByRole('slider', { name: /Yeast Age/ }), { target: { value: '120' } });
    expect(page.text()).toContain('at 120 days');
    page.choose('yeast-format', 'slurry');
    expect(page.text()).toContain('at 14 days');
  });

  it('a cleared cells box counts the usual dry pack, and takes a new number', () => {
    const page = open(YeastPitchRateCalculator);
    page.choose('yeast-format', 'dry');
    page.type('cells-per-package', '');
    expect(page.box('cells-per-package').value).toBe('');
    expect(page.box('cells-per-package').placeholder).toBe('200');
    expect(page.text()).not.toContain('Underpitched');
    page.type('cells-per-package', '150');
    expect(page.text()).toContain('150 billion');
  });
});

it('wedding budget: a euro tip is written like the other euro amounts', () => {
  const { savingsTips } = calculateWeddingBudget({ ...weddingDefaults('EUR'), guestCount: 160 });
  expect(savingsTips[0]).toMatch(/saves ~\d\.\d{3}\s€ on/);
});

it('quarterly tax: no penalty with $0 withheld is because little is owed', () => {
  const page = open(USQuarterlyTaxCalculator);
  page.type('selfEmploymentIncome', '5000');
  page.type('withholdingsFromW2', '0');
  page.type('w2Wages', '0');
  expect(page.text()).toContain('You owe less than $1,000');
  expect(page.text()).not.toContain('Your withholding alone');
});

it('self-employment tax: says why the total goes up with too little to itemize', () => {
  const page = open(USSelfEmploymentTaxCalculator);
  page.press('Itemized');
  expect(page.text()).toContain('less than the standard deduction ($16,100)');
  page.type('itemizedDeductions', '20000');
  expect(page.text()).not.toContain('Standard Deduction May Be Better');
});
