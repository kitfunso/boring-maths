/** Number inputs must keep what the user types. These handlers once parsed the event object, so every keystroke reset the field to 0. */

import { describe, it, expect } from 'vitest';
import { useState } from 'preact/hooks';
import { render, fireEvent } from '@testing-library/preact';
import type { ComponentType } from 'preact';
import { BatchCostCalculator } from '../../src/components/calculators/BatchCostCalculator/BatchCostCalculator';
import { CandleWaxCalculator } from '../../src/components/calculators/CandleWaxCalculator/CandleWaxCalculator';
import { CO2Calculator } from '../../src/components/calculators/CO2Calculator/CO2Calculator';
import { CuttingTimeCalculator } from '../../src/components/calculators/CuttingTimeCalculator/CuttingTimeCalculator';
import { EIDosingCalculator } from '../../src/components/calculators/EIDosingCalculator/EIDosingCalculator';
import { FragranceCalculator } from '../../src/components/calculators/FragranceCalculator/FragranceCalculator';
import { GlazeCalculator } from '../../src/components/calculators/GlazeCalculator/GlazeCalculator';
import { IBUCalculator } from '../../src/components/calculators/IBUCalculator/IBUCalculator';
import { KilnCostCalculator } from '../../src/components/calculators/KilnCostCalculator/KilnCostCalculator';
import OneRepMaxCalculator from '../../src/components/calculators/OneRepMaxCalculator/OneRepMaxCalculator';
import { MashWaterCalculator } from '../../src/components/calculators/MashWaterCalculator/MashWaterCalculator';
import { PrimingSugarCalculator } from '../../src/components/calculators/PrimingSugarCalculator/PrimingSugarCalculator';
import { ToolDeflectionCalculator } from '../../src/components/calculators/ToolDeflectionCalculator/ToolDeflectionCalculator';
import { WaterChangeCalculator } from '../../src/components/calculators/WaterChangeCalculator/WaterChangeCalculator';
import { YeastPitchRateCalculator } from '../../src/components/calculators/YeastPitchRateCalculator/YeastPitchRateCalculator';
import { Input } from '../../src/components/ui';

const CALCULATORS: [string, ComponentType][] = [
  ['BatchCost', BatchCostCalculator],
  ['CandleWax', CandleWaxCalculator],
  ['CO2', CO2Calculator],
  ['CuttingTime', CuttingTimeCalculator],
  ['EIDosing', EIDosingCalculator],
  ['Fragrance', FragranceCalculator],
  ['Glaze', GlazeCalculator],
  ['IBU', IBUCalculator],
  ['KilnCost', KilnCostCalculator],
  ['MashWater', MashWaterCalculator],
  ['PrimingSugar', PrimingSugarCalculator],
  ['ToolDeflection', ToolDeflectionCalculator],
  ['WaterChange', WaterChangeCalculator],
  ['YeastPitchRate', YeastPitchRateCalculator],
];

describe.each(CALCULATORS)('%s number inputs', (_name, Calculator) => {
  it('keep a typed value and have a visible label', () => {
    const { container } = render(<Calculator />);
    const inputs = Array.from(
      container.querySelectorAll<HTMLInputElement>('input[inputmode="decimal"]')
    );
    expect(inputs.length).toBeGreaterThan(0);

    for (const input of inputs) {
      fireEvent.input(input, { target: { value: '7' } });
      expect(input.value, input.id).toBe('7');
      const label = input.id && container.querySelector(`label[for="${input.id}"]`);
      expect(label || input.getAttribute('aria-label'), input.id).toBeTruthy();
    }
  });
});

it('lets the user clear the reps box: a forced 1 turned a typed 5 into 15', () => {
  const { container } = render(<OneRepMaxCalculator />);
  const reps = container.querySelector<HTMLInputElement>('#reps')!;
  fireEvent.input(reps, { target: { value: '' } });
  expect(reps.value).not.toBe('1');
  fireEvent.input(reps, { target: { value: '5' } });
  expect(container.textContent).toContain('x 5 reps');
});

describe('shared Input while the user types', () => {
  function Price({ min }: { min?: number }) {
    const [value, setValue] = useState(3);
    return (
      <Input
        aria-label="price"
        min={min}
        value={value}
        onChange={(e) => setValue(Number(e.currentTarget.value))}
      />
    );
  }

  // The rewrite of 1.0 to 1 put the next digit in front: 1.05 became 51
  it.each(['1.0', '0.0', '12.50'])('leaves a half-typed %s alone', (typed) => {
    const { getByLabelText } = render(<Price />);
    const input = getByLabelText('price') as HTMLInputElement;
    input.focus();
    fireEvent.input(input, { target: { value: typed } });
    expect(input.value).toBe(typed);
  });

  it('still removes a leading zero', () => {
    const { getByLabelText } = render(<Price />);
    const input = getByLabelText('price') as HTMLInputElement;
    input.focus();
    fireEvent.input(input, { target: { value: '05' } });
    expect(input.value).toBe('5');
  });

  it.each([
    [0, false],
    [undefined, true],
  ])('with min %s, a minus sign is accepted: %s', (min, accepted) => {
    const { getByLabelText } = render(<Price min={min} />);
    expect(fireEvent.keyDown(getByLabelText('price'), { key: '-' })).toBe(accepted);
  });
});
