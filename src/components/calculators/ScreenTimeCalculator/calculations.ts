/**
 * Screen Time Calculator - Calculation Logic
 */

import type {
  AgeGroup,
  OpportunityCost,
  ScreenTimeCategory,
  ScreenTimeInputs,
  ScreenTimeResult,
} from './types';

/** Average daily screen time by age group (hours), without school or work */
const AGE_GROUP_AVERAGES: Readonly<Record<AgeGroup, number>> = {
  child: 4.5,
  teen: 8.0, // Common Sense Media census, 2026
  adult: 6.5,
};

/** Years the projection looks ahead */
const PROJECTION_YEARS: Readonly<Record<AgeGroup, number>> = {
  child: 70,
  teen: 63,
  adult: 50,
};

/** Hours required to complete each opportunity cost activity */
const OPPORTUNITY_HOURS = {
  book: 6,
  language: 600,
  marathon: 500,
  instrument: 1000,
  onlineCourse: 40,
  novel: 300,
} as const;

function round(value: number, decimals: number = 1): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

function buildOpportunityCosts(freeHours: number): readonly OpportunityCost[] {
  return [
    {
      activity: 'books you could read',
      count: Math.floor(freeHours / OPPORTUNITY_HOURS.book),
      icon: 'book',
    },
    {
      activity: 'languages you could learn',
      count: round(freeHours / OPPORTUNITY_HOURS.language, 1),
      icon: 'language',
    },
    {
      activity: 'marathons you could train for',
      count: round(freeHours / OPPORTUNITY_HOURS.marathon, 1),
      icon: 'marathon',
    },
    {
      activity: 'instruments you could learn',
      count: round(freeHours / OPPORTUNITY_HOURS.instrument, 1),
      icon: 'instrument',
    },
    {
      activity: 'online courses you could complete',
      count: Math.floor(freeHours / OPPORTUNITY_HOURS.onlineCourse),
      icon: 'course',
    },
    {
      activity: 'novels you could write',
      count: round(freeHours / OPPORTUNITY_HOURS.novel, 1),
      icon: 'novel',
    },
  ];
}

export function calculateScreenTime(inputs: ScreenTimeInputs): ScreenTimeResult {
  const { dailyHours, categories, ageGroup } = inputs;

  const weeklyHours = round(dailyHours * 7);
  const monthlyHours = round(dailyHours * 30.44);
  const yearlyHours = round(dailyHours * 365.25);
  const yearlyDays = round(yearlyHours / 24, 1);

  const projectionYears = PROJECTION_YEARS[ageGroup];
  const lifetimeHours = yearlyHours * projectionYears;
  const lifetimeYears = round(lifetimeHours / (365.25 * 24), 1);

  const totalCategoryHours = categories.reduce((sum, c) => sum + c.hours, 0);
  const productiveHours = categories
    .filter((c) => c.name === 'Productive')
    .reduce((sum, c) => sum + c.hours, 0);

  // The averages leave out school and work, so the user's side must too
  const leisureHours = Math.max(0, dailyHours - productiveHours);
  // Work hours are not free, so they cannot become books or languages
  const opportunityCosts = buildOpportunityCosts(round(leisureHours * 365.25));
  const average = AGE_GROUP_AVERAGES[ageGroup];
  const comparedToAverage = round(((leisureHours - average) / average) * 100);

  const productivePercent =
    totalCategoryHours > 0 ? round((productiveHours / totalCategoryHours) * 100) : 0;

  const categoryBreakdown = categories.map((c) => ({
    name: c.name,
    hours: c.hours,
    percent: totalCategoryHours > 0 ? round((c.hours / totalCategoryHours) * 100) : 0,
  }));

  return {
    weeklyHours,
    monthlyHours,
    yearlyHours,
    yearlyDays,
    lifetimeYears,
    projectionYears,
    leisureHours,
    opportunityCosts,
    comparedToAverage,
    productivePercent,
    categoryBreakdown,
  };
}

/** Sets one category, limited so that the day never has more than 24 hours. */
export function setCategoryHours(
  inputs: ScreenTimeInputs,
  index: number,
  hours: number
): ScreenTimeInputs {
  const sum = (list: readonly ScreenTimeCategory[]): number =>
    list.reduce((total, c) => total + c.hours, 0);
  const others = sum(inputs.categories.filter((_, i) => i !== index));
  const limited = Math.min(Math.max(0, hours), 24 - others);
  const categories = inputs.categories.map((c, i) => (i === index ? { ...c, hours: limited } : c));
  return { ...inputs, categories, dailyHours: round(sum(categories)) };
}

export function formatNumber(value: number): string {
  return value.toLocaleString('en-US', { maximumFractionDigits: 1 });
}

export function getAgeGroupAverage(ageGroup: AgeGroup): number {
  return AGE_GROUP_AVERAGES[ageGroup];
}
