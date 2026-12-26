/** A unit change must keep the physical value: small numbers once lost figures, or became 0. */

import { describe, expect, it } from 'vitest';
import { act, fireEvent, render } from '@testing-library/preact';
import type { ComponentType } from 'preact';
import ConcreteCalculator from '../../src/components/calculators/ConcreteCalculator/ConcreteCalculator';
import CookingTimeCalculator from '../../src/components/calculators/CookingTimeCalculator/CookingTimeCalculator';
import { CuttingTimeCalculator } from '../../src/components/calculators/CuttingTimeCalculator/CuttingTimeCalculator';
import FishStockingCalculator from '../../src/components/calculators/FishStockingCalculator/FishStockingCalculator';
import GravelCalculator from '../../src/components/calculators/GravelCalculator/GravelCalculator';
import IdealGasLawCalculator from '../../src/components/calculators/IdealGasLawCalculator/IdealGasLawCalculator';
import { MashWaterCalculator } from '../../src/components/calculators/MashWaterCalculator/MashWaterCalculator';
import LMTDCalculator from '../../src/components/calculators/LMTDCalculator/LMTDCalculator';
import LyeCalculator from '../../src/components/calculators/LyeCalculator/LyeCalculator';
import OneRepMaxCalculator from '../../src/components/calculators/OneRepMaxCalculator/OneRepMaxCalculator';
import { PrimingSugarCalculator } from '../../src/components/calculators/PrimingSugarCalculator/PrimingSugarCalculator';
import PipeFlowCalculator from '../../src/components/calculators/PipeFlowCalculator/PipeFlowCalculator';
import PressureDropCalculator from '../../src/components/calculators/PressureDropCalculator/PressureDropCalculator';
import ReynoldsNumberCalculator from '../../src/components/calculators/ReynoldsNumberCalculator/ReynoldsNumberCalculator';
import SpeedsFeedsCalculator from '../../src/components/calculators/SpeedsFeedsCalculator/SpeedsFeedsCalculator';
import SquareFootageCalculator from '../../src/components/calculators/SquareFootageCalculator/SquareFootageCalculator';
import { ToolDeflectionCalculator } from '../../src/components/calculators/ToolDeflectionCalculator/ToolDeflectionCalculator';

// [name, calculator, button there, button back, field, small value]
const TOGGLES: [string, ComponentType, string, string, string, string][] = [
  ['Ideal gas volume', IdealGasLawCalculator, 'Imperial', 'Metric (SI)', '#volume', '0.01'],
  ['Ideal gas pressure', IdealGasLawCalculator, 'Imperial', 'Metric (SI)', '#pressure', '0.02'],
  ['LMTD hot inlet', LMTDCalculator, '°F', '°C', '#hotInlet', '80.5'],
  ['One rep max weight', OneRepMaxCalculator, 'lbs', 'kg', '#weight', '62.5'],
  ['Pipe flow velocity', PipeFlowCalculator, 'Imperial', 'Metric (SI)', '#velocity', '0.02'],
  [
    'Pressure drop viscosity',
    PressureDropCalculator,
    'Imperial',
    'Metric (SI)',
    '#viscosity',
    '0.0000181',
  ],
  ['Pressure drop density', PressureDropCalculator, 'Imperial', 'Metric (SI)', '#density', '0.6'],
  [
    'Pressure drop roughness',
    PressureDropCalculator,
    'Imperial',
    'Metric (SI)',
    '#roughness',
    '0.0015',
  ],
  ['Reynolds diameter', ReynoldsNumberCalculator, 'Imperial', 'Metric (SI)', '#diameter', '6'],
  ['Mash grain weight', MashWaterCalculator, 'kg', 'Pounds', '#total-grain-weight', '10'],
  ['Mash temperature', MashWaterCalculator, '°C', '°F', '#target-mash-temperature', '152'],
  ['Mash pre-boil volume', MashWaterCalculator, 'Liters', 'Gallons', '#pre-boil-volume', '6.5'],
];

describe.each(TOGGLES)('%s', (_name, Calculator, there, back, field, value) => {
  it('survives a change of units and back', () => {
    const { container, getByText, queryByText } = render(<Calculator />);
    // A field that the tool solves for is disabled, so solve for the moles.
    const solveForMoles = queryByText('Moles (n)');
    if (solveForMoles) act(() => void fireEvent.click(solveForMoles));
    const input = (): HTMLInputElement => container.querySelector<HTMLInputElement>(field)!;
    act(() => {
      input().value = value;
      fireEvent(input(), new Event('input', { bubbles: true }));
    });

    act(() => void fireEvent.click(getByText(there)));
    act(() => void fireEvent.click(getByText(back)));

    expect(Number(input().value) / Number(value)).toBeCloseTo(1, 3);
  });
});

