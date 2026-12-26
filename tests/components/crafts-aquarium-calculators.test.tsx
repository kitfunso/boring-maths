/** Faults that sat in the form of the craft, brewing and aquarium tools, not in their formulas. */

import { describe, it, expect } from 'vitest';
import { render, fireEvent, act } from '@testing-library/preact';
import { CandleWaxCalculator } from '../../src/components/calculators/CandleWaxCalculator/CandleWaxCalculator';
import ClayShrinkageCalculator from '../../src/components/calculators/ClayShrinkageCalculator/ClayShrinkageCalculator';
import { CO2Calculator } from '../../src/components/calculators/CO2Calculator/CO2Calculator';
import { EIDosingCalculator } from '../../src/components/calculators/EIDosingCalculator/EIDosingCalculator';
import FishStockingCalculator from '../../src/components/calculators/FishStockingCalculator/FishStockingCalculator';
import { FragranceCalculator } from '../../src/components/calculators/FragranceCalculator/FragranceCalculator';
import { GlazeCalculator } from '../../src/components/calculators/GlazeCalculator/GlazeCalculator';
import { IBUCalculator } from '../../src/components/calculators/IBUCalculator/IBUCalculator';
import { BatchCostCalculator } from '../../src/components/calculators/BatchCostCalculator/BatchCostCalculator';
import { KilnCostCalculator } from '../../src/components/calculators/KilnCostCalculator/KilnCostCalculator';
import LyeCalculator from '../../src/components/calculators/LyeCalculator/LyeCalculator';
import { MashWaterCalculator } from '../../src/components/calculators/MashWaterCalculator/MashWaterCalculator';
import { PrimingSugarCalculator } from '../../src/components/calculators/PrimingSugarCalculator/PrimingSugarCalculator';
import { WaterChangeCalculator } from '../../src/components/calculators/WaterChangeCalculator/WaterChangeCalculator';
import { YeastPitchRateCalculator } from '../../src/components/calculators/YeastPitchRateCalculator/YeastPitchRateCalculator';

// fireEvent.change is renamed to input once preact/compat is loaded, which a select ignores.
function choose(container: ParentNode, selector: string, value: string): void {
  const select = container.querySelector(selector) as HTMLSelectElement;
  act(() => {
    select.value = value;
    fireEvent(select, new Event('change', { bubbles: true }));
  });
}

const valueOf = (container: ParentNode, selector: string) =>
  (container.querySelector(selector) as HTMLInputElement).value;

it.each([
  [IBUCalculator, '[id^="hop-boil-time"]', '-5 min'],
  [WaterChangeCalculator, '#tank-volume', '-5 gal'],
  [ClayShrinkageCalculator, '#size', '-5"'],
])('takes a minus sign in a box as 0 (%o)', (Calculator, selector, wrong) => {
  const { container } = render(<Calculator />);

  fireEvent.input(container.querySelector(selector)!, { target: { value: '-5' } });

  expect(container.textContent).not.toContain(wrong);
});

// 1 US gal = 3.785411784 L, 1 lb = 453.59237 g, 1 in = 2.54 cm
it.each([
  [MashWaterCalculator, '#total-grain-weight', '10', 'kg', '4.536', 'Pounds'],
  [MashWaterCalculator, '#grain-temperature', '68', '°C', '20', '°F'],
  [MashWaterCalculator, '#target-mash-temperature', '152', '°C', '66.67', '°F'],
  [MashWaterCalculator, '#pre-boil-volume', '6.5', 'Liters', '24.605', 'Gallons'],
  [MashWaterCalculator, '#evaporation-rate', '1', 'Liters', '3.7854', 'Gallons'],
  [MashWaterCalculator, '#equipment-dead-space', '0.25', 'Liters', '0.9464', 'Gallons'],
  [PrimingSugarCalculator, '#batch-volume', '5', 'Liters', '18.927', 'Gallons'],
  [PrimingSugarCalculator, '#beer-temperature', '65', '°C', '18.333', '°F'],
  [YeastPitchRateCalculator, '#batch-volume', '5', 'Liters', '18.927', 'Gallons'],
  [EIDosingCalculator, '#tank-volume', '40', 'Liters', '151.416', 'Gallons'],
  [WaterChangeCalculator, '#tank-volume', '55', 'Liters', '208.198', 'Gallons'],
  [CO2Calculator, '#tank-volume', '50', 'Liters', '189.27', 'Gallons'],
  [IBUCalculator, '#batch-size', '5', 'Liters', '18.927', 'Gallons'],
  [IBUCalculator, '[id^="hop-weight"]', '1', 'grams', '28.3495', 'oz'],
  [FragranceCalculator, '#total-wax-weight', '16', 'Pounds', '1', 'Ounces'],
  [GlazeCalculator, '#target-dry-weight', '1000', 'Pounds', '2.20462', 'Grams'],
  [FishStockingCalculator, '#length', '24', 'cm', '60.96', 'Inches'],
  [ClayShrinkageCalculator, '#size', '10', 'cm', '25.4', 'in'],
])(
  'keeps the amount when the unit button changes (%o %s)',
  (Calculator, box, before, there, after, back) => {
    const { container, getAllByRole } = render(<Calculator />);
    const press = (name: string) =>
      act(() => void fireEvent.click(getAllByRole('radio', { name })[0]));
    fireEvent.input(container.querySelector(box)!, { target: { value: before } });

    press(there);
    press(there);
    expect(valueOf(container, box)).toBe(after);

    press(back);
    expect(valueOf(container, box)).toBe(before);
  }
);

