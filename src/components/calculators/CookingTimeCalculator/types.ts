/**
 * Cooking Time Calculator - Type Definitions
 */

import { OVEN_COOK_MINUTES } from '../HolidayDinnerCalculator/types';

export type MeatType =
  | 'beef-roast'
  | 'chicken-whole'
  | 'chicken-breast'
  | 'pork-roast'
  | 'pork-chops'
  | 'lamb-leg'
  | 'lamb-chops'
  | 'lamb-shoulder'
  | 'lamb-rack'
  | 'turkey-whole'
  | 'turkey-breast'
  | 'salmon'
  | 'ham';

export type WeightUnit = 'lbs' | 'kg';

export type CookingMethod = 'oven' | 'slow-cooker' | 'air-fryer' | 'grill';

export type Doneness = 'rare' | 'medium-rare' | 'medium' | 'medium-well' | 'well-done';

export interface CookingTimeInputs {
  readonly meatType: MeatType;
  readonly weight: number;
  readonly weightUnit: WeightUnit;
  readonly cookingMethod: CookingMethod;
  readonly doneness: Doneness;
}

export interface CookingTimeResult {
  /** Longer end of the range, when there is one */
  readonly totalMinutes: number;
  /** Shorter end, for times that do not follow the weight (slow cooker, chops, fillets) */
  readonly minMinutes?: number;
  readonly hours: number;
  readonly temperatureF: number;
  readonly temperatureC: number;
  readonly internalTempF: number;
  readonly internalTempC: number;
  /** Beef and lamb come off the heat below the final temperature */
  readonly pullsEarly: boolean;
  readonly restingMinutes: number;
  readonly minutesPerPound: number;
  /** USDA gives minutes per pound only from 2 lb up; a smaller joint needs more per pound */
  readonly isSmallJoint: boolean;
  readonly notes: readonly string[];
}

export const MEAT_TYPE_LABELS: Readonly<Record<MeatType, string>> = {
  'beef-roast': 'Beef Roast',
  'chicken-whole': 'Whole Chicken',
  'chicken-breast': 'Chicken Breast',
  'pork-roast': 'Pork Roast',
  'pork-chops': 'Pork Chops',
  'lamb-leg': 'Lamb Leg',
  'lamb-chops': 'Lamb Chops',
  'lamb-shoulder': 'Lamb Shoulder',
  'lamb-rack': 'Rack of Lamb',
  'turkey-whole': 'Whole Turkey',
  'turkey-breast': 'Turkey Breast',
  salmon: 'Salmon',
  ham: 'Ham (pre-cooked)',
};

export const METHOD_LABELS: Readonly<Record<CookingMethod, string>> = {
  oven: 'Oven',
  'slow-cooker': 'Slow Cooker',
  'air-fryer': 'Air Fryer',
  grill: 'Grill',
};

export const DONENESS_LABELS: Readonly<Record<Doneness, string>> = {
  rare: 'Rare',
  'medium-rare': 'Medium Rare',
  medium: 'Medium',
  'medium-well': 'Medium Well',
  'well-done': 'Well Done',
};

/** Meats that support doneness selection (beef and lamb). */
export const DONENESS_MEATS: readonly MeatType[] = [
  'beef-roast',
  'lamb-leg',
  'lamb-chops',
  'lamb-shoulder',
  'lamb-rack',
];

/** Methods available per meat type (some meats don't suit all methods). */
export const AVAILABLE_METHODS: Readonly<Record<MeatType, readonly CookingMethod[]>> = {
  'beef-roast': ['oven', 'slow-cooker', 'grill'],
  'chicken-whole': ['oven', 'slow-cooker', 'grill'],
  'chicken-breast': ['oven', 'air-fryer', 'grill'],
  'pork-roast': ['oven', 'slow-cooker', 'grill'],
  'pork-chops': ['oven', 'air-fryer', 'grill'],
  'lamb-leg': ['oven', 'slow-cooker', 'grill'],
  'lamb-chops': ['oven', 'air-fryer', 'grill'],
  'lamb-shoulder': ['oven', 'slow-cooker', 'grill'],
  'lamb-rack': ['oven', 'grill'],
  // A whole turkey is too large a piece to heat safely in a slow cooker
  'turkey-whole': ['oven'],
  'turkey-breast': ['oven', 'slow-cooker', 'grill'],
  salmon: ['oven', 'air-fryer', 'grill'],
  ham: ['oven', 'slow-cooker'],
};

