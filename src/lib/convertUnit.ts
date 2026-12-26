import { LITRES_PER_US_GALLON } from './fuelUnits';

/** Size of each unit in litres, grams or cm. The names are the unit names of the tools. */
const SIZE = {
  gallons: LITRES_PER_US_GALLON,
  liters: 1,
  flOz: LITRES_PER_US_GALLON / 128,
  ml: 0.001,
  pounds: 453.59237,
  kg: 1000,
  ounces: 28.349523125,
  oz: 28.349523125,
  grams: 1,
  g: 1,
  in: 2.54,
  cm: 1,
} as const;

const round = (value: number, digits: number): number => Number(value.toFixed(digits));

/** The same amount in the new unit, for a unit button: a typed 5 gal must not become 5 L. */
export function convertUnit(value: number, from: keyof typeof SIZE, to: keyof typeof SIZE): number {
  return from === to ? value : round((value * SIZE[from]) / SIZE[to], 3);
}

type TempUnit = 'fahrenheit' | 'celsius';

export function convertTemp(value: number, from: TempUnit, to: TempUnit): number {
  if (from === to) return value;
  return to === 'celsius' ? round(((value - 32) * 5) / 9, 2) : round((value * 9) / 5 + 32, 1);
}