it('keeps the jar when the candle volume changes from fl oz to mL', () => {
  const { container, getByRole } = render(<CandleWaxCalculator />);
  act(() => void fireEvent.click(getByRole('radio', { name: 'Direct Volume' })));

  act(() => void fireEvent.click(getByRole('radio', { name: 'mL' })));

  expect(valueOf(container, '#container-volume')).toBe('266.16');
});

describe('BatchCostCalculator', () => {
  it('warns that the start values leave no wholesale profit', () => {
    const { container } = render(<BatchCostCalculator />);

    expect(container.textContent).toContain('The wholesale price leaves no profit');
  });
});

describe('CandleWaxCalculator', () => {
  it('says that the burn time is for one wick', () => {
    const { container } = render(<CandleWaxCalculator />);

    expect(container.textContent).toContain('per candle with one wick');
  });
});

describe('FragranceCalculator', () => {
  it('leaves room in the jar for the fragrance', () => {
    const { container, getByText } = render(<FragranceCalculator />);

    act(() => void fireEvent.click(getByText('8 oz Jar')));

    // 8% on top of 6.3 oz of wax fills the 6.8 oz that the candle wax tool gives
    expect(valueOf(container, '#total-wax-weight')).toBe('6.3');
    expect(container.textContent).toContain('6.8 ounces');
  });
});

it.each([
  ['#grain-temperature', 'Enter your grain temperature'],
  ['#target-mash-temperature', 'Enter your target mash temperature'],
])('shows no strike temperature while %s is empty', (selector, question) => {
  const { container } = render(<MashWaterCalculator />);
  expect(container.querySelector('.text-5xl')!.textContent).toBe('165.4°F');

  fireEvent.input(container.querySelector(selector)!, { target: { value: '' } });

  expect(container.querySelector('.text-5xl')).toBeNull();
  expect(container.textContent).toContain(question);
  expect(container.textContent).not.toMatch(/NaN|-10\.9/);
});

describe('IBUCalculator', () => {
  it('keeps the chosen hop variety together with its alpha acid', () => {
    const { container } = render(<IBUCalculator />);

    choose(container, '[id^="hop-variety"]', 'Magnum');

    expect(valueOf(container, '[id^="hop-variety"]')).toBe('Magnum');
    expect(valueOf(container, '[id^="hop-alpha-acid"]')).toBe('13');
  });
});

describe('MashWaterCalculator', () => {
  it.each([
    ['#target-mash-temperature', '', 'Heat 3.13 gal to -'],
    ['#target-mash-temperature', '205', 'Heat 3.13 gal to 2'], // strike water of 226.9 °F
    ['#grain-temperature', '160', 'Heat 3.13 gal to 1'], // grain hotter than the mash
  ])('asks to check the temperatures when %s is "%s"', (box, typed, wrong) => {
    const { container } = render(<MashWaterCalculator />);
    expect(container.textContent).toContain('Heat 3.13 gal to 165.4°F');

    fireEvent.input(container.querySelector(box)!, { target: { value: typed } });

    expect(container.textContent).toContain('Check the temperatures');
    expect(container.textContent).not.toContain(wrong);
  });
});

describe('GlazeCalculator', () => {
  // Digitalfire: "Potters who make their own glaze generally do best with them in the 1.45 range"
  // https://digitalfire.com/glossary/specific+gravity
  it('starts with enough water for a dipping glaze', () => {
    const { container } = render(<GlazeCalculator />);
    const [dry, water] = [...container.querySelectorAll('.text-2xl')].map((e) =>
      parseFloat(e.textContent!)
    );
    const powderDensity = 2.6; // feldspar, silica and kaolin, g per ml

    const specificGravity = (dry + water) / (dry / powderDensity + water);

    expect(specificGravity).toBeGreaterThan(1.4);
    expect(specificGravity).toBeLessThan(1.5);
  });
});

