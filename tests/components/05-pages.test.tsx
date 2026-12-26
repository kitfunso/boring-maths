/** Wrong numbers that readers met on the savings, aquarium, craft, travel, study and party pages. */

import { describe, expect, it } from 'vitest';
import { act, fireEvent, render } from '@testing-library/preact';
import type { ComponentType } from 'preact';
import { calculateFIRE } from '../../src/components/calculators/FIRECalculator/calculations';
import { getDefaultInputs as fireDefaults } from '../../src/components/calculators/FIRECalculator/types';
import FishStockingCalculator from '../../src/components/calculators/FishStockingCalculator/FishStockingCalculator';
import { calculateFlooring } from '../../src/components/calculators/FlooringCalculator/calculations';
import FlooringCalculator from '../../src/components/calculators/FlooringCalculator/FlooringCalculator';
import { getDefaultInputs as floorDefaults } from '../../src/components/calculators/FlooringCalculator/types';
import { FragranceCalculator } from '../../src/components/calculators/FragranceCalculator/FragranceCalculator';
import FuelCostCalculator from '../../src/components/calculators/FuelCostCalculator/FuelCostCalculator';
import { GlazeCalculator } from '../../src/components/calculators/GlazeCalculator/GlazeCalculator';
import {
  calculateGoFullTime,
  formatMonths,
} from '../../src/components/calculators/GoFullTimeCalculator/calculations';
import GoFullTimeCalculator from '../../src/components/calculators/GoFullTimeCalculator/GoFullTimeCalculator';
import { getDefaultInputs as quitDefaults } from '../../src/components/calculators/GoFullTimeCalculator/types';
import { calculateGPA } from '../../src/components/calculators/GPACalculator/calculations';
import GPACalculator from '../../src/components/calculators/GPACalculator/GPACalculator';
import { getDefaultInputs as gpaDefaults } from '../../src/components/calculators/GPACalculator/types';
import { calculateGraduationParty } from '../../src/components/calculators/GraduationPartyPlanner/calculations';
import { getDefaultInputs as partyDefaults } from '../../src/components/calculators/GraduationPartyPlanner/types';
import GravelCalculator from '../../src/components/calculators/GravelCalculator/GravelCalculator';

const open = (Calculator: ComponentType) => {
  const page = render(<Calculator />);
  const field = (id: string) => page.container.querySelector<HTMLInputElement>(`[id="${id}"]`)!;
  return {
    ...page,
    field,
    type: (id: string, value: string) => fireEvent.input(field(id), { target: { value } }),
    // A select ignores fireEvent.change once preact/compat is loaded.
    pick: (id: string, value: string) =>
      act(() => {
        field(id).value = value;
        fireEvent(field(id), new Event('change', { bubbles: true }));
      }),
    click: (name: string) => fireEvent.click(page.getByRole('radio', { name })),
    text: () => page.container.textContent ?? '',
  };
};

describe('a unit button keeps the thing and changes the number', () => {
  it.each([
    ['fish tank', FishStockingCalculator, 'length', 'cm', 'Inches', '60.96', '82%'],
    ['wax', FragranceCalculator, 'total-wax-weight', 'Grams', 'Ounces', '453.59', '$2.56'],
    ['glaze', GlazeCalculator, 'target-dry-weight', 'Pounds', 'Grams', '2.20462', '2.2 pounds'],
    ['gravel', GravelCalculator, 'gravelLength', 'Feet', 'Metres', '16.4042', '1.18 tonnes'],
  ])('%s', (_name, Calculator, id, other, first, converted, answer) => {
    const page = open(Calculator);
    const typed = page.field(id).value;
    page.click(other);
    expect(page.field(id).value).toBe(converted);
    expect(page.text()).toContain(answer);
    page.click(first);
    expect(page.field(id).value).toBe(typed);
  });
});