/**
 * Cooking data: minutes per pound, oven temp (F), and internal temp (F).
 *
 * Structure: COOKING_DATA[meatType][method] = { minutesPerPound, ovenTempF, internalTempF, restingMinutes, notes }
 * For doneness meats, internalTempF is per-doneness (see DONENESS_INTERNAL_TEMPS).
 */
export interface CookingDataEntry {
  readonly minutesPerPound: number;
  /** [shortest, longest] minutes when the time does not follow the weight */
  readonly timeRange?: readonly [number, number];
  /** [up to lbs, minutes] when an official timetable replaces the rate */
  readonly timetable?: readonly (readonly [number, number])[];
  readonly ovenTempF: number;
  readonly internalTempF: number;
  readonly restingMinutes: number;
  readonly notes: readonly string[];
}

/**
 * Internal temperatures (F) by doneness for beef and lamb.
 * Based on USDA guidelines and common culinary standards.
 */
export const DONENESS_INTERNAL_TEMPS: Readonly<Record<Doneness, number>> = {
  rare: 125,
  'medium-rare': 135,
  medium: 145,
  'medium-well': 150,
  'well-done': 160,
};

/** USDA FSIS "Ham and Food Safety": hams from an inspected plant 140F, all others 165F */
const HAM_REHEAT_NOTE =
  'Reheat to 140°F in its original packing, or to 165°F for any other cooked ham.';

export const COOKING_DATA: Readonly<
  Record<MeatType, Readonly<Record<CookingMethod, CookingDataEntry>>>
