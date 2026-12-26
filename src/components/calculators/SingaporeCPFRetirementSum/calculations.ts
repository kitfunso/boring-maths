/** Singapore CPF Retirement Sum Calculator. No CPF LIFE payout
 * is computed: CPF Board does not publish that formula for arbitrary balances. */

import { rateYear, type RateYear } from '../../../lib/rateYear';

export interface CpfSums {
  basic: number;
  full: number;
  enhanced: number;
  healthcare: number;
}

// CPF Board sums for people who turn 55 (healthcare: 65) in that year. ERS is 4x BRS since 1 Jan 2025.
export const CPF_SUMS: Record<RateYear, CpfSums> = {
  2026: { basic: 110200, full: 220400, enhanced: 440800, healthcare: 79000 },
  2027: { basic: 114100, full: 228200, enhanced: 456400, healthcare: 83000 },
};

export const CPF_PROJECTION_RATE = 0.04; // Special/MediSave/Retirement Account rate
export const CPF_ORDINARY_RATE = 0.025;
export const CPF_PROJECTION_AGE = 55;
// Extra interest below 55, on combined balances with a cap on the Ordinary Account part
const EXTRA_RATE = 0.01;
const EXTRA_BALANCE_CAP = 60000;
const EXTRA_ORDINARY_CAP = 20000;

export interface CPFRetirementSumInputs {
  currentBalance: number;
  currentAge: number;
  annualContribution: number;
  ordinarySharePercent?: number; // part of balance and contributions in the Ordinary Account
}

export interface CPFRetirementSumResult {
  currentBalance: number;
  currentAge: number;
  meetsBRS: boolean;
  meetsFRS: boolean;
  meetsERS: boolean;
  shortfallToBRS: number;
  shortfallToFRS: number;
  shortfallToERS: number;
  projectedBalanceAt55: number | null; // null without an age, or at 55 and older
  yearsToProjection: number;
}

export function getDefaultInputs(): CPFRetirementSumInputs {
  return {
    currentBalance: 50000,
    currentAge: 35,
    annualContribution: 8000,
    ordinarySharePercent: 75,
  };
}

// Compounds each account annually, adding the contribution at the end of each year.
function projectBalance(
  balance: number,
  years: number,
  annualContribution: number,
  ordinaryShare: number
): number {
  let ordinary = balance * ordinaryShare;
  let special = balance - ordinary;
  for (let i = 0; i < years; i++) {
    const earnsExtra = Math.min(
      EXTRA_BALANCE_CAP,
      Math.min(EXTRA_ORDINARY_CAP, ordinary) + special
    );
    // CPF Board pays the extra interest on Ordinary savings into the Special Account
    special =
      special * (1 + CPF_PROJECTION_RATE) +
      earnsExtra * EXTRA_RATE +
      annualContribution * (1 - ordinaryShare);
    ordinary = ordinary * (1 + CPF_ORDINARY_RATE) + annualContribution * ordinaryShare;
  }
  return ordinary + special;
}

export function calculateCPFRetirementSum(
  inputs: CPFRetirementSumInputs,
  year: RateYear = rateYear()
): CPFRetirementSumResult {
  const sums = CPF_SUMS[year];
  const currentBalance = Math.max(0, inputs.currentBalance || 0);
  const currentAge = Math.max(0, Math.floor(inputs.currentAge || 0));
  const annualContribution = Math.max(0, inputs.annualContribution || 0);
  const ordinaryShare = Math.min(100, Math.max(0, inputs.ordinarySharePercent || 0)) / 100;

  const round2 = (v: number) => Math.round(v * 100) / 100;

  const yearsToProjection = Math.max(0, CPF_PROJECTION_AGE - currentAge);
  const projectedBalanceAt55 =
    currentAge === 0 || currentAge >= CPF_PROJECTION_AGE
      ? null
      : round2(
          projectBalance(currentBalance, yearsToProjection, annualContribution, ordinaryShare)
        );

  return {
    currentBalance: round2(currentBalance),
    currentAge,
    meetsBRS: currentBalance >= sums.basic,
    meetsFRS: currentBalance >= sums.full,
    meetsERS: currentBalance >= sums.enhanced,
    shortfallToBRS: round2(Math.max(0, sums.basic - currentBalance)),
    shortfallToFRS: round2(Math.max(0, sums.full - currentBalance)),
    shortfallToERS: round2(Math.max(0, sums.enhanced - currentBalance)),
    projectedBalanceAt55,
    yearsToProjection,
  };
}
