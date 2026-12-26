/**
 * Mash Water Calculator Types
 * Strike water and sparge calculations for all-grain brewing
 */

export interface MashWaterInputs {
  grainWeight: number;
  weightUnit: 'pounds' | 'kg';
  grainTemp: number;
  targetMashTemp: number;
  tempUnit: 'fahrenheit' | 'celsius';
  mashThickness: number; // qt/lb always; the page shows L/kg in liters mode
  equipmentLoss: number; // dead space in mash tun
  grainAbsorption: number; // gal/lb always; BYO average 0.5 qt/lb = 0.125 gal/lb = 1.04 L/kg
  boilTime: number; // minutes
  evaporationRate: number; // gal/hr or L/hr
  preboilVolume: number; // target pre-boil
  volumeUnit: 'gallons' | 'liters';
  spargeType: 'batch' | 'fly' | 'no-sparge';
  batchSpargeCount: number;
}

export interface MashWaterResults {
  strikeWaterTemp: number | null; // null until both temperatures are typed
  strikeWaterVolume: number;
  totalMashVolume: number;
  waterAbsorbedByGrain: number;
  firstRunningsVolume: number;
  spargeWaterVolume: number;
  spargeWaterPerBatch: number;
  totalWaterNeeded: number;
  postBoilVolume: number;
  mashThickness: number; // qt/lb; without a sparge the volumes set it
  tempUnit: string;
  volumeUnit: string;
}

// Common mash temperatures
export const MASH_TEMPS = [
  { label: 'Beta Rest (fermentable)', temp: 148, tempC: 64.4 },
  { label: 'Mid Range', temp: 152, tempC: 66.7 },
  { label: 'Alpha Rest (full body)', temp: 156, tempC: 68.9 },
  { label: 'Mash Out', temp: 168, tempC: 75.6 },
];

// Mash thickness presets
export const MASH_THICKNESS = [
  { label: 'Thin (1.5 qt/lb)', qtPerLb: 1.5, LPerKg: 3.1 },
  { label: 'Medium (1.25 qt/lb)', qtPerLb: 1.25, LPerKg: 2.6 },
  { label: 'Thick (1.0 qt/lb)', qtPerLb: 1.0, LPerKg: 2.1 },
  { label: 'BIAB (2.0 qt/lb)', qtPerLb: 2.0, LPerKg: 4.2 },
];

// Sparge types
export const SPARGE_TYPES = [
  { value: 'batch', label: 'Batch Sparge' },
  { value: 'fly', label: 'Fly Sparge' },
  { value: 'no-sparge', label: 'No Sparge / BIAB' },
];

// Common batch sizes
export const BATCH_SIZES = [
  { label: '1 gallon', gallons: 1 },
  { label: '2.5 gallon', gallons: 2.5 },
  { label: '5 gallon', gallons: 5 },
  { label: '5.5 gallon', gallons: 5.5 },
  { label: '10 gallon', gallons: 10 },
  { label: '15 gallon', gallons: 15 },
];