> = {
  'beef-roast': {
    oven: {
      // foodsafety.gov roasting chart to 145F at 325F: rib, bone in, 23-25 min per lb
      minutesPerPound: 25,
      ovenTempF: 325,
      internalTempF: 145,
      restingMinutes: 15,
      notes: [
        'Boneless rolled, round, and rump roasts take longer: 28-35 minutes per pound.',
        'Sear all sides in a hot pan before roasting for a better crust.',
        'Let roast come to room temperature for 30-60 min before cooking.',
      ],
    },
    'slow-cooker': {
      minutesPerPound: 60,
      timeRange: [480, 600],
      ovenTempF: 0,
      internalTempF: 145,
      restingMinutes: 10,
      notes: [
        'Thaw the meat fully first. Never put frozen meat in a slow cooker.',
        'Cook on LOW 8-10 hours or HIGH about 5 hours.',
        'Add 1 cup of liquid (broth, wine, or water).',
        'No need to sear first, but it adds flavor.',
      ],
    },
    'air-fryer': {
      minutesPerPound: 20,
      ovenTempF: 360,
      internalTempF: 145,
      restingMinutes: 15,
      notes: [],
    },
    grill: {
      minutesPerPound: 18,
      ovenTempF: 350,
      internalTempF: 145,
      restingMinutes: 15,
      notes: [
        'Use indirect heat after initial sear.',
        'Maintain grill temperature at 325-375F.',
        'Use a drip pan under the roast.',
      ],
    },
  },
  'chicken-whole': {
    oven: {
      minutesPerPound: 24,
      // foodsafety.gov roasting chart at 350F: 3-4 lb 1¼-1½ h, 5-7 lb 2-2¼ h
      timetable: [
        [4, 90],
        [5, 120],
        [7, 135],
      ],
      ovenTempF: 350,
      internalTempF: 165,
      restingMinutes: 15,
      notes: [
        'Pat skin dry and season under the skin for crispy results.',
        'Tent with foil if skin browns too quickly.',
      ],
    },
    'slow-cooker': {
      minutesPerPound: 50,
      timeRange: [360, 480],
      ovenTempF: 0,
      internalTempF: 165,
      restingMinutes: 10,
      notes: [
        'Cook on LOW 6-8 hours or HIGH 4-5 hours.',
        'Thaw the bird first, and check your cooker manual for the largest size it can heat safely.',
        'Elevate chicken on vegetable bed for even cooking.',
        'Skin will not crisp; broil briefly after for crispy skin.',
      ],
    },
    'air-fryer': {
      minutesPerPound: 20,
      ovenTempF: 380,
      internalTempF: 165,
      restingMinutes: 15,
      notes: [],
    },
    grill: {
      minutesPerPound: 20,
      ovenTempF: 375,
      internalTempF: 165,
      restingMinutes: 15,
      notes: [
        'Use indirect heat with a drip pan.',
        'Maintain grill at 350-400F.',
        'Add wood chips for smoky flavor.',
      ],
    },
  },
  'chicken-breast': {
    oven: {
      minutesPerPound: 22,
      // USDA FSIS "Chicken from Farm to Table": boneless halves at 350F
      timeRange: [20, 30],
      ovenTempF: 350,
      internalTempF: 165,
      restingMinutes: 5,
      notes: [
        'Pound to even thickness for uniform cooking.',
        'Bone-in breasts take longer: 30-40 minutes.',
        'Use a meat thermometer to avoid overcooking.',
      ],
    },
    'slow-cooker': {
      minutesPerPound: 50,
      ovenTempF: 0,
      internalTempF: 165,
      restingMinutes: 5,
      notes: [],
    },
    'air-fryer': {
      minutesPerPound: 18,
      timeRange: [15, 20],
      ovenTempF: 380,
      internalTempF: 165,
      restingMinutes: 5,
      notes: [
        'Flip halfway through cooking time.',
        'Spray lightly with oil for crispier exterior.',
        'Do not overcrowd the basket.',
      ],
    },
    grill: {
      minutesPerPound: 16,
      // USDA FSIS "Chicken from Farm to Table": 6 to 8 min per side
      timeRange: [12, 16],
      ovenTempF: 400,
      internalTempF: 165,
      restingMinutes: 5,
      notes: [
        'Grill over direct medium-high heat.',
        'Oil the grates to prevent sticking.',
        '6-8 minutes per side for average breast.',
      ],
    },
  },
  'pork-roast': {
    oven: {
      minutesPerPound: 25,
      ovenTempF: 350,
      internalTempF: 145,
      restingMinutes: 15,
      notes: [
        'Score the fat cap in a crosshatch pattern.',
        'USDA recommends 145F with a 3-minute rest.',
      ],
    },
    'slow-cooker': {
      minutesPerPound: 60,
      timeRange: [480, 600],
      ovenTempF: 0,
      internalTempF: 145,
      restingMinutes: 10,
      notes: [
        'Thaw the meat fully first. Never put frozen meat in a slow cooker.',
        'Cook on LOW 8-10 hours for pull-apart tenderness.',
        'Add liquid and aromatics for flavor.',
      ],
    },
    'air-fryer': {
      minutesPerPound: 25,
      ovenTempF: 360,
      internalTempF: 145,
      restingMinutes: 15,
      notes: [],
    },
    grill: {
      minutesPerPound: 22,
      ovenTempF: 350,
      internalTempF: 145,
      restingMinutes: 15,
      notes: ['Use indirect heat after searing.', 'Baste with sauce in the last 20 minutes.'],
    },
  },
  'pork-chops': {
    oven: {
      minutesPerPound: 25,
      timeRange: [10, 15],
      ovenTempF: 400,
      internalTempF: 145,
      restingMinutes: 5,
      notes: ['Sear in a hot skillet first, then finish in oven.', 'Bone-in chops stay juicier.'],
    },
    'slow-cooker': {
      minutesPerPound: 55,
      ovenTempF: 0,
      internalTempF: 145,
      restingMinutes: 5,
      notes: [],
    },
    'air-fryer': {
      minutesPerPound: 20,
      timeRange: [10, 12],
      ovenTempF: 400,
      internalTempF: 145,
      restingMinutes: 5,
      notes: [
        'Flip halfway through.',
        'Spray basket with oil to prevent sticking.',
        'Works best with bone-in, 1-inch thick chops.',
      ],
    },
    grill: {
      minutesPerPound: 18,
      // National Pork Board, and USDA FSIS for 3/4 to 1 inch chops
      timeRange: [8, 12],
      ovenTempF: 400,
      internalTempF: 145,
      restingMinutes: 5,
      notes: [
        'Grill over direct medium-high heat.',
        '4-6 minutes per side for 1-inch chops.',
        'Brine for 30 minutes before grilling for extra moisture.',
      ],
    },
  },
  'lamb-leg': {
    oven: {
      minutesPerPound: 20,
      ovenTempF: 325,
      internalTempF: 145,
      restingMinutes: 20,
      notes: [
        'Stud with garlic slivers and fresh rosemary.',
        'Start at 450F for 15 min, then reduce to 325F.',
      ],
    },
    'slow-cooker': {
      minutesPerPound: 55,
      timeRange: [480, 600],
      ovenTempF: 0,
      internalTempF: 145,
      restingMinutes: 10,
      notes: [
        'Thaw the meat fully first. Never put frozen meat in a slow cooker.',
        'Cook on LOW 8-10 hours.',
        'Add red wine, garlic, and herbs for flavor.',
      ],
    },
    'air-fryer': {
      minutesPerPound: 20,
      ovenTempF: 360,
      internalTempF: 145,
      restingMinutes: 20,
      notes: [],
    },
    grill: {
      minutesPerPound: 18,
      ovenTempF: 350,
      internalTempF: 145,
      restingMinutes: 20,
      notes: [
        'Butterfly and flatten for even grilling.',
        'Use indirect heat for bone-in leg.',
        'Marinate overnight in lemon, garlic, and herbs.',
      ],
    },
  },
  'lamb-chops': {
    oven: {
      minutesPerPound: 18,
      timeRange: [9, 12],
      ovenTempF: 400,
      internalTempF: 145,
      restingMinutes: 5,
      notes: [
        'Sear in a very hot pan first, then finish in oven.',
        'Season simply with salt, pepper, and rosemary.',
      ],
    },
    'slow-cooker': {
      minutesPerPound: 50,
      ovenTempF: 0,
      internalTempF: 145,
      restingMinutes: 5,
      notes: [],
    },
    'air-fryer': {
      minutesPerPound: 16,
      timeRange: [12, 14],
      ovenTempF: 400,
      internalTempF: 145,
      restingMinutes: 5,
      notes: [
        'Flip halfway through.',
        'Cook in a single layer.',
        'Pat dry and season well for best sear.',
      ],
    },
    grill: {
      minutesPerPound: 14,
      // USDA FSIS "Lamb from Farm to Table": chops 1 to 1.5 inches thick
      timeRange: [7, 11],
      ovenTempF: 450,
      internalTempF: 145,
      restingMinutes: 5,
      notes: [
        'Grill over direct high heat.',
        '3-5 minutes per side for medium-rare, 1 to 1.5 inches thick.',
        'Let meat reach room temperature before grilling.',
      ],
    },
  },
  // Oven and slow-cooker times: American Lamb Board, "Lamb Time and Temperature Guide"
  // (americanlamb.com/wp-content/uploads/2023/10/Lamb-Time-and-Temperature-Guide.pdf) - shoulder
  // medium range 25-30 min/lb at the board's standard 325F roast temperature. Grill and air-fryer
  // figures follow the same bone-in-roast approach already used for lamb-leg on this page.
  'lamb-shoulder': {
    oven: {
      minutesPerPound: 28,
      ovenTempF: 325,
      internalTempF: 145,
      restingMinutes: 20,
      notes: [
        'Shoulder has more connective tissue than leg; a full rest improves tenderness.',
        'Score the fat and rub with garlic and rosemary before roasting.',
      ],
    },
    'slow-cooker': {
      minutesPerPound: 70,
      timeRange: [480, 600],
      ovenTempF: 0,
      internalTempF: 145,
      restingMinutes: 10,
      notes: [
        'Thaw the meat fully first. Never put frozen meat in a slow cooker.',
        'Cook on LOW 8-10 hours for the most tender, pull-apart result.',
        'Shoulder is the classic slow cooker lamb cut thanks to its fat and connective tissue.',
      ],
    },
    'air-fryer': {
      minutesPerPound: 20,
      ovenTempF: 360,
      internalTempF: 145,
      restingMinutes: 20,
      notes: [],
    },
    grill: {
      minutesPerPound: 18,
      ovenTempF: 350,
      internalTempF: 145,
      restingMinutes: 20,
      notes: [
        'Use indirect heat for a bone-in shoulder roast.',
        'Cover loosely with foil if the outside browns before the centre is done.',
      ],
    },
  },
  // American Lamb Board (see source above) lists rack of lamb roast/grill at 9-12 min/lb to
  // 145F med-rare. minutesPerPound here is the MEDIUM baseline (doneness multiplier 1.0), so 12
  // gives round(12 * 0.85) = 10 min/lb med-rare, inside the board's 9-12 range.
  // Oven/grill are the board's stated methods; slow-cooker and air-fryer are not surfaced in the
  // UI (see AVAILABLE_METHODS) but are filled in here to satisfy the shared data shape.
  'lamb-rack': {
    oven: {
      minutesPerPound: 12,
      ovenTempF: 400,
      internalTempF: 145,
      restingMinutes: 5,
      notes: [
        'French the bones for a cleaner presentation and easier carving.',
        'Sear the fat cap in a hot pan before roasting for extra flavour.',
      ],
    },
    'slow-cooker': {
      minutesPerPound: 50,
      ovenTempF: 0,
      internalTempF: 145,
      restingMinutes: 5,
      notes: [],
    },
    'air-fryer': {
      minutesPerPound: 11,
      ovenTempF: 400,
      internalTempF: 145,
      restingMinutes: 5,
      notes: [],
    },
    grill: {
      minutesPerPound: 12,
      ovenTempF: 450,
      internalTempF: 145,
      restingMinutes: 5,
      notes: [
        'Grill over direct high heat, bone side down first.',
        'Turn it often and go by the thermometer: a whole rack needs longer than single chops.',
      ],
    },
  },
  'turkey-whole': {
    oven: {
      minutesPerPound: 15,
      timetable: OVEN_COOK_MINUTES,
      ovenTempF: 325,
      internalTempF: 165,
      restingMinutes: 30,
      notes: [
        'Tent breast with foil if it browns too quickly.',
        'Stuff cavity with aromatics (not stuffing) for even cooking.',
        'Allow 1 lb per person when planning.',
      ],
    },
    'slow-cooker': {
      minutesPerPound: 45,
      ovenTempF: 0,
      internalTempF: 165,
      restingMinutes: 15,
      notes: [
        'Only fits turkeys up to ~6-7 lbs in most slow cookers.',
        'Cook on LOW. Does not produce crispy skin.',
      ],
    },
    'air-fryer': {
      minutesPerPound: 15,
      ovenTempF: 350,
      internalTempF: 165,
      restingMinutes: 30,
      notes: [],
    },
    grill: {
      minutesPerPound: 15,
      ovenTempF: 325,
      internalTempF: 165,
      restingMinutes: 30,
      notes: [],
    },
  },
  'turkey-breast': {
    oven: {
      minutesPerPound: 20,
      ovenTempF: 350,
      internalTempF: 165,
      restingMinutes: 15,
      notes: ['Brine overnight for maximum juiciness.', 'Place breast side up on a rack.'],
    },
    'slow-cooker': {
      minutesPerPound: 50,
      timeRange: [300, 480],
      ovenTempF: 0,
      internalTempF: 165,
      restingMinutes: 10,
      notes: [
        'Thaw the meat fully first. Never put frozen meat in a slow cooker.',
        'Cook on LOW 5-8 hours.',
        'Add a splash of broth to prevent drying.',
      ],
    },
    'air-fryer': {
      minutesPerPound: 20,
      ovenTempF: 350,
      internalTempF: 165,
      restingMinutes: 15,
      notes: [],
    },
    grill: {
      minutesPerPound: 18,
      ovenTempF: 350,
      internalTempF: 165,
      restingMinutes: 15,
      notes: ['Use indirect heat.', 'Maintain grill at 325-375F.'],
    },
  },
  salmon: {
    oven: {
      minutesPerPound: 20,
      // 10 minutes per inch at 450F (Clemson Extension), a little longer at 400F
      timeRange: [10, 15],
      ovenTempF: 400,
      internalTempF: 145,
      restingMinutes: 3,
      notes: [
        'Skin side down on a parchment-lined sheet.',
        'Cook until flesh flakes easily with a fork.',
      ],
    },
    'slow-cooker': {
      minutesPerPound: 35,
      ovenTempF: 0,
      internalTempF: 145,
      restingMinutes: 3,
      notes: [],
    },
    'air-fryer': {
      minutesPerPound: 14,
      timeRange: [8, 10],
      ovenTempF: 390,
      internalTempF: 145,
      restingMinutes: 3,
      notes: [
        'Skin side down.',
        'No need to flip.',
        'Pat dry and season before cooking.',
        'Check early; salmon cooks fast in an air fryer.',
      ],
    },
    grill: {
      minutesPerPound: 12,
      timeRange: [10, 12],
      ovenTempF: 400,
      internalTempF: 145,
      restingMinutes: 3,
      notes: [
        'Skin side down first over medium-high heat.',
        'Use a cedar plank for smoky flavor.',
        '5-6 minutes per side for 1-inch fillets.',
      ],
    },
  },
  ham: {
    oven: {
      // USDA FSIS ham chart at 325F: whole 15-18, half 18-24, spiral cut 10-18 min per lb
      minutesPerPound: 18,
      ovenTempF: 325,
      internalTempF: 140,
      restingMinutes: 15,
      notes: [
        HAM_REHEAT_NOTE,
        'Allow up to 24 minutes per pound for a half ham with the bone in.',
        'Score the surface and apply glaze in the last 30 minutes.',
        'Cover with foil to prevent drying.',
      ],
    },
    'slow-cooker': {
      minutesPerPound: 40,
      timeRange: [240, 360],
      ovenTempF: 0,
      internalTempF: 140,
      restingMinutes: 10,
      notes: [
        'Thaw the meat fully first. Never put frozen meat in a slow cooker.',
        'Cook on LOW 4-6 hours.',
        HAM_REHEAT_NOTE,
        'Add pineapple, brown sugar, or glaze.',
        'Great for freeing up the oven on holidays.',
      ],
    },
    'air-fryer': {
      minutesPerPound: 15,
      ovenTempF: 320,
      internalTempF: 140,
      restingMinutes: 15,
      notes: [],
    },
    grill: {
      minutesPerPound: 15,
      ovenTempF: 325,
      internalTempF: 140,
      restingMinutes: 15,
      notes: [],
    },
  },
};

export function getDefaultInputs(): CookingTimeInputs {
  return {
    meatType: 'chicken-whole',
    weight: 5,
    weightUnit: 'lbs',
    cookingMethod: 'oven',
    doneness: 'medium',
  };
}
