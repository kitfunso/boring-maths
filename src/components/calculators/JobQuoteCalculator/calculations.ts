/**
 * Job Quote Calculator - Calculation Logic
 *
 * Pure functions for computing job quotes.
 */

import type { JobQuoteInputs, JobQuoteResult } from './types';
import { formatCurrency as regionFormatCurrency, type Currency } from '../../../lib/regions';

const toPence = (value: number): number => Math.round(value * 100) / 100;

export function calculateJobQuote(inputs: JobQuoteInputs): JobQuoteResult {
  const { currency, materials, labourHours, hourlyRate, markupPercent, vatRate, travelFee } =
    inputs;

  const materialsSubtotal = toPence(
    materials.reduce((sum, item) => sum + Math.max(0, item.cost), 0)
  );
  const labourSubtotal = toPence(Math.max(0, labourHours) * Math.max(0, hourlyRate));

  // Markup applied to the entire base cost
  const baseCost = materialsSubtotal + labourSubtotal + Math.max(0, travelFee);
  const markupAmount = toPence(baseCost * (Math.max(0, markupPercent) / 100));

  // Each line is rounded before the next, so the lines on the quote add up to its total.
  const subtotalBeforeVAT = toPence(baseCost + markupAmount);
  const vatAmount = toPence(subtotalBeforeVAT * (Math.max(0, vatRate) / 100));
  const totalQuote = toPence(subtotalBeforeVAT + vatAmount);

  // Markup as a share of the subtotal; labour and travel are taken as costs
  const profitMarginPercent = subtotalBeforeVAT > 0 ? (markupAmount / subtotalBeforeVAT) * 100 : 0;

  return {
    currency,
    materialsSubtotal,
    labourSubtotal,
    markupAmount,
    subtotalBeforeVAT,
    vatAmount,
    totalQuote,
    profitMarginPercent: Math.round(profitMarginPercent * 10) / 10,
  };
}

export function formatCurrency(value: number, currency: Currency = 'USD', decimals = 2): string {
  return regionFormatCurrency(value, currency, decimals);
}
