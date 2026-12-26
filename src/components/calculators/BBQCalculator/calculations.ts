/**
 * BBQ Calculator - Calculation Logic
 *
 * Pure functions for calculating BBQ quantities.
 */

import type { BBQCalculatorInputs, BBQCalculatorResult, MeatPreference } from './types';
import { plural } from '../../../lib/plural';
import { MEAT_PER_PERSON, CHILD_MULTIPLIER } from './types';

type Bun = 'Hamburger Buns' | 'Hot Dog Buns';

interface MeatShare {
  type: string;
  ratio: number;
  /** Buns for each raw pound, for meats served in a bun */
  bun?: Bun;
  bunsPerPound?: number;
}

/**
 * Meat type distributions by preference
 */
const MEAT_DISTRIBUTIONS: Record<MeatPreference, MeatShare[]> = {
  beef: [
    { type: 'Burgers (1/4 lb patties)', ratio: 0.5, bun: 'Hamburger Buns', bunsPerPound: 4 },
    { type: 'Steaks', ratio: 0.3 },
    { type: 'Hot Dogs', ratio: 0.2, bun: 'Hot Dog Buns', bunsPerPound: 8 },
  ],
  mixed: [
    { type: 'Burgers (1/4 lb patties)', ratio: 0.3, bun: 'Hamburger Buns', bunsPerPound: 4 },
    { type: 'Chicken (pieces)', ratio: 0.25 },
    { type: 'Ribs', ratio: 0.2 },
    { type: 'Hot Dogs/Sausages', ratio: 0.15, bun: 'Hot Dog Buns', bunsPerPound: 8 },
    { type: 'Pulled Pork', ratio: 0.1, bun: 'Hamburger Buns', bunsPerPound: 2 },
  ],
  pork: [
    { type: 'Ribs', ratio: 0.4 },
    { type: 'Pulled Pork', ratio: 0.35, bun: 'Hamburger Buns', bunsPerPound: 2 },
    { type: 'Sausages/Brats', ratio: 0.25, bun: 'Hot Dog Buns', bunsPerPound: 4 },
  ],
  chicken: [
    { type: 'Chicken Breasts', ratio: 0.4 },
    { type: 'Chicken Thighs/Drumsticks', ratio: 0.35 },
    { type: 'Chicken Wings', ratio: 0.25 },
  ],
};

const GRILL_TIME_NOTES: Record<MeatPreference, string> = {
  beef: '',
  mixed: ' (ribs 3-4 hours, pulled pork 8-10 hours)',
  pork: ' for sausages (ribs 3-4 hours, pulled pork 8-10 hours)',
  chicken: '',
};

/**
 * Standard side dishes with amounts per person
 */
const SIDE_DISHES = [
  { item: 'Coleslaw', perPerson: '1/3 cup', gramsPerPerson: 80 },
  { item: 'Baked Beans', perPerson: '1/2 cup', gramsPerPerson: 120 },
  { item: 'Potato Salad', perPerson: '1/2 cup', gramsPerPerson: 120 },
  { item: 'Corn on the Cob', perPerson: '1 ear', gramsPerPerson: 150 },
  { item: 'Mac & Cheese', perPerson: '1/2 cup', gramsPerPerson: 120 },
  { item: 'Green Salad', perPerson: '1 cup', gramsPerPerson: 60 },
];

/**
 * Calculate BBQ quantities
 */
