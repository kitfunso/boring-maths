/** Mulch Calculator - Type Definitions: how much mulch a garden bed needs. */

import type { Currency } from '../../../lib/regions';
import { MULCH_TYPE_CONFIGS } from './calculations';

export type MulchType = 'wood-chips' | 'bark' | 'rubber' | 'stone' | 'straw';

/** Bag size, cubic feet. */
export type BagSize = 2 | 3;

export interface MulchCalculatorInputs {
  currency: Currency;

  /** Length, feet. */
  length: number;

  /** Width, feet. */
  width: number;

  /** Depth, inches (2-4 typical). */
  depth: number;

  mulchType: MulchType;

  pricePerCubicYard: number;

  pricePer2CuFtBag: number;

  pricePer3CuFtBag: number;

  includeDelivery: boolean;

  deliveryFee: number;
}

export interface MulchCalculatorResult {
  currency: Currency;

  areaSqFt: number;

  volumeCuFt: number;

  volumeCuYards: number;

  /** Bulk order, rounded up to the next half yard. */
  bulkCuYards: number;

  bags2CuFt: number;

  bags3CuFt: number;

  /** Weight estimate, pounds (varies by mulch type). */
  estimatedWeight: number;

  bulkCost: number;

  bags2CuFtCost: number;

  bags3CuFtCost: number;

  /** Missing when no option has a price */
  bestValue?: 'bulk' | '2cuft' | '3cuft';
  bestCost: number;

  refreshMonths: number;

  mulchTypeName: string;
}

export interface MulchTypeConfig {
  name: string;
  densityLbsPerCuFt: number;
  defaultPricePerCuYard: Record<Currency, number>;
  defaultPricePer2CuFtBag: Record<Currency, number>;
  defaultPricePer3CuFtBag: Record<Currency, number>;
  refreshMonths: number;
  description: string;
}

export function getDefaultInputs(currency: Currency = 'USD'): MulchCalculatorInputs {
  const woodChips = MULCH_TYPE_CONFIGS['wood-chips'];

  return {
    currency,
    length: 10,
    width: 4,
    depth: 3,
    mulchType: 'wood-chips',
    pricePerCubicYard: woodChips.defaultPricePerCuYard[currency],
    pricePer2CuFtBag: woodChips.defaultPricePer2CuFtBag[currency],
    pricePer3CuFtBag: woodChips.defaultPricePer3CuFtBag[currency],
    includeDelivery: false,
    deliveryFee: currency === 'USD' ? 50 : currency === 'GBP' ? 40 : 45,
  };
}

export const DEFAULT_INPUTS: MulchCalculatorInputs = getDefaultInputs('USD');
