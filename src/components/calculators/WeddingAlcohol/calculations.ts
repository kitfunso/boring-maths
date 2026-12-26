/**
 * Wedding Alcohol Calculator - Calculation Logic
 *
 * Pure functions for estimating alcohol quantities for weddings.
 */

import type { WeddingAlcoholInputs, WeddingAlcoholResult } from './types';
import { DRINKS_PER_HOUR, SERVINGS_PER_BOTTLE } from './types';

/**
 * Calculate alcohol quantities for a wedding
 *
 * Formula:
 * 1. Drinking guests = Total guests × Drinkers percentage
 * 2. Total drinks = Drinking guests × Hours × Drinks per hour
 * 3. Drinks by type = Total drinks × Type percentage
 * 4. Bottles = Drinks by type ÷ Servings per bottle
 *
 * @param inputs - Calculator input values
 * @returns Calculated alcohol quantities
 */
export function calculateWeddingAlcohol(inputs: WeddingAlcoholInputs): WeddingAlcoholResult {
  const { drinkersPercent, drinkingLevel, winePercent, beerPercent, liquorPercent } = inputs;
  const guestCount = Math.max(0, inputs.guestCount);
  const eventHours = Math.max(0, inputs.eventHours);

  // Scale the three shares so that they always cover all drinks, without touching the inputs
  const totalPercent = winePercent + beerPercent + liquorPercent;
  const share = (percent: number): number => (totalPercent > 0 ? percent / totalPercent : 0);

  // Calculate drinking guests
  const drinkingGuests = Math.round(guestCount * (drinkersPercent / 100));

  // Calculate drinks per guest based on drinking level
  const drinksPerHour = DRINKS_PER_HOUR[drinkingLevel];
  const drinksPerGuest = drinksPerHour * eventHours;

  // Calculate total drinks
  const totalDrinks = Math.round(drinkingGuests * drinksPerGuest);

  // Calculate drinks by type
  const wineServings = Math.round(totalDrinks * share(winePercent));
  const beerServings = Math.round(totalDrinks * share(beerPercent));
  const liquorServings = Math.round(totalDrinks * share(liquorPercent));

  // Calculate bottles needed (round up to ensure enough)
  const wineBottles = Math.ceil(wineServings / SERVINGS_PER_BOTTLE.wine);
  const beerBottles = Math.ceil(beerServings / SERVINGS_PER_BOTTLE.beer);
  const liquorBottles = Math.ceil(liquorServings / SERVINGS_PER_BOTTLE.liquor);

  return {
    wineBottles,
    beerBottles,
    liquorBottles,
    totalDrinks,
    drinksPerGuest: Math.round(drinksPerGuest * 10) / 10,
    drinkingGuests,
    breakdown: {
      wineServings,
      beerServings,
      liquorServings,
    },
  };
}

/**
 * Format a number with commas
 */
export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(value);
}
