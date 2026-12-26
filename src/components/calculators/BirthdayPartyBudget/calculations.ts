/**
 * Birthday Party Budget Calculator - Calculation Logic
 */

import type { BirthdayPartyInputs, BirthdayPartyResult, BudgetItem } from './types';

export function calculateBirthdayPartyBudget(inputs: BirthdayPartyInputs): BirthdayPartyResult {
  const {
    currency,
    childAge,
    venueType,
    partyStyle,
    cakeSize,
    includePhotographer,
    includeCharacter,
    includeBouncyHouse,
    includePinata,
  } = inputs;

  const numberOfKids = Math.max(0, inputs.numberOfKids);
  const venueCost = Math.max(0, inputs.venueCost);
  const foodPerKid = Math.max(0, inputs.foodPerKid);
  const decorationsBudget = Math.max(0, inputs.decorationsBudget);
  const entertainmentBudget = Math.max(0, inputs.entertainmentBudget);
  const goodyBagPerKid = Math.max(0, inputs.goodyBagPerKid);
  const invitationsBudget = Math.max(0, inputs.invitationsBudget);
  const perKid = (cost: number): number => (numberOfKids > 0 ? Math.round(cost / numberOfKids) : 0);

  const budgetItems: BudgetItem[] = [];

  // Venue cost
  const venueTotal = venueCost;
  if (venueTotal > 0) {
    budgetItems.push({
      category: 'Venue',
      item: venueType === 'home' ? 'Home Setup' : venueType.replace('_', ' '),
      cost: venueTotal,
      perKid: perKid(venueTotal),
      notes: venueType === 'home' ? 'No rental cost' : 'Includes basic setup',
    });
  }

  // Food costs
  const foodTotal = foodPerKid * numberOfKids;
  budgetItems.push({
    category: 'Food',
    item: 'Food & Snacks',
    cost: foodTotal,
    perKid: foodPerKid,
    notes: `${partyStyle} party menu`,
  });

  // Cake cost (estimate based on servings)
  const cakeCostPerServing = currency === 'USD' ? 4 : currency === 'GBP' ? 3 : 3.5;
  const cakeCost = Math.round(cakeSize * cakeCostPerServing);
  budgetItems.push({
    category: 'Food',
    item: 'Birthday Cake',
    cost: cakeCost,
    perKid: perKid(cakeCost),
    notes: `${cakeSize} servings`,
  });

  // Decorations
  let decorationsTotal = decorationsBudget;
  budgetItems.push({
    category: 'Decorations',
    item: 'Balloons, Banners & Decor',
    cost: decorationsTotal,
    perKid: perKid(decorationsTotal),
    notes: partyStyle === 'simple' ? 'Basic party decor' : `${partyStyle} decorations`,
  });

  // Pinata
  if (includePinata) {
    const pinataCost = currency === 'USD' ? 35 : currency === 'GBP' ? 28 : 30;
    decorationsTotal += pinataCost;
    budgetItems.push({
      category: 'Decorations',
      item: 'Pinata with Candy',
      cost: pinataCost,
      perKid: perKid(pinataCost),
      notes: 'Filled with candy and small toys',
    });
  }

  // Entertainment
  let entertainmentTotal = entertainmentBudget;
  if (entertainmentBudget > 0) {
    budgetItems.push({
      category: 'Entertainment',
      item: 'Games & Activities',
      cost: entertainmentBudget,
      perKid: perKid(entertainmentBudget),
      notes: 'Party games and prizes',
    });
  }

  // Bouncy house
  if (includeBouncyHouse) {
    const bouncyCost = currency === 'USD' ? 250 : currency === 'GBP' ? 200 : 220;
    entertainmentTotal += bouncyCost;
    budgetItems.push({
      category: 'Entertainment',
      item: 'Bouncy House Rental',
      cost: bouncyCost,
      perKid: perKid(bouncyCost),
      notes: '3-4 hour rental',
    });
  }

  // Character appearance
  if (includeCharacter) {
    const characterCost = currency === 'USD' ? 200 : currency === 'GBP' ? 160 : 175;
    entertainmentTotal += characterCost;
    budgetItems.push({
      category: 'Entertainment',
      item: 'Character Appearance',
      cost: characterCost,
      perKid: perKid(characterCost),
      notes: '1 hour appearance',
    });
  }

  // Goody bags
  const goodyBagsTotal = goodyBagPerKid * numberOfKids;
  budgetItems.push({
    category: 'Goody Bags',
    item: 'Party Favors',
    cost: goodyBagsTotal,
    perKid: goodyBagPerKid,
    notes: `${partyStyle} style favors`,
  });

  // Invitations
  let otherTotal = invitationsBudget;
  budgetItems.push({
    category: 'Other',
    item: 'Invitations',
    cost: invitationsBudget,
    perKid: perKid(invitationsBudget),
    notes: 'Paper or digital invites',
  });

  // Photographer
  if (includePhotographer) {
    const photographerCost = currency === 'USD' ? 200 : currency === 'GBP' ? 160 : 175;
    otherTotal += photographerCost;
    budgetItems.push({
      category: 'Other',
      item: 'Photographer',
      cost: photographerCost,
      perKid: perKid(photographerCost),
      notes: '2 hours of coverage',
    });
  }

  // Calculate totals
  const totalBudget =
    venueTotal +
    foodTotal +
    cakeCost +
    decorationsTotal +
    entertainmentTotal +
    goodyBagsTotal +
    otherTotal;

  const costPerChild = perKid(totalBudget);

  // Build percentage breakdown
  const percentOf = (amount: number): number =>
    totalBudget > 0 ? Math.round((amount / totalBudget) * 100) : 0;
  const percentages = [
    {
      category: 'Venue',
      amount: venueTotal,
      percent: percentOf(venueTotal),
    },
    {
      category: 'Food & Cake',
      amount: foodTotal + cakeCost,
      percent: percentOf(foodTotal + cakeCost),
    },
    {
      category: 'Decorations',
      amount: decorationsTotal,
      percent: percentOf(decorationsTotal),
    },
    {
      category: 'Entertainment',
      amount: entertainmentTotal,
      percent: percentOf(entertainmentTotal),
    },
    {
      category: 'Goody Bags',
      amount: goodyBagsTotal,
      percent: percentOf(goodyBagsTotal),
    },
    {
      category: 'Other',
      amount: otherTotal,
      percent: percentOf(otherTotal),
    },
  ].filter((p) => p.amount > 0);

  // Generate savings tips
  const savingsTips: string[] = [];

  if (venueType === 'rented_venue' || venueType === 'activity_center') {
    savingsTips.push('Host at home or a park to save on venue costs');
  }

  if (partyStyle === 'elaborate') {
    savingsTips.push('A themed party can be just as fun and costs less per child');
  }

  if (!includePinata && childAge < 10) {
    savingsTips.push('A pinata is a crowd-pleaser and cheaper than many activities');
  }

  if (includePhotographer) {
    savingsTips.push('Ask a friend to take photos instead of hiring a photographer');
  }

  if (includeCharacter) {
    savingsTips.push('Consider having a family member dress up instead of hiring');
  }

  savingsTips.push('Make digital invitations to save on printing costs');
  savingsTips.push('DIY decorations can cut costs by 50% and be more personal');
  const cheapShops =
    currency === 'USD' ? 'dollar stores' : currency === 'GBP' ? 'pound shops' : 'discount stores';
  savingsTips.push(`Buy goody bag items in bulk from ${cheapShops}`);

  // Generate suggestions based on age
  const suggestions: string[] = [];

  if (childAge <= 4) {
    suggestions.push('Keep the party short (1-1.5 hours) for young children');
    suggestions.push('Simple activities like bubbles and play-doh work well');
    suggestions.push('Have a quiet space for naps or overwhelmed kids');
  } else if (childAge <= 7) {
    suggestions.push('Structured games like musical chairs are perfect for this age');
    suggestions.push('Consider craft activities as party entertainment');
    suggestions.push('About 2 hours is the ideal party length');
  } else if (childAge <= 10) {
    suggestions.push('Activity-based parties (bowling, laser tag) are popular');
    suggestions.push('Scavenger hunts keep this age group engaged');
    suggestions.push('2-2.5 hours works well for this age group');
  } else {
    suggestions.push('Older kids prefer experiences over traditional parties');
    suggestions.push('Movie nights, escape rooms, or sports activities work well');
    suggestions.push('Consider letting them have input on the activities');
  }

  suggestions.push(`Plan for ${numberOfKids + 2} guests to account for siblings`);

  return {
    currency,
    totalBudget: Math.round(totalBudget),
    costPerChild,
    budgetItems,
    venueTotal,
    foodTotal: foodTotal + cakeCost,
    decorationsTotal,
    entertainmentTotal,
    goodyBagsTotal,
    otherTotal,
    percentages,
    savingsTips,
    suggestions,
  };
}
