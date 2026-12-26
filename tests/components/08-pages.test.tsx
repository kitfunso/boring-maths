/** Faults that a reader met on the pages from mulch to pressure drop. */
import { act, cleanup, fireEvent, render } from '@testing-library/preact';
import type { ComponentType } from 'preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import MulchCalculator from '../../src/components/calculators/MulchCalculator/MulchCalculator';
import { calculateMulch } from '../../src/components/calculators/MulchCalculator/calculations';
import { getDefaultInputs as getMulchDefaults } from '../../src/components/calculators/MulchCalculator/types';
import OneRepMaxCalculator from '../../src/components/calculators/OneRepMaxCalculator/OneRepMaxCalculator';
import OvertimeCalculator from '../../src/components/calculators/OvertimeCalculator/OvertimeCalculator';
import OvulationCalculator from '../../src/components/calculators/OvulationCalculator/OvulationCalculator';
import TDEECalculator from '../../src/components/calculators/TDEECalculator/TDEECalculator';
import PaceCalculator from '../../src/components/calculators/PaceCalculator/PaceCalculator';
import PaintCalculator from '../../src/components/calculators/PaintCalculator/PaintCalculator';
import PartyDrinkCalculator from '../../src/components/calculators/PartyDrinkCalculator/PartyDrinkCalculator';
import PetCost from '../../src/components/calculators/PetCost/PetCost';
import PipeFlowCalculator from '../../src/components/calculators/PipeFlowCalculator/PipeFlowCalculator';
import PressureDropCalculator from '../../src/components/calculators/PressureDropCalculator/PressureDropCalculator';
import { FLUID_PRESETS } from '../../src/components/calculators/PressureDropCalculator/types';

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.useRealTimers();
});

const box = (root: Element, selector: string) => root.querySelector<HTMLInputElement>(selector)!;

function type(root: Element, selector: string, value: string): void {
  act(() => {
    box(root, selector).value = value;
    fireEvent(box(root, selector), new Event('input', { bubbles: true }));
  });
}

function open(Calculator: ComponentType) {
  const { container, getByRole } = render(<Calculator />);
  return {
    page: container,
    text: () => container.textContent ?? '',
    press: (name: string | RegExp) => act(() => void fireEvent.click(getByRole('radio', { name }))),
  };
}

/** Results that an empty or zero box would turn into nonsense stay off the page, with Share. */
it.each([
  ['mulch without a length', MulchCalculator, '#length', 'Enter the size of the bed'],
  ['overtime without a rate', OvertimeCalculator, '#hourlyRate', 'Enter your hourly rate'],
  ['paint without a length', PaintCalculator, '#roomLength', 'Enter length, width and height'],
  ['paint without a height', PaintCalculator, '#ceilingHeight', 'Enter length, width and height'],
])('asks for the missing number: %s', (_name, Calculator, selector, title) => {
  const { page, text } = open(Calculator);
  expect(text()).toContain('Share');
  type(page, selector, '');

  expect(text()).toContain(title);
  expect(text()).not.toContain('Share');
});

describe('mulch', () => {
  it('shows 22.5 cu ft in the headline as in the card', () => {
    const { page, text } = open(MulchCalculator);
    type(page, '#length', '15');
    type(page, '#width', '6');
    expect(text().match(/22\.5 cu ft/g)).toHaveLength(2);
  });

  it('never calls an option without a price the best value', () => {
    const inputs = { ...getMulchDefaults(), length: 15, width: 6, pricePer2CuFtBag: 0 };
    // 22.5 cu ft is 0.83 cu yd, sold as 1 yard at $30; 8 bags of 3 cu ft cost $36
    expect(calculateMulch(inputs)).toMatchObject({ bestValue: 'bulk', bestCost: 30 });
    const noPrices = { ...inputs, pricePerCubicYard: 0, pricePer3CuFtBag: 0 };
    expect(calculateMulch(noPrices).bestValue).toBeUndefined();
  });

  it('keeps a typed price when the mulch type changes', () => {
    const { page, press } = open(MulchCalculator);
    type(page, '#pricePerCubicYard', '33');
    press('Bark');
    expect([box(page, '#pricePerCubicYard').value, box(page, '#pricePer2CuFtBag').value]).toEqual([
      '33',
      '4',
    ]);
  });
});

