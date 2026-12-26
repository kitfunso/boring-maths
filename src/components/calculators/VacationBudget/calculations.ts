/**
 * Vacation Budget Planner - Calculation Logic
 */

import type { VacationBudgetInputs, VacationBudgetResult, BudgetCategory } from './types';
import { ASSUMED_MONTHLY_INCOME } from './types';
import { nonNegative } from '../../../lib/nonNegative';
import { plural } from '../../../lib/plural';

/** Middle of the 4-8% range from the Iowa Insurance Division (iid.iowa.gov, June 2025). */
const US_INSURANCE_SHARE = 0.06;

export function calculateVacationBudget(inputs: VacationBudgetInputs): VacationBudgetResult {
  const {
    currency,
    travelStyle,
    flightCost,
    needsCarRental,
    carRentalPerDay,
    accommodationPerNight,
    mealsPerDay,
    activitiesPerDay,
    localTransportPerDay,
    travelInsurance,
    souvenirBudget,
  } = nonNegative(inputs);
  const travelers = Math.max(1, inputs.travelers);
  const nights = Math.max(1, inputs.nights);

  const categories: BudgetCategory[] = [];
  const days = nights + 1; // travel days

  // 1. Flights/Transportation to destination
  const flightsTotal = flightCost * travelers;
  categories.push({
    category: 'Flights/Transportation',
    amount: Math.round(flightsTotal),
    perPerson: Math.round(flightCost),
    perDay: Math.round(flightsTotal / days),
    notes: `Round-trip for ${plural(travelers, 'traveler')}`,
  });

  // 2. Car Rental
  let carRentalTotal = 0;
  if (needsCarRental) {
    carRentalTotal = carRentalPerDay * days;
    categories.push({
      category: 'Car Rental',
      amount: Math.round(carRentalTotal),
      perPerson: Math.round(carRentalTotal / travelers),
      perDay: Math.round(carRentalTotal / days),
      notes: `${days} days, fuel not included`,
    });
  }

  // 3. Accommodation
  const accommodationTotal = accommodationPerNight * nights;
  categories.push({
    category: 'Accommodation',
    amount: Math.round(accommodationTotal),
    perPerson: Math.round(accommodationTotal / travelers),
    perDay: Math.round(accommodationTotal / nights),
    notes: `${plural(nights, 'night')}, ${travelStyle} level`,
  });

  // 4. Food & Dining
  const foodTotal = mealsPerDay * travelers * days;
  categories.push({
    category: 'Food & Dining',
    amount: Math.round(foodTotal),
    perPerson: Math.round(foodTotal / travelers),
    perDay: Math.round(foodTotal / days),
    notes: `Breakfast, lunch, dinner + snacks`,
  });

  // 5. Activities & Entertainment
  const activitiesTotal = activitiesPerDay * travelers * days;
  categories.push({
    category: 'Activities & Entertainment',
    amount: Math.round(activitiesTotal),
    perPerson: Math.round(activitiesTotal / travelers),
    perDay: Math.round(activitiesTotal / days),
    notes: `Tours, attractions, excursions`,
  });

  // 6. Local Transportation
  let localTransportTotal = 0;
  if (!needsCarRental) {
    localTransportTotal = localTransportPerDay * travelers * days;
    categories.push({
      category: 'Local Transportation',
      amount: Math.round(localTransportTotal),
      perPerson: Math.round(localTransportTotal / travelers),
      perDay: Math.round(localTransportTotal / days),
      notes: `Taxis, public transit, rideshare`,
    });
  }

  // 7. Travel Insurance
  const costBeforeInsurance =
    flightsTotal +
    carRentalTotal +
    accommodationTotal +
    foodTotal +
    activitiesTotal +
    localTransportTotal +
    souvenirBudget;
  let insuranceTotal = 0;
  if (travelInsurance) {
    // US policies are priced on the trip cost; UK and euro area policies per person and length
    insuranceTotal =
      currency === 'USD'
        ? costBeforeInsurance * US_INSURANCE_SHARE
        : (currency === 'GBP' ? 50 : 60) * travelers * (nights / 7);
    categories.push({
      category: 'Travel Insurance',
      amount: Math.round(insuranceTotal),
      perPerson: Math.round(insuranceTotal / travelers),
      perDay: Math.round(insuranceTotal / days),
      notes:
        currency === 'USD'
          ? 'Estimated at 6% of the trip cost'
          : 'Estimated at a flat price per person per week',
    });
  }

  // 8. Souvenirs & Shopping
  categories.push({
    category: 'Souvenirs & Shopping',
    amount: Math.round(souvenirBudget),
    perPerson: Math.round(souvenirBudget / travelers),
    perDay: Math.round(souvenirBudget / days),
    notes: `Gifts, mementos, shopping`,
  });

  // 9. Contingency (10%)
  const subtotal = costBeforeInsurance + insuranceTotal;
  const contingency = subtotal * 0.1;
  categories.push({
    category: 'Contingency Fund',
    amount: Math.round(contingency),
    perPerson: Math.round(contingency / travelers),
    perDay: Math.round(contingency / days),
    notes: `10% buffer for unexpected expenses`,
  });

  // Calculate totals
  const totalBudget = subtotal + contingency;
  const perPerson = totalBudget / travelers;
  const perDay = totalBudget / days;
  const perPersonPerDay = perPerson / days;

  // Category totals
  const transportationTotal = flightsTotal + carRentalTotal + localTransportTotal;
  const otherTotal = insuranceTotal + souvenirBudget + contingency;

  const monthlySavingsRate = ASSUMED_MONTHLY_INCOME[currency] * 0.1;
  const monthsToSave = totalBudget / monthlySavingsRate;
  const weeksToSave = Math.ceil(monthsToSave * 4.33);

  // Generate tips
  const savingsTips: string[] = [];

  if (travelStyle === 'luxury') {
    savingsTips.push('Switching to moderate style could save 40-50%');
  }
  if (nights >= 7) {
    savingsTips.push('Consider vacation rentals with kitchens to save on meals');
  }
  if (needsCarRental) {
    savingsTips.push('Compare rental prices across companies - prices vary significantly');
  }
  savingsTips.push('Book flights 1-3 months ahead for domestic, 2-8 for international');
  savingsTips.push('Travel during shoulder season for lower prices and fewer crowds');
  if (travelInsurance && nights < 5) {
    savingsTips.push('For short trips, credit card travel insurance may suffice');
  }

  return {
    currency,
    totalBudget: Math.round(totalBudget),
    perPerson: Math.round(perPerson),
    perDay: Math.round(perDay),
    perPersonPerDay: Math.round(perPersonPerDay),
    categories,
    transportationTotal: Math.round(transportationTotal),
    accommodationTotal: Math.round(accommodationTotal),
    foodTotal: Math.round(foodTotal),
    activitiesTotal: Math.round(activitiesTotal),
    otherTotal: Math.round(otherTotal),
    weeksToSave,
    monthlyTarget: Math.round(totalBudget / Math.max(1, monthsToSave)),
    savingsTips,
  };
}
