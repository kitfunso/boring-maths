/**
 * Catering Calculator - Calculation Logic
 */

import { plural } from '../../../lib/plural';
import type { CateringInputs, CateringResult, FoodItem } from './types';
import {
  PROTEIN_PER_PERSON,
  TOTAL_FOOD_PER_PERSON,
  APPETIZERS_PER_HOUR,
  MAX_APPETIZERS_PER_PERSON,
  MEAT_COOKING_YIELD,
  SERVICE_WASTE,
} from './types';

const ORDER_NOTES: Record<string, string> = {
  Starch: 'Cooked weight. Account for cooking expansion',
  Vegetables: 'Fresh weight is ~25% more',
  Appetizers: 'Mix of 3-4 varieties',
  Bread: 'Include butter portions',
  Dessert: 'Mini portions allow variety',
};

/** "1 lb", "2 lbs", "42 servings". The unit is given in the plural. */
export const amount = (quantity: number, unit: string): string =>
  plural(quantity, unit.replace(/s$/, ''));

export function calculateCatering(inputs: CateringInputs): CateringResult {
  const {
    currency,
    eventDuration,
    mealType,
    serviceStyle,
    eventTime,
    vegetarianPercent,
    veganPercent,
    glutenFreePercent,
    includeAppetizers,
    includeDessert,
    includeBreads,
  } = inputs;

  const guestCount = Math.max(0, inputs.guestCount || 0);
  const isMeal = mealType !== 'appetizers_only';
  const wasteMultiplier = SERVICE_WASTE[serviceStyle];
  const foodItems: FoodItem[] = [];

  // Calculate dietary counts
  const vegetarianCount = Math.ceil((guestCount * vegetarianPercent) / 100);
  const veganCount = Math.ceil((guestCount * veganPercent) / 100);
  const glutenFreeCount = Math.ceil((guestCount * glutenFreePercent) / 100);
  const meatFreeCount = Math.min(guestCount, vegetarianCount + veganCount);
  const regularCount = guestCount - meatFreeCount;

  // Base protein and total food per person (in oz)
  const proteinOzPerPerson = PROTEIN_PER_PERSON[mealType];
  const totalFoodOzPerPerson = TOTAL_FOOD_PER_PERSON[mealType];
  const sidesOzPerPerson = totalFoodOzPerPerson - proteinOzPerPerson;

  // Calculate total protein needed (accounting for waste)
  const totalProteinOz = (isMeal ? regularCount : 0) * proteinOzPerPerson * wasteMultiplier;
  const proteinPounds = totalProteinOz / 16;

  // Sides breakdown (starch, vegetables, salad)
  const starchPercent = 0.35;
  const vegetablePercent = 0.4;
  const saladPercent = 0.25;

  const totalSidesOz = (isMeal ? guestCount : 0) * sidesOzPerPerson * wasteMultiplier;
  const starchPounds = (totalSidesOz * starchPercent) / 16;
  const vegetablePounds = (totalSidesOz * vegetablePercent) / 16;
  const saladPounds = (totalSidesOz * saladPercent) / 16;

  // Add main protein items
  if (isMeal) {
    foodItems.push({
      category: 'Protein',
      item:
        eventTime === 'breakfast'
          ? 'Breakfast Protein (eggs, sausage, bacon)'
          : 'Main Protein (chicken, beef, fish)',
      quantity: Math.ceil(proteinPounds),
      unit: 'lbs',
      servings: regularCount,
      notes: `${proteinOzPerPerson} oz per person cooked weight`,
    });

    // Meat-free protein, for vegetarian and vegan guests
    if (meatFreeCount > 0) {
      const vegProteinPounds = (meatFreeCount * proteinOzPerPerson * wasteMultiplier) / 16;
      foodItems.push({
        category: 'Protein',
        item: 'Meat-Free Protein (tofu, seitan)',
        quantity: Math.ceil(vegProteinPounds),
        unit: 'lbs',
        servings: meatFreeCount,
        notes: 'For vegetarian and vegan guests',
      });
    }

    // Starch
    foodItems.push({
      category: 'Starch',
      item: eventTime === 'breakfast' ? 'Potatoes/Hash Browns' : 'Rice/Pasta/Potatoes',
      quantity: Math.ceil(starchPounds),
      unit: 'lbs',
      servings: guestCount,
      notes: 'Cooked weight',
    });

    // Vegetables
    foodItems.push({
      category: 'Vegetables',
      item: 'Cooked Vegetables',
      quantity: Math.ceil(vegetablePounds),
      unit: 'lbs',
      servings: guestCount,
      notes: 'Mix of seasonal vegetables',
    });

    foodItems.push({
      category: 'Salad',
      item: 'Mixed Green Salad',
      quantity: Math.ceil(saladPounds),
      unit: 'lbs',
      servings: guestCount,
      notes: 'Including dressing',
    });
  }

  // Appetizers
  let appetizerServings = 0;
  if (includeAppetizers || !isMeal) {
    const appHours = isMeal ? Math.min(eventDuration, 1) : eventDuration;
    const piecesPerPerson = Math.min(APPETIZERS_PER_HOUR * appHours, MAX_APPETIZERS_PER_PERSON);
    appetizerServings = Math.ceil(guestCount * piecesPerPerson * wasteMultiplier);

    foodItems.push({
      category: 'Appetizers',
      item: 'Assorted Appetizers',
      quantity: appetizerServings,
      unit: 'pieces',
      servings: guestCount,
      notes: `${piecesPerPerson} pieces per person`,
    });
  }

  // Breads
  let breadUnits = 0;
  if (includeBreads && isMeal) {
    breadUnits = Math.ceil(guestCount * 1.5 * wasteMultiplier);
    foodItems.push({
      category: 'Bread',
      item: 'Rolls/Bread',
      quantity: breadUnits,
      unit: 'pieces',
      servings: guestCount,
      notes: '1.5 pieces per person',
    });
  }

  // Dessert
  let dessertServings = 0;
  if (includeDessert) {
    dessertServings = Math.ceil(guestCount * wasteMultiplier);
    foodItems.push({
      category: 'Dessert',
      item: 'Assorted Desserts',
      quantity: dessertServings,
      unit: 'servings',
      servings: guestCount,
      notes: '1 serving per person',
    });
  }

  // The order guide lists each food item, with the main protein as raw weight to buy
  const orderGuide = foodItems.map((food, index) =>
    isMeal && index === 0
      ? {
          item: food.item,
          quantity: `${amount(Math.ceil(proteinPounds / MEAT_COOKING_YIELD), 'lbs')} raw`,
          note: `Gives about ${amount(food.quantity, 'lbs')} cooked. Meat loses about a quarter of its weight`,
        }
      : {
          item: food.item,
          quantity: amount(food.quantity, food.unit),
          note: ORDER_NOTES[food.category] ?? food.notes,
        }
  );

  // Tips
  const tips: string[] = [];

  if (serviceStyle === 'buffet') {
    tips.push('For buffet, set up two lines if more than 75 guests');
    tips.push('Place popular items in the middle of the buffet line');
  }

  if (serviceStyle === 'plated') {
    tips.push('Plated service requires more staff but less food waste');
  }

  if (eventDuration > 3) {
    tips.push('For longer events, consider refreshing dishes halfway through');
  }

  if (vegetarianPercent + veganPercent > 20) {
    tips.push('With high dietary restrictions, consider a vegetarian main that works for everyone');
  }

  tips.push('Always confirm final guest count 48-72 hours before the event');
  tips.push(
    `These amounts already include ${Math.round((wasteMultiplier - 1) * 100)}% extra for the service style`
  );

  return {
    currency,
    foodItems,
    proteinPounds: Math.ceil(proteinPounds),
    starchPounds: Math.ceil(starchPounds),
    vegetablePounds: Math.ceil(vegetablePounds),
    saladPounds: Math.ceil(saladPounds),
    breadUnits,
    dessertServings,
    appetizerServings,
    perPersonTotal: Math.round(totalFoodOzPerPerson),
    perPersonProtein: proteinOzPerPerson,
    perPersonSides: Math.round(sidesOzPerPerson),
    orderGuide,
    dietaryCounts: {
      regular: regularCount,
      vegetarian: vegetarianCount,
      vegan: veganCount,
      glutenFree: glutenFreeCount,
    },
    tips,
  };
}
