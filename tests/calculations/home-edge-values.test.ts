/** Each number field of the home tools, set to a blank, zero or negative value in turn. */

import { describe, expect, it } from 'vitest';
import { calculateFence } from '../../src/components/calculators/FenceCalculator/calculations';
import { getDefaultInputs as fence } from '../../src/components/calculators/FenceCalculator/types';
import { calculateFlooring } from '../../src/components/calculators/FlooringCalculator/calculations';
import { getDefaultInputs as flooring } from '../../src/components/calculators/FlooringCalculator/types';
import { calculateMulch } from '../../src/components/calculators/MulchCalculator/calculations';
import { getDefaultInputs as mulch } from '../../src/components/calculators/MulchCalculator/types';
import { calculatePaint } from '../../src/components/calculators/PaintCalculator/calculations';
import { getDefaultInputs as paint } from '../../src/components/calculators/PaintCalculator/types';
import { calculateTile } from '../../src/components/calculators/TileCalculator/calculations';
import { getDefaultInputs as tile } from '../../src/components/calculators/TileCalculator/types';

const CALCULATORS: [string, object, (inputs: never) => object][] = [
  ['Fence', fence('USD'), calculateFence],
  ['Flooring', { ...flooring('USD'), closetCount: 1, stairSteps: 3 }, calculateFlooring],
  ['Mulch', mulch('USD'), calculateMulch],
  ['Paint', { ...paint('USD'), includeCeiling: true, needsPrimer: true }, calculatePaint],
  ['Tile', { ...tile('USD'), includeBacker: true }, calculateTile],
  ['Tile, custom size', { ...tile('USD'), tileSize: 'custom' }, calculateTile],
];

describe.each(CALCULATORS)('%s', (_name, defaults, calculate) => {
  const fields = Object.entries(defaults).filter(([, value]) => typeof value === 'number');

  it.each(fields.map(([field]) => field))('gives sane numbers for any %s', (field) => {
    for (const value of [0, -5, Number.NaN]) {
      const result = calculate({ ...defaults, [field]: value } as never);
      const numbers = Object.entries(result).filter(([, v]) => typeof v === 'number');

      for (const [name, number] of numbers) {
        expect(Number.isFinite(number), `${field}=${value} ${name}=${number}`).toBe(true);
        expect(number, `${field}=${value} ${name}`).toBeGreaterThanOrEqual(0);
      }
    }
  });
});

it('sells single tiles when the box size is blank', () => {
  const result = calculateTile({ ...tile('USD'), tilesPerBox: 0 });

  expect(result.boxesNeeded).toBe(result.tilesNeeded);
});

it('needs no tiles for a tile without a size', () => {
  const blank = { ...tile('USD'), tileSize: 'custom' as const, customTileWidth: 0 };

  expect(calculateTile(blank).tilesNeeded).toBe(0);
});

it('prices the measured area when the flooring box size is blank', () => {
  const result = calculateFlooring({ ...flooring('USD'), sqftPerBox: 0, pricePerSqft: 2 });

  expect(result.flooringCost).toBe(result.areaWithWaste * 2);
});
