/**
 * Yeast Pitch Rate Calculator Calculations
 * Based on industry-standard pitching rate formulas
 */

import type { YeastPitchRateInputs, YeastPitchRateResults } from './types';
import { PITCH_RATES, YEAST_FORMATS, STARTER_EXTRACT_G_PER_L, STARTER_GROWTH } from './types';

/**
 * Convert SG to degrees Plato
 * Formula: °P = -616.868 + 1111.14 × SG - 630.272 × SG² + 135.997 × SG³
 */
function sgToPlato(sg: number): number {
  return -616.868 + 1111.14 * sg - 630.272 * sg * sg + 135.997 * sg * sg * sg;
}

/**
 * Calculate yeast viability based on age
 * Liquid yeast loses ~21% viability per month
 * Dry yeast is very stable
 */
function calculateViability(format: string, ageDays: number): number {
  const yeastType = YEAST_FORMATS.find((f) => f.value === format);
  if (!yeastType) return 0;

  // Cap age at max
  const effectiveAge = Math.min(ageDays, yeastType.maxAge);

  // Calculate viability loss
  const viabilityLoss = effectiveAge * yeastType.viabilityRate;
  const viability = Math.max(0, 100 - viabilityLoss);

  return viability;
}

/**
 * Total cells after a starter (Braukaiser): growth follows the extract in the starter and
 * slows when more than 1.4 billion cells share each gram; above 3.5 billion there is none
 */
function calculateStarterGrowth(
  initialCells: number,
  starterLiters: number,
  starterType: 'simple' | 'stir-plate' | 'shaken'
): number {
  if (initialCells <= 0) return 0;

  const extractGrams = starterLiters * STARTER_EXTRACT_G_PER_L;
  const cellsPerGram = initialCells / extractGrams;
  if (cellsPerGram > 3.5) return initialCells;

  // The crowding limit was measured on a stir plate; no other method grows more than that
  const growthPerGram = Math.min(
    STARTER_GROWTH[starterType].cellsPerGram,
    Math.max(0, 2.33 - 0.67 * cellsPerGram)
  );

  return initialCells + extractGrams * growthPerGram;
}

/**
 * Calculate yeast pitch rate and requirements
 */
