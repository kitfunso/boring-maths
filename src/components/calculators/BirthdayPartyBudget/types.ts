/**
 * Birthday Party Budget Calculator - Type Definitions
 *
 * Calculate and plan budget for children's birthday parties.
 */

import type { Currency } from '../../../lib/regions';

export type VenueType = 'home' | 'park' | 'rented_venue' | 'activity_center';
export type PartyStyle = 'simple' | 'themed' | 'elaborate';

export interface BirthdayPartyInputs {
  currency: Currency;
  numberOfKids: number;
  childAge: number;
  venueType: VenueType;
  partyStyle: PartyStyle;

  // Budget categories
  venueCost: number;
  foodPerKid: number;
  cakeSize: number; // servings
  decorationsBudget: number;
  entertainmentBudget: number;
  goodyBagPerKid: number;
  invitationsBudget: number;

  // Options
  includePhotographer: boolean;
  includeCharacter: boolean;
  includeBouncyHouse: boolean;
  includePinata: boolean;
}

export interface BudgetItem {
  category: string;
  item: string;
  cost: number;
  perKid: number;
  notes: string;
}

export interface BirthdayPartyResult {
  currency: Currency;

  // Totals
  totalBudget: number;
  costPerChild: number;

  // Category breakdown
  budgetItems: BudgetItem[];

  // Category totals
  venueTotal: number;
  foodTotal: number;
  decorationsTotal: number;
  entertainmentTotal: number;
  goodyBagsTotal: number;
  otherTotal: number;

  // Percentage breakdown
  percentages: {
    category: string;
    percent: number;
    amount: number;
  }[];

  // Recommendations
  savingsTips: string[];
  suggestions: string[];
}

// Venue base costs by type
export const VENUE_COSTS: Record<Currency, Record<VenueType, number>> = {
  USD: {
    home: 0,
    park: 50,
    rented_venue: 300,
    activity_center: 400,
  },
  GBP: {
    home: 0,
    park: 40,
    rented_venue: 250,
    activity_center: 350,
  },
  EUR: {
    home: 0,
    park: 45,
    rented_venue: 275,
    activity_center: 375,
  },
};

// Food cost per kid by style
export const FOOD_PER_KID: Record<Currency, Record<PartyStyle, number>> = {
  USD: {
    simple: 8,
    themed: 15,
    elaborate: 25,
  },
  GBP: {
    simple: 6,
    themed: 12,
    elaborate: 20,
  },
  EUR: {
    simple: 7,
    themed: 13,
    elaborate: 22,
  },
};

// Goody bag cost per kid by style
export const GOODY_BAG_COSTS: Record<Currency, Record<PartyStyle, number>> = {
  USD: {
    simple: 5,
    themed: 10,
    elaborate: 20,
  },
  GBP: {
    simple: 4,
    themed: 8,
    elaborate: 16,
  },
  EUR: {
    simple: 4,
    themed: 9,
    elaborate: 18,
  },
};

// Decorations by style
export const DECORATION_COSTS: Record<Currency, Record<PartyStyle, number>> = {
  USD: { simple: 40, themed: 75, elaborate: 150 },
  GBP: { simple: 30, themed: 60, elaborate: 120 },
  EUR: { simple: 35, themed: 65, elaborate: 130 },
};

// Entertainment by style: a simple party runs its own games, an elaborate one hires someone
export const ENTERTAINMENT_COSTS: Record<Currency, Record<PartyStyle, number>> = {
  USD: { simple: 0, themed: 150, elaborate: 300 },
  GBP: { simple: 0, themed: 120, elaborate: 240 },
  EUR: { simple: 0, themed: 130, elaborate: 260 },
};

/** Cake servings for the kids plus about 4 adults, in the steps of the slider (8 to 40) */
export function cakeServingsFor(numberOfKids: number): number {
  return Math.min(40, Math.max(8, Math.ceil((numberOfKids + 4) / 4) * 4));
}

export function getDefaultInputs(currency: Currency = 'USD'): BirthdayPartyInputs {
  const style: PartyStyle = 'themed';

  return {
    currency,
    numberOfKids: 12,
    childAge: 7,
    venueType: 'home',
    partyStyle: style,
    venueCost: VENUE_COSTS[currency].home,
    foodPerKid: FOOD_PER_KID[currency][style],
    cakeSize: cakeServingsFor(12),
    decorationsBudget: DECORATION_COSTS[currency][style],
    entertainmentBudget: ENTERTAINMENT_COSTS[currency][style],
    goodyBagPerKid: GOODY_BAG_COSTS[currency][style],
    invitationsBudget: currency === 'USD' ? 25 : currency === 'GBP' ? 20 : 22,
    includePhotographer: false,
    includeCharacter: false,
    includeBouncyHouse: false,
    includePinata: true,
  };
}

export const DEFAULT_INPUTS: BirthdayPartyInputs = getDefaultInputs('USD');