export function calculateBBQ(inputs: BBQCalculatorInputs): BBQCalculatorResult {
  const { appetiteLevel, meatPreference, sideCount, includeVegetarian } = inputs;

  // Calculate effective guest count (adults + half for children)
  const guestCount = Math.max(0, inputs.guestCount || 0);
  const childrenCount = Math.min(guestCount, Math.max(0, inputs.childrenCount || 0));
  const adultCount = guestCount - childrenCount;
  const effectiveGuests = adultCount + childrenCount * CHILD_MULTIPLIER;

  // Calculate total meat needed. About 15% of guests eat veggie burgers instead.
  const veggieBurgers = includeVegetarian ? Math.ceil(guestCount * 0.15) : 0;
  const meatEaters = effectiveGuests - Math.min(adultCount, veggieBurgers);
  const meatPerPerson = MEAT_PER_PERSON[appetiteLevel];
  let totalMeatPounds = meatEaters * meatPerPerson;

  // Add 10% buffer
  totalMeatPounds *= 1.1;

  // Calculate meat breakdown
  const distribution = MEAT_DISTRIBUTIONS[meatPreference];
  const meatBreakdown = distribution.map((item) => {
    const pounds = Math.ceil(totalMeatPounds * item.ratio * 10) / 10;
    // One bun is one serving; other meats give about 2 servings per pound
    const servings = Math.round(pounds * (item.bunsPerPound ?? 2));
    return {
      type: item.type,
      pounds,
      servings,
    };
  });

  // Select side dishes
  const selectedSides = SIDE_DISHES.slice(0, Math.min(sideCount, SIDE_DISHES.length));
  const sideQuantities = selectedSides.map((side) => {
    // Calculate total amount needed
    const totalGrams = side.gramsPerPerson * effectiveGuests * 1.1; // 10% buffer
    const totalPounds = totalGrams / 453.6;

    let amount: string;
    if (side.item === 'Corn on the Cob') {
      amount = plural(Math.ceil(effectiveGuests * 1.2), 'ear');
    } else if (totalPounds < 3) {
      amount = plural(Math.ceil(totalPounds * 2) / 2, 'lb');
    } else {
      amount = `${Math.ceil(totalPounds)} lbs`;
    }

    return {
      item: side.item,
      amount,
      servings: Math.round(effectiveGuests),
    };
  });

  // Buns follow the meats that go in a bun, plus the veggie burgers
  const buns: Record<Bun, number> = { 'Hamburger Buns': veggieBurgers, 'Hot Dog Buns': 0 };
  distribution.forEach(({ bun, bunsPerPound = 0, ratio }) => {
    if (bun) buns[bun] += totalMeatPounds * ratio * bunsPerPound;
  });

  // Calculate supplies
  const supplies: BBQCalculatorResult['supplies'] = [
    ...Object.entries(buns)
      .filter(([, count]) => count > 0)
      .map(([item, count]) => ({
        item,
        quantity: `${plural(Math.ceil(count / 8), 'pack')} (8ct)`,
      })),
    { item: 'Plates', quantity: `${Math.ceil(guestCount * 1.5)} plates` },
    { item: 'Napkins', quantity: `${Math.ceil(guestCount * 3)} napkins` },
    { item: 'Cups', quantity: `${Math.ceil(guestCount * 2)} cups` },
    { item: 'Utensil Sets', quantity: `${Math.ceil(guestCount * 1.2)} sets` },
  ];

  if (veggieBurgers > 0) {
    supplies.unshift({
      item: 'Veggie Burgers',
      quantity: `${veggieBurgers} ${veggieBurgers === 1 ? 'patty' : 'patties'}`,
    });
  }

  // Calculate grilling info
  // Charcoal: ~1 lb per pound of meat + base amount
  const charcoalPounds = totalMeatPounds > 0 ? Math.ceil(totalMeatPounds + 5) : 0;

  // Estimate grill time
  const grillTime =
    (totalMeatPounds > 20 ? '2-3 hours in batches' : '1-2 hours') +
    GRILL_TIME_NOTES[meatPreference];

  return {
    guests: { adults: adultCount, children: childrenCount },
    totalMeatPounds: Math.ceil(totalMeatPounds * 10) / 10,
    meatBreakdown,
    sideQuantities,
    supplies,
    perPerson: {
      meat: Math.round(meatPerPerson * 16), // convert to oz
      sides: sideCount,
    },
    grillingInfo: {
      charcoalPounds,
      grillTime,
    },
  };
}

/**
 * Format pounds for display
 */
export function formatPounds(pounds: number): string {
  if (pounds < 1) {
    const oz = Math.round(pounds * 16);
    return `${oz} oz`;
  }
  return `${pounds.toFixed(1)} lbs`;
}
