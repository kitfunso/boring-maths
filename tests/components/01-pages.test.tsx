/** Faults a reader met on the pages of batch 01: one case for each class. */

import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, fireEvent, screen } from '@testing-library/preact';
import AviosDestinationFinder from '../../src/components/calculators/AviosDestinationFinder/AviosDestinationFinder';
import BakingConversionCalculator from '../../src/components/calculators/BakingConversionCalculator/BakingConversionCalculator';
import BBQCalculator from '../../src/components/calculators/BBQCalculator/BBQCalculator';
import BMICalculator from '../../src/components/calculators/BMICalculator/BMICalculator';
import BodyFatCalculator from '../../src/components/calculators/BodyFatCalculator/BodyFatCalculator';
import { getDefaultInputs as aviosDefaults } from '../../src/components/calculators/AviosDestinationFinder/types';

afterEach(() => {
  vi.mocked(localStorage.getItem).mockReset().mockReturnValue(null);
  window.history.replaceState(null, '', '/');
});

describe('Baking conversion', () => {
  it('turns 1 cup = 120 g round into 120 g = 1 cup, and back', () => {
    render(<BakingConversionCalculator />);
    const amount = document.querySelector('#amount') as HTMLInputElement;
    const swap = screen.getByRole('button', { name: 'Swap units' });
    const result = () => screen.getByText('Converted Amount').nextElementSibling?.textContent;

    fireEvent.click(swap);
    expect([amount.value, result()]).toEqual(['120', '1 cup']);
    fireEvent.click(swap);
    expect([amount.value, result()]).toEqual(['1', '120 g']);
  });
});

describe('BBQ supplies checklist', () => {
  it('keeps a tick on its own item when the list changes', () => {
    render(<BBQCalculator />);
    const box = (name: RegExp) => screen.getByRole('checkbox', { name }) as HTMLInputElement;

    fireEvent.click(box(/^Plates/));
    fireEvent.click(box(/vegetarian/i)); // takes Veggie Burgers off the top of the list

    expect(box(/^Plates/).checked).toBe(true);
    expect(box(/^Napkins/).checked).toBe(false);
  });
});

describe('BMI unit switch', () => {
  it.each([
    [180, 60, '18.5', 'Normal'],
    [155, 60, '25', 'Overweight'],
    [185, 103, '30.1', 'Obese'],
  ])('keeps %i cm and %i kg at BMI %s, and gives them back', (cm, kg, bmi, group) => {
    render(<BMICalculator />);
    const box = (id: string) => document.querySelector(`#${id}`) as HTMLInputElement;
    const score = () => screen.getByText('BMI Category').parentElement?.textContent;
    fireEvent.input(box('heightCm'), { target: { value: String(cm) } });
    fireEvent.input(box('weight'), { target: { value: String(kg) } });

    fireEvent.click(screen.getByText(/^Imperial/));
    expect(score()).toBe(`${bmi}${group}BMI Category`);
    fireEvent.click(screen.getByText(/^Metric/));
    expect([box('heightCm').value, box('weight').value]).toEqual([String(cm), String(kg)]);
  });
});

describe('Body fat in inches', () => {
  it.each(['waist', 'neck', 'hip'])('lets the down arrow work at %s', (id) => {
    render(<BodyFatCalculator />);
    fireEvent.click(screen.getByText('Female'));
    fireEvent.click(screen.getByText(/^Imperial/));
    const box = document.querySelector(`#${id}`) as HTMLInputElement;
    const before = Number(box.value);

    fireEvent.click(box.parentElement!.querySelector('[aria-label="Decrease value"]')!);
    expect(Number(box.value)).toBeCloseTo(before - 1, 5);
  });
});

describe('Avios destination finder', () => {
  it('opens a shared link as the sender saw it, not mixed with the saved search', async () => {
    const saved = { ...aviosDefaults(), cabin: 'business', travellers: 1, tripType: 'oneWay' };
    vi.mocked(localStorage.getItem).mockImplementation((key: string) =>
      key === 'calc-avios-finder-inputs' ? JSON.stringify(saved) : null
    );
    window.history.replaceState(null, '', '/?budget=75000');
    render(<AviosDestinationFinder />);

    expect(await screen.findByText('75,000 Avios')).toBeTruthy();
    expect((document.querySelector('#cabin') as HTMLSelectElement).value).toBe('economy');
    expect(window.location.search).toBe('?budget=75000');
  });
});