describe('EIDosingCalculator', () => {
  it('does not show the preset 0.3 ppm iron beside a custom target', () => {
    const { container } = render(<EIDosingCalculator />);
    expect(container.textContent).toContain('0.5Fe');

    choose(container, '#dosing-schedule', 'custom');

    expect(container.textContent).not.toContain('0.3Fe');
  });
});

describe('KilnCostCalculator', () => {
  // EIA Electric Power Monthly, table 5.3: 18.16 to 18.86 cents per kWh from March to October 2026
  it('starts with the price that US homes pay for power', () => {
    const { container } = render(<KilnCostCalculator />);

    expect(container.textContent).toContain('$0.18/kWh');
    expect(container.textContent).toContain('$12.87'); // 71.5 kWh, as in the page FAQ
  });

  // EIA weekly heating oil and propane prices: $2.818 a gallon on 2026-12-21
  it('prices propane by the gallon, not at the price of a therm of natural gas', () => {
    const { container, getByRole } = render(<KilnCostCalculator />);
    act(() => void fireEvent.click(getByRole('radio', { name: 'Gas' })));
    expect(valueOf(container, '[id*="gas-rate"]')).toBe('1.5');

    act(() => void fireEvent.click(getByRole('radio', { name: 'Gallons (Propane)' })));

    expect(valueOf(container, '[id*="gas-rate"]')).toBe('2.8');
    expect(container.textContent).toContain('$23.52'); // 8.4 gal
  });

  it('keeps the price that the user typed for each gas', () => {
    const { container, getByRole } = render(<KilnCostCalculator />);
    const press = (name: string) => act(() => void fireEvent.click(getByRole('radio', { name })));
    press('Gas');
    fireEvent.input(container.querySelector('[id*="gas-rate"]')!, { target: { value: '1.9' } });

    press('Gallons (Propane)');
    press('Therms (NG)');

    expect(valueOf(container, '[id*="gas-rate"]')).toBe('1.9');
  });

  it('says that the price of a cone 10 firing is too low', () => {
    const { container } = render(<KilnCostCalculator />);
    expect(container.textContent).not.toContain('a real firing costs more');

    choose(container, '#target-cone', '10');

    expect(container.textContent).toContain('a real firing costs more');
  });

  it('shows only the controls that change the cost', () => {
    const { container, getByRole } = render(<KilnCostCalculator />);
    expect(container.textContent).toContain('Load Density');
    expect(container.textContent).toContain('Firing Schedule');

    act(() => void fireEvent.click(getByRole('radio', { name: 'Gas' })));
    choose(container, '#firing-type', 'custom');

    expect(container.textContent).not.toContain('Load Density');
    expect(container.textContent).not.toContain('Firing Schedule');
  });
});

describe('YeastPitchRateCalculator', () => {
  it('does not keep 90 days for a slurry that lasts 14', () => {
    const { container } = render(<YeastPitchRateCalculator />);
    choose(container, '#yeast-format', 'dry');
    fireEvent.input(container.querySelector('input[aria-label="Yeast Age"], input[max="730"]')!, {
      target: { value: '90' },
    });
    expect(container.textContent).toContain('at 90 days');

    choose(container, '#yeast-format', 'slurry');

    expect(container.textContent).toContain('at 14 days');
  });
});

describe('LyeCalculator', () => {
  // NJ Department of Health, sodium hydroxide fact sheet, first aid for skin contact
  it('says to wash lye off with water, not vinegar', () => {
    const { container } = render(<LyeCalculator />);

    expect(container.textContent).toContain('take off wet clothes');
    expect(container.textContent).toContain('at once with plenty of water for at least 30 minutes');
    expect(container.textContent).toContain('Do not put vinegar on a burn');
  });

  it('asks for a weight when an oil has none', () => {
    const { container } = render(<LyeCalculator />);
    expect(container.textContent).not.toContain('Enter a weight above zero.');

    fireEvent.input(container.querySelector('[aria-label^="Weight of"]')!, {
      target: { value: '' },
    });

    expect(container.textContent).toContain('Enter a weight above zero.');
    expect(container.textContent).not.toContain('NaN');
  });
});

describe('WaterChangeCalculator', () => {
  it.each(['ammonia', 'tds'])('does not keep the 40 ppm of nitrate as the level of %s', (type) => {
    const { container } = render(<WaterChangeCalculator />);

    choose(container, '#parameter-type', type);

    expect(valueOf(container, '#current-level')).toBe('');
  });

  it('sets the ammonia target to 0 ppm, not 20 ppm', () => {
    const { container } = render(<WaterChangeCalculator />);

    choose(container, '#parameter-type', 'ammonia');

    expect(valueOf(container, '#target-level')).toBe('0');
  });
});
