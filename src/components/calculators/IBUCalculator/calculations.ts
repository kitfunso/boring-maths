/** IBU calculations using the Tinseth, Rager, and Garetz hop-utilization formulas. */

import type { IBUInputs, IBUResults, HopAddition } from './types';
import { BEER_STYLES } from './types';

export const LITERS_PER_GALLON = 3.785411784;
export const GRAMS_PER_OUNCE = 28.3495;

/** Tinseth formula: utilization = Bigness Factor (1.65 × 0.000125^(OG-1)) × Boil Time Factor ((1 - e^(-0.04×time)) / 4.15). */
function tinsethUtilization(og: number, boilTime: number): number {
  const bignessFactor = 1.65 * Math.pow(0.000125, og - 1);
  const boilTimeFactor = (1 - Math.exp(-0.04 * boilTime)) / 4.15;
  return bignessFactor * boilTimeFactor;
}

/** Rager and Garetz both divide by 1 + (OG - 1.050) / 0.2 above OG 1.050. */
const gravityFactor = (og: number): number => Math.max(1, 1 + (og - 1.05) / 0.2);

/** Rager: https://groups.google.com/g/rec.crafts.brewing/c/H03FZFrriRk */
function ragerUtilization(og: number, boilTime: number): number {
  if (boilTime <= 0) return 0;
  return (0.1811 + 0.1386 * Math.tanh((boilTime - 32.32) / 18.27)) / gravityFactor(og);
}

/** Garetz table fit by Hosom: https://jphosom.github.io/alchemyoverlord/js/ibu_garetz.js */
function garetzUtilization(og: number, boilTime: number): number {
  const base = 0.0702 + 0.1535 * Math.tanh((boilTime - 21.34) / 24.85);
  return Math.max(0, base) / gravityFactor(og);
}

function calculateAdditionIBU(
  addition: HopAddition,
  volumeGallons: number,
  og: number,
  formula: 'tinseth' | 'rager' | 'garetz'
): { ibu: number; utilization: number } {
  const weight = Math.max(0, addition.weight);
  const weightOz = addition.weightUnit === 'g' ? weight / GRAMS_PER_OUNCE : weight;

  let utilization: number;
  switch (formula) {
    case 'rager':
      utilization = ragerUtilization(og, addition.boilTime);
      break;
    case 'garetz':
      utilization = garetzUtilization(og, addition.boilTime);
      break;
    default:
      utilization = tinsethUtilization(og, addition.boilTime);
  }

  // Adjust for hop form (pellets have ~10% better utilization)
  if (addition.form === 'pellet') {
    utilization *= 1.1;
  } else if (addition.form === 'plug') {
    utilization *= 1.02;
  }

  // Formula: (alpha acid% × weight oz × utilization × 7490) / volume gallons
  let ibu =
    volumeGallons > 0
      ? ((Math.max(0, addition.alphaAcid) / 100) * weightOz * utilization * 7490) / volumeGallons
      : 0;

  // Garetz: a high hopping rate lowers the yield, 130 × (√(1 + IBU / 65) - 1)
  if (formula === 'garetz') {
    ibu = 130 * (Math.sqrt(1 + ibu / 65) - 1);
  }

  return { ibu: Math.round(ibu * 10) / 10, utilization: Math.round(utilization * 1000) / 10 };
}

function determineBeerStyle(ibu: number, og: number): string {
  const gu = (og - 1) * 1000;
  void (gu > 0 ? ibu / gu : 0); // BU:GU ratio - reserved for future use

  const matchingStyles = BEER_STYLES.filter((style) => ibu >= style.ibuMin && ibu <= style.ibuMax);

  if (matchingStyles.length > 0) {
    return `Styles with this bitterness: ${matchingStyles.map((s) => s.style).join(' / ')}`;
  }

  if (ibu < 10) return 'Very Light (Light Lager range)';
  if (ibu < 25) return 'Session (Wheat/Blonde range)';
  if (ibu < 45) return 'Moderate (Pale Ale range)';
  if (ibu < 70) return 'Hoppy (IPA range)';
  if (ibu < 100) return 'Very Hoppy (DIPA range)';
  return 'Extremely Bitter (Barleywine+)';
}

export function calculateIBU(inputs: IBUInputs): IBUResults {
  const { batchSize, batchUnit, hopAdditions, formula } = inputs;
  const originalGravity = Math.max(1, inputs.originalGravity);

  const volumeGallons = batchUnit === 'liters' ? batchSize / LITERS_PER_GALLON : batchSize;

  const ibuByAddition = hopAdditions.map((addition) => {
    const result = calculateAdditionIBU(addition, volumeGallons, originalGravity, formula);
    return {
      id: addition.id,
      ibu: result.ibu,
      utilization: result.utilization,
    };
  });

  const totalIBU = ibuByAddition.reduce((sum, a) => sum + a.ibu, 0);

  // Calculate BU:GU ratio (bitterness balance)
  const gravityUnits = (originalGravity - 1) * 1000;
  const bitteringRatio = gravityUnits > 0 ? totalIBU / gravityUnits : 0;

  const beerStyle =
    volumeGallons > 0
      ? determineBeerStyle(totalIBU, originalGravity)
      : 'Enter a batch size above 0';

  return {
    totalIBU: Math.round(totalIBU * 10) / 10,
    ibuByAddition,
    bitteringRatio: Math.round(bitteringRatio * 100) / 100,
    beerStyle,
  };
}