describe('unit changes keep the thing', () => {
  it.each([
    ['1RM weight', OneRepMaxCalculator, 'lbs', 'kg', '#weight', '62.5', '137.79'],
    ['run distance', PaceCalculator, 'Miles', 'Kilometres', '#distance', '10', '6.2137'],
    ['pipe', PipeFlowCalculator, 'Imperial', 'Metric (SI)', '#flowRate', '7.07', '31.129'],
    ['duct', PressureDropCalculator, 'Imperial', 'Metric (SI)', '#diameter', '50', '1.9685'],
    ['density', PressureDropCalculator, 'Imperial', 'Metric (SI)', '#density', '998', '62.303'],
  ])('%s', (_name, Calculator, there, back, selector, value, converted) => {
    const { page, press } = open(Calculator as ComponentType);
    type(page, selector, value);
    press(there);
    expect(box(page, selector).value).toBe(converted);
    press(back);
    expect(box(page, selector).value).toBe(value);
  });

  it('gives the same run time at the same pace in miles', () => {
    const { page, text, press } = open(PaceCalculator);
    press('Calculate Time');
    type(page, '#distance', '42.195');
    expect(text()).toContain('3:30:59');
    press('Miles');

    expect([box(page, '#paceMinutes').value, box(page, '#paceSeconds').value]).toEqual([
      '8',
      '2.8',
    ]);
    expect(text()).toContain('Total Time3:30:59');
    press('Kilometres');
    expect([box(page, '#paceMinutes').value, box(page, '#paceSeconds').value]).toEqual(['5', '0']);
  });
});

it('lets the weight arrows go to 660 in pounds, not to the 300 of kilograms', () => {
  const { page, press } = open(TDEECalculator);
  press('Imperial (lbs/ft)');
  expect(box(page, '#weight').getAttribute('aria-valuemax')).toBe('660');
});

it('takes a race time of 90 minutes', () => {
  const { page, text } = open(PaceCalculator);
  type(page, '#minutes', '90');
  expect(text()).toContain('9:00 /km');
});

it('warns about a period date that is in the future or more than one cycle ago', () => {
  vi.useFakeTimers({ now: new Date('2026-12-24T12:00:00'), toFake: ['Date'] });
  const { page, text } = open(OvulationCalculator);
  const notes = ['2026-12-10', '2027-01-19', '2025-11-01'].map((date) => {
    type(page, '#lastPeriodDate', date);
    return text().match(/in the future|more than one cycle ago/)?.[0];
  });
  expect(notes).toEqual([undefined, 'in the future', 'more than one cycle ago']);
  expect(text()).toContain('Do not use this as birth control: the dates are only an estimate.');
});

it('keeps the typed room size under Custom', () => {
  const { page, press } = open(PaintCalculator);
  press('Living Room');
  type(page, '#roomLength', '20');
  press('Custom');
  expect([box(page, '#roomLength').value, box(page, '#roomWidth').value]).toEqual(['20', '14']);
});

it('says so when there are more children than guests', () => {
  const { page, text } = open(PartyDrinkCalculator);
  type(page, '#childrenCount', '40');
  expect(text()).toContain('the list is only for 25 guests');
});

it('hides the pet costs that the chosen pet does not have', () => {
  const { text, press } = open(PetCost);
  const shown = ['Dog', 'Bird', 'Fish'].map((pet) => {
    press(new RegExp(pet));
    return ['Professional Grooming', 'Pet Insurance'].filter((label) => text().includes(label));
  });
  expect(shown).toEqual([['Professional Grooming', 'Pet Insurance'], ['Pet Insurance'], []]);
});

describe('pipe flow', () => {
  it('uses the calculated diameter when the question changes', () => {
    const { page, press } = open(PipeFlowCalculator);
    type(page, '#flowRate', '5000');
    expect(box(page, '#diameter').value).toBe('940.3');
    press('Flow Velocity');
    expect([box(page, '#diameter').value, box(page, '#velocity').value]).toEqual(['940.3', '2']);
  });

  it('gives 1 m/s the same verdict in feet, and shows a small flow', () => {
    const { page, text, press } = open(PipeFlowCalculator);
    press('Flow Velocity');
    type(page, '#flowRate', '7.07');
    expect(text()).toContain('Good design');
    press('Imperial');
    expect(text()).toContain('Good design');
    press('Metric (SI)');
    type(page, '#flowRate', '0.02');
    expect(text()).toContain('0.02m³/h');
  });
});

describe('pressure drop', () => {
  it('does not show 0 kPa for an air duct', () => {
    const { page, text } = open(PressureDropCalculator);
    act(() => {
      box(page, '#fluidPreset').value = 'air';
      fireEvent(box(page, '#fluidPreset'), new Event('change', { bubbles: true }));
    });
    type(page, '#diameter', '500');
    type(page, '#length', '10');
    type(page, '#velocity', '1');
    // 0.0232 x (10 / 0.5) x (1.2 x 1 / 2) = 0.28 Pa
    expect(text()).toMatch(/Pressure Drop2\.\d+e-4kPa/);
  });

  it.each(Object.keys(FLUID_PRESETS))(
    'names the fluid in use, also after a unit change: %s',
    (key) => {
      const { page, press } = open(PressureDropCalculator);
      const name = () => box(page, '#fluidPreset').value;
      act(() => {
        box(page, '#fluidPreset').value = key;
        fireEvent(box(page, '#fluidPreset'), new Event('change', { bubbles: true }));
      });
      expect(name()).toBe(key);
      press('Imperial');
      expect(name()).toBe(key);
      press('Metric (SI)');
      expect(name()).toBe(key);
      type(page, '#density', '700');
      expect(name()).toBe('');
    }
  );
});