it('keeps the same mash when the units change', () => {
  const { container, getByText } = render(<MashWaterCalculator />);
  expect(container.textContent).toContain('Heat 3.13 gal to 165.4°F');

  for (const unit of ['°C', 'kg', 'Liters']) act(() => void fireEvent.click(getByText(unit)));

  expect(container.textContent).toContain('Heat 11.83 L to 74.1°C'); // 165.4°F and 3.125 gal
});

it('asks for the same priming sugar when 65°F becomes 18.333°C', () => {
  const { container, getByText } = render(<PrimingSugarCalculator />);
  const sugar = () => container.textContent?.match(/([\d.]+) oz of/)?.[1];
  const before = sugar();
  expect(before).toBeDefined();

  act(() => void fireEvent.click(getByText('°C')));

  expect(container.querySelector<HTMLInputElement>('#beer-temperature')!.value).toBe('18.333');
  expect(sugar()).toBe(before);
});

it('changes a 1/4 in end mill to 6.35 mm and keeps the deflection ratio', () => {
  const { container, getByText } = render(<ToolDeflectionCalculator />);
  const ratio = (): string | undefined => container.textContent?.match(/[\d.]+x recommended/)?.[0];
  const before = ratio();

  act(() => void fireEvent.click(getByText('mm')));

  expect(container.querySelector<HTMLInputElement>('#tool-diameter')!.value).toBe('6.35');
  expect(before).toBeDefined();
  expect(ratio()).toBe(before);
});

it.each([
  ['#toolDiameter', 0, '0.5', '12.7'],
  ['#depthOfCut', 1, '0.1', '2.54'],
])('changes %s to mm and keeps the speed and the feed', (field, button, inches, mm) => {
  const { container, getAllByText } = render(<SpeedsFeedsCalculator />);
  const input = container.querySelector<HTMLInputElement>(field)!;
  const speed = (): string | undefined => container.textContent?.match(/[\d,]+ RPM/)?.[0];
  const before = speed();
  expect(input.value).toBe(inches);

  act(() => void fireEvent.click(getAllByText('mm')[button]));
  expect(input.value).toBe(mm);
  expect(before).toBeDefined();
  expect(speed()).toBe(before);

  act(() => void fireEvent.click(getAllByText('mm')[button]));
  expect(input.value).toBe(mm);

  act(() => void fireEvent.click(getAllByText('in')[button]));
  expect(input.value).toBe(inches);
});

it('changes a force of 10 lbs to 44.482 N and keeps the deflection ratio', () => {
  const { container, getByText } = render(<ToolDeflectionCalculator />);
  const ratio = (): string | undefined => container.textContent?.match(/[\d.]+x recommended/)?.[0];
  act(() => void fireEvent.click(getByText('Direct Force')));
  const before = ratio();

  act(() => void fireEvent.click(getByText('N')));

  expect(container.querySelector<HTMLInputElement>('#cutting-force')!.value).toBe('44.482');
  expect(before).toBeDefined();
  expect(ratio()).toBe(before);
});

it.each([
  ['Square footage', SquareFootageCalculator, 'Metres', '#rectLength', '3.658'],
  ['Concrete', ConcreteCalculator, 'Feet', '#depth', '0.328084'],
  ['Gravel', GravelCalculator, 'Feet', '#gravelDepth', '0.164042'],
  ['Cutting time length', CuttingTimeCalculator, 'mm', '#tool-path-length', '609.6'],
  ['Cutting time feed', CuttingTimeCalculator, 'mm/min', '#feed-rate', '508'],
  ['Lye', LyeCalculator, 'Grams', '[aria-label^="Weight of"]', '453.59'],
  ['Cooking', CookingTimeCalculator, 'kg', '#weight', '2.268'],
] as [string, ComponentType, string, string, string][])(
  '%s: a new unit keeps the size',
  (_name, Calculator, unit, field, value) => {
    const { container, getAllByText } = render(<Calculator />);

    act(() => void fireEvent.click(getAllByText(unit)[0]));

    expect(container.querySelector<HTMLInputElement>(field)!.value).toBe(value);
  }
);

it.each([
  ['fish tank', FishStockingCalculator, 'cm', 'Inches', 2.54],
  ['soap oils', LyeCalculator, 'Grams', 'Ounces', 28.3495],
] as [string, ComponentType, string, string, number][])(
  'the unit button converts the numbers: %s',
  (_name, Calculator, there, back, factor) => {
    const { container, getByText } = render(<Calculator />);
    const numbers = (): number[] =>
      Array.from(container.querySelectorAll<HTMLInputElement>('[role="spinbutton"]'))
        .slice(0, 3)
        .map((input) => Number(input.value));
    const before = numbers();
    expect(before).toHaveLength(3);

    act(() => void fireEvent.click(getByText(there)));
    numbers().forEach((n, i) => expect(n / before[i]).toBeCloseTo(factor, 3));

    act(() => void fireEvent.click(getByText(back)));
    numbers().forEach((n, i) => expect(n / before[i]).toBeCloseTo(1, 4));
  }
);
