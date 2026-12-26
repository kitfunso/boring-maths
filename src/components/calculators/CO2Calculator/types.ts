/**
 * CO2 Injection Calculator Types
 * Calculate CO2 levels from pH and KH readings
 */

export interface CO2Inputs {
  ph: number;
  kh: number;
  tankVolume: number;
  volumeUnit: 'gallons' | 'liters';
}

export interface CO2Results {
  co2ppm: number;
  co2Level: 'low' | 'light' | 'optimal' | 'high' | 'dangerous' | 'invalid';
  suggestedBubbleRate: number;
  dropCheckerColor: string;
  adjustmentNeeded: string;
}

// CO2 limits in ppm. Practical Fishkeeping: 30 ppm is safe for most fish, never go over it
// https://www.practicalfishkeeping.co.uk/features/co2-striking-the-balance/
export const CO2_LIMITS = { low: 15, green: 20, high: 30, dangerous: 40 };

// Common tank sizes with suggested bubble rates (bubbles per second)
export const TANK_PRESETS = [
  { label: '10 gallon / 38L', gallons: 10, suggestedBPS: 1 },
  { label: '20 gallon / 75L', gallons: 20, suggestedBPS: 1.5 },
  { label: '29 gallon / 110L', gallons: 29, suggestedBPS: 2 },
  { label: '40 gallon / 150L', gallons: 40, suggestedBPS: 2.5 },
  { label: '55 gallon / 208L', gallons: 55, suggestedBPS: 3 },
  { label: '75 gallon / 284L', gallons: 75, suggestedBPS: 4 },
  { label: '125 gallon / 473L', gallons: 125, suggestedBPS: 6 },
];
