/**
 * Holiday Dinner Calculator - Calculation Logic
 */

import type { HolidayDinnerInputs, HolidayDinnerResult, TurkeyInfo, SideQuantity } from './types';
import {
  TURKEY_LBS_PER_ADULT,
  TURKEY_LBS_PER_CHILD,
  LEFTOVER_MULTIPLIER,
  COOK_TIME_PER_LB,
  MAX_BIRD_LBS,
  OVEN_COOK_MINUTES,
  THAW_HOURS_PER_LB,
} from './types';

const REST_MINUTES = 30;

function formatMinutes(total: number): string {
  const hours = Math.floor(total / 60);
  return hours > 0 ? `${hours}h ${total % 60}m` : `${total}m`;
}

export function calculateHolidayDinner(inputs: HolidayDinnerInputs): HolidayDinnerResult {
  const {
    guestCount,
    adultCount,
    childCount,
    leftoverPreference,
    turkeyType,
    cookingMethod,
    glutenFreeCount,
    includeGravy,
    includeStuffing,
    includeMashedPotatoes,
    includeSweetPotatoes,
    includeGreenBeans,
    includeCranberrySauce,
    includeRolls,
    includePie,
  } = inputs;

  // Calculate turkey size
  const vegetarianCount = Math.min(adultCount + childCount, inputs.vegetarianCount);
  const meatAdults = Math.max(0, adultCount - vegetarianCount);
  const meatEaters = Math.max(0, adultCount + childCount - vegetarianCount);
  const baseTurkeyWeight =
    meatAdults * TURKEY_LBS_PER_ADULT + (meatEaters - meatAdults) * TURKEY_LBS_PER_CHILD;
  const leftoverMultiplier = LEFTOVER_MULTIPLIER[leftoverPreference];
  const turkeyWeight = Math.ceil(baseTurkeyWeight * leftoverMultiplier);

  // Round each bird to a common size (even pounds) and split what one bird cannot cover
  const birdCount = Math.ceil(turkeyWeight / MAX_BIRD_LBS[cookingMethod]);
  const smallestBird = birdCount > 1 ? 8 : 10;
  const finalWeight =
    birdCount > 0 ? Math.max(smallestBird, Math.ceil(turkeyWeight / birdCount / 2) * 2) : 0;

  // Calculate cooking time for each bird
  const totalCookTime =
    cookingMethod === 'oven'
      ? birdCount > 0
        ? (OVEN_COOK_MINUTES.find(([maxLbs]) => finalWeight <= maxLbs)?.[1] ?? 0)
        : 0
      : Math.round(finalWeight * COOK_TIME_PER_LB[cookingMethod]);

  // Calculate thaw time (only for frozen)
  const thawDays = turkeyType === 'frozen' ? Math.ceil((finalWeight * THAW_HOURS_PER_LB) / 24) : 0;

  const turkey: TurkeyInfo = {
    birdCount,
    weightPounds: finalWeight,
    servings: meatEaters,
    thawDays,
    cookTimeMinutes: totalCookTime,
    cookTimeFormatted: formatMinutes(totalCookTime),
    restTime: REST_MINUTES,
    internalTemp: 165,
    notes:
      cookingMethod === 'oven'
        ? 'Cook at 325°F, uncovered and unstuffed. A stuffed bird takes 15-30 minutes more. Start to check the temperature 30 minutes early. Tent with foil if browning too quickly.'
        : cookingMethod === 'deep_fried'
          ? 'Heat oil to 350°F. Ensure turkey is completely thawed and dry.'
          : 'Maintain smoker at 225-250°F. Use a meat thermometer.',
  };

  // Calculate side dishes
  const sides: SideQuantity[] = [];
  const servingMultiplier = leftoverMultiplier;

  if (includeGravy) {
    const gravyOz = Math.ceil(guestCount * 3 * servingMultiplier);
    sides.push({
      item: 'Gravy',
      quantity: Math.ceil(gravyOz / 8),
      unit: 'cups',
      servings: guestCount,
      prepTime: '15 min',
      notes: birdCount > 0 ? 'Make from turkey drippings' : 'Make from vegetable stock',
    });
  }

  if (includeStuffing) {
    const stuffingOz = Math.ceil(guestCount * 4 * servingMultiplier);
    sides.push({
      item: 'Stuffing',
      quantity: Math.ceil(stuffingOz / 8),
      unit: 'cups',
      servings: guestCount,
      prepTime: '45 min',
      notes: glutenFreeCount > 0 ? 'Make GF version separately' : 'Traditional bread stuffing',
    });
  }

  if (includeMashedPotatoes) {
    const potatoPounds = Math.ceil(guestCount * 0.5 * servingMultiplier);
    sides.push({
      item: 'Mashed Potatoes',
      quantity: potatoPounds,
      unit: 'lbs potatoes',
      servings: guestCount,
      prepTime: '30 min',
      notes: 'About 2 medium potatoes per person',
    });
  }

  if (includeSweetPotatoes) {
    const sweetPotatoPounds = Math.ceil(guestCount * 0.4 * servingMultiplier);
    sides.push({
      item: 'Sweet Potato Casserole',
      quantity: sweetPotatoPounds,
      unit: 'lbs sweet potatoes',
      servings: guestCount,
      prepTime: '45 min',
      notes: 'Can be made a day ahead',
    });
  }

  if (includeGreenBeans) {
    const greenBeanPounds = Math.ceil(guestCount * 0.25 * servingMultiplier);
    sides.push({
      item: 'Green Bean Casserole',
      quantity: greenBeanPounds,
      unit: greenBeanPounds === 1 ? 'lb green beans' : 'lbs green beans',
      servings: guestCount,
      prepTime: '30 min',
      notes: 'Fresh or frozen both work well',
    });
  }

  if (includeCranberrySauce) {
    const cranberryOz = Math.ceil(guestCount * 2 * servingMultiplier);
    const cranberryCups = Math.ceil(cranberryOz / 8);
    sides.push({
      item: 'Cranberry Sauce',
      quantity: cranberryCups,
      unit: cranberryCups === 1 ? 'cup' : 'cups',
      servings: guestCount,
      prepTime: '15 min',
      notes: 'Make fresh or use canned',
    });
  }

  const rollCount = Math.ceil(guestCount * 2 * servingMultiplier);
  const glutenFreeRolls = Math.ceil(glutenFreeCount * 2 * servingMultiplier);
  if (includeRolls) {
    sides.push({
      item: 'Dinner Rolls',
      quantity: rollCount,
      unit: 'rolls',
      servings: guestCount,
      prepTime: '5 min',
      notes:
        glutenFreeCount > 0 ? `Include ${glutenFreeRolls} GF rolls` : 'Store-bought or homemade',
    });
  }

  if (includePie) {
    const pieCount = Math.ceil(guestCount / 6);
    sides.push({
      item: 'Pies',
      quantity: pieCount,
      unit: pieCount === 1 ? 'pie (9")' : 'pies (9")',
      servings: guestCount,
      prepTime: '1 hour',
      notes: 'Pumpkin, apple, and pecan are classics',
    });
  }

  const totalSideServings = sides.reduce((sum, s) => sum + s.servings, 0);

  // Dietary accommodations
  const vegetarianMains = vegetarianCount;

  const glutenFreeAccommodations: string[] = [];
  if (glutenFreeCount > 0) {
    glutenFreeAccommodations.push('Ensure gravy is made with GF flour or cornstarch');
    if (includeStuffing) {
      glutenFreeAccommodations.push('Make separate GF stuffing with GF bread');
    }
    if (includeRolls) {
      glutenFreeAccommodations.push(`Have ${glutenFreeRolls} gluten-free rolls available`);
    }
    glutenFreeAccommodations.push('Check all packaged items for hidden gluten');
  }

  // Build timeline (working backwards from dinner time)
  const timeline: { time: string; task: string; notes: string }[] = [];

  if (turkeyType === 'frozen' && thawDays > 0) {
    timeline.push({
      time: `${thawDays} days before`,
      task: 'Start thawing turkey in refrigerator',
      notes: 'Place on tray to catch drips',
    });
  }

  timeline.push({
    time: 'Day before',
    task: 'Prep vegetables, make cranberry sauce',
    notes: 'Store prepped veggies in water',
  });

  timeline.push({
    time: 'Day before',
    task: 'Make pies and casseroles',
    notes: 'Refrigerate unbaked',
  });

  // One batch after the other would leave raw and cooked birds out for over 2 hours
  const inTurns = cookingMethod === 'deep_fried' && birdCount > 1;

  // Birds go in a fryer one after the other, but roast or smoke side by side
  const cookMinutes = totalCookTime * (inTurns ? birdCount : 1);
  const startMinutes = cookMinutes + REST_MINUTES;
  const dayOf = [
    {
      minutes: startMinutes + 60,
      task: 'Remove turkey from fridge, prep for cooking',
      notes: inTurns
        ? 'Start with one bird. Take out each of the others 1 hour before its turn'
        : 'Let come to room temp for 1 hour',
    },
    {
      minutes: startMinutes,
      task: `Put turkey in ${cookingMethod === 'oven' ? 'oven' : cookingMethod === 'deep_fried' ? 'fryer' : 'smoker'}`,
      notes: `Cook at ${cookingMethod === 'oven' ? '325°F' : cookingMethod === 'deep_fried' ? '350°F oil' : '225-250°F'}${inTurns ? '. Keep each finished bird above 140°F in a warm oven until dinner' : ''}`,
    },
    {
      minutes: REST_MINUTES,
      task: 'Remove turkey, let rest. Make gravy.',
      notes: 'Tent with foil while resting',
    },
  ];

  [
    ...(birdCount > 0 ? dayOf : []),
    {
      minutes: 120,
      task: 'Start side dishes, bake casseroles',
      notes: 'Coordinate oven space',
    },
  ]
    .sort((a, b) => b.minutes - a.minutes)
    .forEach(({ minutes, task, notes }) => {
      timeline.push({ time: `${formatMinutes(minutes)} before dinner`, task, notes });
    });

  timeline.push({
    time: 'Dinner time',
    task: birdCount > 0 ? 'Carve turkey and serve' : 'Serve',
    notes: birdCount > 0 ? 'Have carving board and sharp knife ready' : 'Bring all dishes out hot',
  });

  // Tips
  const tips: string[] = [];
  if (birdCount > 0 && cookingMethod === 'deep_fried') {
    tips.push('NEVER fry a frozen turkey - it must be completely thawed and dry');
    tips.push(
      'Set up fryer outdoors, away from structures. Fry unstuffed turkeys of 12 lbs or less'
    );
  }
  if (cookingMethod === 'smoked') {
    tips.push('Do not stuff a smoked turkey. Smoke birds of 12 lbs or less');
  }
  if (birdCount > 0) {
    tips.push('Use a meat thermometer - internal temp should reach 165°F in the thickest part');
    tips.push('Let the turkey rest 20-30 minutes before carving for juicier meat');
  }

  if (guestCount > 12 && birdCount === 1) {
    tips.push('Consider two smaller turkeys instead of one large one for faster cooking');
  }

  tips.push('Prep and measure ingredients the day before to reduce stress');
  tips.push('Accept help! Assign dishes to guests when they offer');

  // Shopping list
  const shoppingList: { category: string; items: string[] }[] = [
    {
      category: 'Meat',
      items: [
        ...(birdCount > 0
          ? [`${birdCount > 1 ? `${birdCount} x ` : ''}${finalWeight} lb turkey`]
          : []),
        ...(vegetarianMains > 0 ? [`Vegetarian roast or main for ${vegetarianMains}`] : []),
      ],
    },
    {
      category: 'Produce',
      items: [
        ...(includeMashedPotatoes ? ['Potatoes'] : []),
        ...(includeSweetPotatoes ? ['Sweet potatoes'] : []),
        ...(includeGreenBeans ? ['Green beans'] : []),
        'Fresh herbs (sage, thyme, rosemary)',
        'Onions, celery, carrots',
      ],
    },
    {
      category: 'Dairy',
      items: ['Butter (2-3 lbs)', 'Heavy cream', 'Milk'],
    },
    {
      category: 'Pantry',
      items: [
        ...(includeStuffing ? ['Bread cubes or stuffing mix'] : []),
        ...(includeCranberrySauce ? ['Cranberries or canned sauce'] : []),
        'Chicken broth',
        'Flour for gravy',
      ],
    },
    {
      category: 'Bakery',
      items: [
        ...(includeRolls ? [`${rollCount} dinner rolls`] : []),
        ...(includePie ? ['Pie crusts or ingredients'] : []),
      ],
    },
  ];

  return {
    turkey,
    sides,
    totalSideServings,
    vegetarianMains,
    glutenFreeAccommodations,
    timeline,
    tips,
    shoppingList,
  };
}