describe('an empty box gives a question, not a result', () => {
  it.each([
    ['flooring', FlooringCalculator, 'sqftPerBox', 'Enter your room and box size', '0 boxes'],
    ['fuel cost', FuelCostCalculator, 'efficiency', 'Enter your fuel efficiency', '0.00'],
    [
      'go full-time',
      GoFullTimeCalculator,
      'monthlyExpenses',
      'Enter your living expenses',
      'Reached!',
    ],
  ])('%s', (_name, Calculator, id, question, nonsense) => {
    const page = open(Calculator);
    expect(page.queryByRole('button', { name: /share/i })).not.toBeNull();
    page.type(id, '0');
    expect(page.text()).toContain(question);
    expect(page.text()).not.toContain(nonsense);
    expect(page.queryByRole('button', { name: /share/i })).toBeNull();
  });

  it.each(['0', '35'])('gives no cumulative GPA from a current GPA of %s', (gpa) => {
    const page = open(GPACalculator);
    fireEvent.click(page.field('includeCurrentGPA'));
    page.type('currentCredits', '60');
    page.type('currentGPA', gpa);
    expect(page.text()).toContain('Enter your current GPA');
    expect(page.text()).not.toContain('New Cumulative GPA');
    page.type('currentGPA', '3.5');
    expect(page.text()).toContain('New Cumulative GPA3.49'); // (210 + 45) / 73
  });
});

describe('one page gives one answer', () => {
  it('FIRE: a plan over 50 years is reachable in the headline and in the card', () => {
    const result = calculateFIRE({ ...fireDefaults('USD'), monthlySavings: 0 });
    const card = result.milestones.find((m) => m.type === 'regular');
    expect(result.yearsToFIRE).toBeGreaterThan(50);
    expect(card?.yearsToReach).toBeCloseTo(result.yearsToFIRE, 1);
  });

  it('go full-time: the chosen scenario follows the safety buffer', () => {
    const result = calculateGoFullTime({ ...quitDefaults(), desiredSafetyBuffer: 24 });
    const chosen = result.scenarios.find((s) => s.riskLevel === 'moderate');
    expect(chosen?.savingsNeeded).toBe(result.savingsNeededForRisk);
    expect(chosen?.monthsUntilReady).toBe(result.monthsToRecommendedQuit);
    expect(formatMonths(13)).toBe('1 year, 1 month');
  });

  it('go full-time: no side income is not called growing', () => {
    const result = calculateGoFullTime({ ...quitDefaults(), monthlySideIncome: 0 });
    expect(result.statusMessage).toBe('No date yet: add a side income or a growth rate.');
  });

  it('GPA: 57.7 points over 16.5 credits shows 3.50 and A-', () => {
    const grades: [string, number][] = [
      ['A', 3],
      ['A-', 3],
      ['B-', 3],
      ['A', 4],
      ['B', 3.5],
    ];
    const courses = grades.map(([grade, credits], i) => ({ id: `${i}`, name: '', credits, grade }));
    const result = calculateGPA({ ...gpaDefaults(), courses });
    expect(result.semesterGPA).toBe(3.5);
    expect(result.letterGrade).toBe('A-');
  });
});

describe('the count and the cost follow what the user chose', () => {
  it('flooring: 198 sq ft needs 2 rolls of underlayment at each box size', () => {
    const rolls = [22, 24].map(
      (sqftPerBox) =>
        calculateFlooring({
          ...floorDefaults(),
          closetCount: 0,
          sqftPerBox,
          includeUnderlayment: true,
        }).shoppingList.find((i) => i.unit === 'rolls')?.quantity
    );
    expect(rolls).toEqual([2, 2]);
  });

  it('fish: a seventh tetra joins the six and gives no school warning', () => {
    const page = open(FishStockingCalculator);
    page.pick('addFish', 'Neon Tetra');
    expect(page.text()).toContain('10.5"'); // 7 x 1.5
    expect(page.text()).not.toContain('keep at least 6');
  });

  it('party: no drinks means no drink cost', () => {
    const off = {
      includeSoftDrinks: false,
      includeWater: false,
      includePunch: false,
      includeCoffee: false,
    };
    const result = calculateGraduationParty({ ...partyDefaults(), ...off });
    expect(result.estimatedDrinkCost).toBe(0);
    expect(result.totalEstimatedCost).toBe(800);
    expect(result.drinkItems[0].item).toBe('Tap water');
  });
});