export function calculateYeastPitchRate(inputs: YeastPitchRateInputs): YeastPitchRateResults {
  // Convert volume to liters
  let volumeL = Math.max(0, inputs.batchVolume);
  if (inputs.volumeUnit === 'gallons') {
    volumeL *= 3.78541;
  }

  // Convert to mL for calculations
  const volumeML = volumeL * 1000;

  // Get degrees Plato
  const plato = Math.max(0, sgToPlato(inputs.originalGravity));

  // Get target pitch rate (million cells / mL / °P)
  const rates = PITCH_RATES[inputs.beerType];
  const targetRate = inputs.originalGravity > 1.075 ? rates.high : rates.standard;

  // Calculate cells needed (in billions)
  // Formula: cells (millions) = pitch_rate × volume (mL) × °Plato
  const cellsNeededMillions = targetRate * volumeML * plato;
  const cellsNeeded = cellsNeededMillions / 1000; // convert to billions

  // Calculate viability
  const viability = calculateViability(inputs.yeastFormat, inputs.yeastAge);

  // Calculate available cells from packages
  const yeastType = YEAST_FORMATS.find((f) => f.value === inputs.yeastFormat);
  const cellsPerPackage = inputs.cellsPerPackage || yeastType?.cellsPerPackage || 100;
  const viableCellsPerPackage = cellsPerPackage * (viability / 100);
  const cellsFromPackages = viableCellsPerPackage * Math.max(0, inputs.packagesAvailable);

  // Calculate starter contribution if applicable
  let starterCellsProduced = 0;
  let totalCellsWithStarter = cellsFromPackages;

  if (inputs.useStarter && inputs.starterVolume > 0) {
    totalCellsWithStarter = calculateStarterGrowth(
      cellsFromPackages,
      inputs.starterVolume,
      inputs.starterType
    );
    starterCellsProduced = totalCellsWithStarter - cellsFromPackages;
  }

  // Calculate actual pitch rate achieved
  const actualPitchRate = cellsNeeded > 0 ? (totalCellsWithStarter * 1000) / volumeML / plato : 0;

  // Check if adequate
  const isPitchRateAdequate = cellsNeeded > 0 && totalCellsWithStarter >= cellsNeeded * 0.9; // 90% is acceptable
  const underpitchPercent =
    totalCellsWithStarter < cellsNeeded
      ? ((cellsNeeded - totalCellsWithStarter) / cellsNeeded) * 100
      : 0;

  // Calculate packages needed (without starter)
  const packagesNeeded =
    viableCellsPerPackage > 0 ? Math.ceil(cellsNeeded / viableCellsPerPackage) : 0;

  // Generate recommendations
  const recommendations: string[] = [];
  const warnings: string[] = [];

  if (cellsNeeded === 0) {
    warnings.push('Enter a batch volume above 0');
  }

  // Dead cells do not grow, so no starter advice can help
  const isDead = viability === 0;
  if (isDead) {
    warnings.push('No live cells left. Use fresh yeast.');
  }

  if (underpitchPercent > 0 && !isDead) {
    if (underpitchPercent > 50) {
      warnings.push(`Severely underpitched by ${Math.round(underpitchPercent)}%`);
      recommendations.push('Consider making a larger starter or using more yeast packages');
    } else if (underpitchPercent > 20) {
      warnings.push(`Underpitched by ${Math.round(underpitchPercent)}%`);
      recommendations.push(
        inputs.useStarter
          ? 'Use a larger starter or more packages'
          : 'A starter is recommended to reach target pitch rate'
      );
    } else {
      recommendations.push(
        `Slightly under target (${Math.round(underpitchPercent)}%)${inputs.beerType === 'ale' ? ' - acceptable for most ales' : ''}`
      );
    }
  }

  if (inputs.yeastFormat === 'liquid' && inputs.yeastAge > 30 && !inputs.useStarter && !isDead) {
    recommendations.push('Liquid yeast over 30 days old benefits from a starter');
  }

  if (inputs.beerType === 'lager' && !inputs.useStarter && !isDead) {
    recommendations.push('Lagers typically require a starter or multiple packages');
  }

  if (inputs.originalGravity > 1.075 && !inputs.useStarter && !isDead) {
    recommendations.push('High gravity beers need more yeast - consider a starter');
  }

  if (viability < 50 && !isDead) {
    warnings.push(
      `Low yeast viability${inputs.useStarter ? '' : ' - starter strongly recommended'}`
    );
  }

  if (inputs.useStarter && inputs.starterVolume < 1 && !isDead) {
    recommendations.push('Larger starters (1-2L) produce more cells');
  }

  if (inputs.yeastFormat === 'dry') {
    recommendations.push('Rehydrate dry yeast in warm water (95-105°F) before pitching');
  }

  if (isPitchRateAdequate && recommendations.length === 0) {
    recommendations.push('Pitch rate is adequate for healthy fermentation');
  }

  return {
    cellsNeeded: Math.round(cellsNeeded),
    cellsAvailable: Math.round(totalCellsWithStarter),
    viability: Math.round(viability),
    packagesNeeded,
    pitchRate: Math.round(actualPitchRate * 100) / 100,
    targetPitchRate: targetRate,
    starterCellsProduced: Math.round(starterCellsProduced),
    totalCellsWithStarter: Math.round(totalCellsWithStarter),
    isPitchRateAdequate,
    underpitchPercent: Math.round(underpitchPercent),
    recommendations,
    warnings,
  };
}

/**
 * Format cell count for display
 */
export function formatCells(billions: number): string {
  if (billions >= 1000) {
    return `${(billions / 1000).toFixed(1)} trillion`;
  }
  return `${billions} billion`;
}
