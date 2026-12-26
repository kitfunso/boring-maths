/**
 * Priming Sugar Calculator Types
 * Calculate carbonation sugar for bottle conditioning beer
 */

export interface PrimingSugarInputs {
  batchVolume: number;
  volumeUnit: 'gallons' | 'liters';
  beerTemp: number;
  tempUnit: 'fahrenheit' | 'celsius';
  targetCO2: number;
  sugarType: string;
  containerType: 'bottle' | 'keg';
}

export interface PrimingSugarResults {
  sugarAmount: number;
  sugarUnit: string;
  sugarPerBottle: number;
  bottleUnit: string;
  residualCO2: number;
  addedCO2: number;
  totalCO2: number;
  sugarAlternatives: { name: string; amount: number; unit: string }[];
  warnings: string[];
}

// Grams of sugar that make 1 volume of CO2 in 1 LITRE of beer, from C6H12O6 -> 2 CO2
// (180/88 x 44/22.4 = 4.0; sucrose 342/176 x 44/22.4 = 3.8): https://byo.com/?p=8722
export const SUGAR_TYPES = [
  { value: 'corn', label: 'Corn Sugar (Dextrose)', factor: 1.0, gramsPerLiterVol: 4.0 },
  { value: 'table', label: 'Table Sugar (Sucrose)', factor: 0.95, gramsPerLiterVol: 3.82 },
  { value: 'honey', label: 'Honey', factor: 0.77, gramsPerLiterVol: 5.2 },
  { value: 'dme', label: 'Dry Malt Extract', factor: 0.62, gramsPerLiterVol: 6.45 },
  { value: 'maple', label: 'Maple Syrup', factor: 0.77, gramsPerLiterVol: 5.2 },
  { value: 'brown', label: 'Brown Sugar', factor: 0.92, gramsPerLiterVol: 3.94 },
  { value: 'belgian', label: 'Belgian Candi Sugar', factor: 0.95, gramsPerLiterVol: 3.82 },
];

// CO2 volumes by beer style
export const STYLE_PRESETS = [
  { label: 'British Ales', co2: 1.5, range: '1.5-2.0' },
  { label: 'American Ales', co2: 2.4, range: '2.2-2.7' },
  { label: 'Porters & Stouts', co2: 1.8, range: '1.7-2.3' },
  { label: 'Belgian Ales', co2: 2.8, range: '2.5-3.5' },
  { label: 'German Lagers', co2: 2.5, range: '2.4-2.8' },
  { label: 'Wheat Beers', co2: 3.2, range: '3.0-4.5' },
  { label: 'Ciders', co2: 2.5, range: '2.0-3.0' },
  { label: 'Saisons', co2: 3.5, range: '3.0-4.0' },
];

// Residual CO2 lookup table (volumes CO2 by temp in F)
// Beer retains dissolved CO2 from fermentation
export const RESIDUAL_CO2_TABLE: Record<number, number> = {
  32: 1.7,
  34: 1.63,
  36: 1.56,
  38: 1.49,
  40: 1.43,
  42: 1.37,
  44: 1.31,
  46: 1.26,
  48: 1.21,
  50: 1.16,
  52: 1.11,
  54: 1.07,
  56: 1.03,
  58: 0.99,
  60: 0.95,
  62: 0.91,
  64: 0.88,
  66: 0.85,
  68: 0.82,
  70: 0.79,
  72: 0.76,
  74: 0.73,
  76: 0.7,
  78: 0.68,
  80: 0.65,
};

// The range of the table above, for each unit
export const TEMP_RANGE = { fahrenheit: [32, 80], celsius: [0, 26.7] } as const;

// Common batch sizes
export const BATCH_PRESETS = [
  { label: '1 gal', gallons: 1 },
  { label: '2.5 gal', gallons: 2.5 },
  { label: '3 gal', gallons: 3 },
  { label: '5 gal', gallons: 5 },
  { label: '5.5 gal', gallons: 5.5 },
  { label: '6 gal', gallons: 6 },
  { label: '10 gal', gallons: 10 },
];
