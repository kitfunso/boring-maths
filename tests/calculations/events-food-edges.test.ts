/** Edge values for the events and food calculators: every number box, through the real function. */

import { describe, it, expect } from 'vitest';
import * as bbq from '../../src/components/calculators/BBQCalculator/calculations';
import * as bbqT from '../../src/components/calculators/BBQCalculator/types';
import * as birthday from '../../src/components/calculators/BirthdayPartyBudget/calculations';
import * as birthdayT from '../../src/components/calculators/BirthdayPartyBudget/types';
import * as catering from '../../src/components/calculators/CateringCalculator/calculations';
import * as cateringT from '../../src/components/calculators/CateringCalculator/types';
import * as cooking from '../../src/components/calculators/CookingTimeCalculator/calculations';
import * as cookingT from '../../src/components/calculators/CookingTimeCalculator/types';
import * as graduation from '../../src/components/calculators/GraduationPartyPlanner/calculations';
import * as graduationT from '../../src/components/calculators/GraduationPartyPlanner/types';
import * as holiday from '../../src/components/calculators/HolidayDinnerCalculator/calculations';
import * as holidayT from '../../src/components/calculators/HolidayDinnerCalculator/types';
import * as drinks from '../../src/components/calculators/PartyDrinkCalculator/calculations';
import * as drinksT from '../../src/components/calculators/PartyDrinkCalculator/types';
import * as alcohol from '../../src/components/calculators/WeddingAlcohol/calculations';
import * as alcoholT from '../../src/components/calculators/WeddingAlcohol/types';
import * as wedding from '../../src/components/calculators/WeddingBudget/calculations';
import * as weddingT from '../../src/components/calculators/WeddingBudget/types';
import * as seating from '../../src/components/calculators/EventSeatingCalculator/calculations';
import * as seatingT from '../../src/components/calculators/EventSeatingCalculator/types';
import * as room from '../../src/components/calculators/ConferenceRoomCalculator/calculations';
import * as roomT from '../../src/components/calculators/ConferenceRoomCalculator/types';
import * as leftovers from '../../src/components/calculators/LeftoversCalculator/calculations';
import * as leftoversT from '../../src/components/calculators/LeftoversCalculator/types';
import * as pizza from '../../src/components/calculators/PizzaDoughCalculator/calculations';
import * as pizzaT from '../../src/components/calculators/PizzaDoughCalculator/types';
import * as recipe from '../../src/components/calculators/RecipeScalerCalculator/calculations';
import * as recipeT from '../../src/components/calculators/RecipeScalerCalculator/types';
import * as baking from '../../src/components/calculators/BakingConversionCalculator/calculations';
import * as bakingT from '../../src/components/calculators/BakingConversionCalculator/types';

type Fields = Readonly<Record<string, readonly number[]>>;
type Case = readonly [name: string, run: (extra: object) => unknown, fields: Fields];

/** What a visitor can type in a number box; a cleared box gives 0. */
const BOX = [0, 0.5, 1, 1_000_000, -5] as const;

/** Sliders are listed with their two ends, number boxes with BOX. */
function make<I extends object>(
  name: string,
  calculate: (inputs: I) => unknown,
  inputs: I,
  fields: Partial<Record<keyof I, readonly number[]>>
): Case {
  return [name, (extra) => calculate({ ...inputs, ...extra }), fields as Fields];
}

const CASES: readonly Case[] = [
  make('BBQ', bbq.calculateBBQ, bbqT.getDefaultInputs(), {
    guestCount: BOX,
    childrenCount: BOX,
    sideCount: [1, 8],
  }),
  make('birthday', birthday.calculateBirthdayPartyBudget, birthdayT.getDefaultInputs(), {
    numberOfKids: BOX,
    venueCost: BOX,
    foodPerKid: BOX,
    decorationsBudget: BOX,
    entertainmentBudget: BOX,
    goodyBagPerKid: BOX,
  }),
  make('catering', catering.calculateCatering, cateringT.getDefaultInputs(), {
    guestCount: BOX,
    eventDuration: [1, 8],
    vegetarianPercent: [0, 100],
    veganPercent: [0, 100],
  }),
  make('cooking time', cooking.calculateCookingTime, cookingT.getDefaultInputs(), {
    weight: BOX,
  }),
  make('graduation', graduation.calculateGraduationParty, graduationT.getDefaultInputs(), {
    guestCount: BOX,
    partyDuration: [2, 8],
  }),
  make('holiday dinner', holiday.calculateHolidayDinner, holidayT.getDefaultInputs(), {
    guestCount: [0, 1, 4, 30, 1_000_000],
    childCount: [0, 1, 1_000_000],
    vegetarianCount: [0, 1_000_000],
  }),
  make('party drinks', drinks.calculatePartyDrinks, drinksT.getDefaultInputs(), {
    guestCount: BOX,
    childrenCount: BOX,
    eventDuration: [1, 12],
  }),
  make('wedding alcohol', alcohol.calculateWeddingAlcohol, alcoholT.DEFAULT_INPUTS, {
    guestCount: BOX,
    eventHours: BOX,
    drinkersPercent: [0, 100],
    winePercent: [0, 100],
    beerPercent: [0, 100],
    liquorPercent: [0, 100],
  }),
  make('wedding budget', wedding.calculateWeddingBudget, weddingT.getDefaultInputs(), {
    totalBudget: BOX,
    guestCount: BOX,
  }),
  make('event seating', seating.calculateEventSeating, seatingT.getDefaultInputs(), {
    guestCount: BOX,
    danceFloorPercent: [0, 100],
    aisleWidth: [3, 8],
  }),
  make('meeting room', room.calculateConferenceRoom, roomT.getDefaultInputs(), {
    roomLength: BOX,
    roomWidth: BOX,
  }),
  make('pizza dough', pizza.calculatePizzaDough, pizzaT.getDefaultInputs(), {
    numberOfPizzas: [1, 1.5, 1_000_000],
    hydration: [55, 85],
  }),
  make('recipe scaler', recipe.calculateRecipeScaler, recipeT.getDefaultInputs(), {
    originalServings: BOX,
    desiredServings: BOX,
  }),
  make('baking', baking.calculateBakingConversion, bakingT.getDefaultInputs(), { amount: BOX }),
];

/** Paths of numbers that are not finite, or below zero, and of texts that name one. */
function faults(value: unknown, path = ''): string[] {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value >= 0 ? [] : [`${path}=${value}`];
  }
  if (typeof value === 'string')
    return /NaN|Infinity|undefined/.test(value) ? [`${path}=${value}`] : [];
  if (value === null || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([key, inner]) => faults(inner, `${path}.${key}`));
}

describe('events and food calculators at the edges', () => {
  it.each(CASES)('%s gives finite amounts, none below zero', (_name, run, fields) => {
    const found = Object.entries(fields).flatMap(([field, values]) =>
      values.flatMap((value) => faults(run({ [field]: value }), `${field}:${value} `))
    );
    const smallest = Object.entries(fields).map(([field, values]) => [field, values[0]]);
    expect([...found, ...faults(run(Object.fromEntries(smallest)), 'all smallest ')]).toEqual([]);
  });

  it.each([-3, 0, 1, 2, 2.1, 1_000_000])('leftovers count %f hours without NaN', (hours) => {
    const input = { ...leftoversT.getDefaultInputs(), storageMethod: 'counter' as const };
    const result = leftovers.calculateLeftovers({ ...input, hoursOnCounter: hours });
    expect(result.isSafe).toBe(hours <= 2);
    expect(JSON.stringify(result)).not.toMatch(/NaN|Infinity/);
  });
});
