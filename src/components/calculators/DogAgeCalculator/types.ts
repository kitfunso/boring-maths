/**
 * Dog Age Calculator - Type Definitions
 *
 * Uses modern scientific approach that accounts for breed size,
 * not the outdated "7 human years" myth.
 */

export type DogSize = 'small' | 'medium' | 'large' | 'giant';

export interface DogAgeInputs {
  dogYears: number;
  dogMonths: number;
  size: DogSize;
}

export interface DogAgeResult {
  humanYears: number;
  lifeStage: string;
  stageDescription: string;
  averageLifespan: { min: number; max: number };
  lifeProgress: number; // Percent of the middle lifespan for the size
  remainingYears: { min: number; max: number };
  healthTips: string[];
}

export const DOG_SIZES: { value: DogSize; label: string; weight: string; examples: string }[] = [
  {
    value: 'small',
    label: 'Small',
    weight: 'Under 20 lbs',
    examples: 'Chihuahua, Yorkie, Pomeranian',
  },
  {
    value: 'medium',
    label: 'Medium',
    weight: '20-50 lbs',
    examples: 'Beagle, Bulldog, Cocker Spaniel',
  },
  {
    value: 'large',
    label: 'Large',
    weight: '50-100 lbs',
    examples: 'Lab, Golden Retriever, German Shepherd',
  },
  {
    value: 'giant',
    label: 'Giant',
    weight: 'Over 100 lbs',
    examples: 'Great Dane, Mastiff, Saint Bernard',
  },
];

/** The last age in years of each stage, from the middle of the lifespan for the dog's size. */
export const LIFE_STAGES: {
  name: string;
  description: string;
  endsAt: (middleLifespan: number) => number;
}[] = [
  { name: 'Puppy', description: 'Rapid growth and development', endsAt: () => 1 },
  { name: 'Adolescent', description: 'Maturing physically and mentally', endsAt: () => 2 },
  { name: 'Adult', description: 'Prime of life, fully mature', endsAt: (m) => (m * 7) / 12 },
  // The AAHA guidelines call the last 25% of the lifespan senior
  { name: 'Mature', description: 'Middle-aged, may slow down', endsAt: (m) => m * 0.75 },
  { name: 'Senior', description: 'Elderly, needs extra care', endsAt: () => Infinity },
];

export function getDefaultInputs(): DogAgeInputs {
  return {
    dogYears: 5,
    dogMonths: 0,
    size: 'medium',
  };
}
