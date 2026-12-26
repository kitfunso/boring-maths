/** Singapore CPF Retirement Sum Calculator - Preact component, live updating, no submit button. */

import { useState } from 'preact/hooks';
import { RATE_YEARS, rateYear } from '../../../lib/rateYear';
import {
  calculateCPFRetirementSum,
  getDefaultInputs,
  CPF_SUMS,
  type CPFRetirementSumInputs,
} from './calculations';
import { NumberField } from '../../ui';
import { formatSgd } from '../../../lib/formatSgd';

const formatCurrency = (value: number): string => formatSgd(value, 0);

function StatusBadge({ met }: { met: boolean }) {
  return met ? (
    <span class="text-emerald-400 text-xs font-medium">Met</span>
  ) : (
    <span class="text-[var(--color-muted)] text-xs font-medium">Not yet</span>
  );
}

export default function SingaporeCPFRetirementSum() {
  const [inputs, setInputs] = useState<CPFRetirementSumInputs>(getDefaultInputs());

  const year = rateYear();
  const sums = CPF_SUMS[year];
  const result = calculateCPFRetirementSum(inputs, year);

  const updateInput = <K extends keyof CPFRetirementSumInputs>(field: K, value: number) => {
    setInputs((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div class="calc-card">
      <div class="bg-[var(--color-night)] rounded-2xl border border-white/10 p-6 md:p-8">
        {/* Inputs */}
        <div class="space-y-6 mb-8">
          <div>
            <label
              for="currentBalance"
              class="block text-sm font-medium text-[var(--color-cream)] mb-2"
            >
              Current CPF Retirement Account balance
            </label>
            <div class="relative">
              <span class="absolute left-4 top-1/2 -translate-y-1/2 z-10 text-[var(--color-muted)]">
                S$
              </span>
              <NumberField
                id="currentBalance"
                min={0}
                step={1000}
                value={inputs.currentBalance}
                onInput={(e) =>
                  updateInput('currentBalance', Number((e.target as HTMLInputElement).value))
                }
                class="w-full pl-10 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 text-[var(--color-cream)] focus:outline-none focus:border-[var(--color-accent)] transition-colors"
              />
            </div>
            <p class="text-xs text-[var(--color-muted)] mt-2">
              Or your combined Ordinary and Special Account balance, if you have not yet turned 55.
            </p>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                for="currentAge"
                class="block text-sm font-medium text-[var(--color-cream)] mb-2"
              >
                Current age
              </label>
              <NumberField
                id="currentAge"
                min={0}
                max={100}
                step={1}
                value={inputs.currentAge}
                onInput={(e) =>
                  updateInput('currentAge', Number((e.target as HTMLInputElement).value))
                }
                class="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-[var(--color-cream)] focus:outline-none focus:border-[var(--color-accent)] transition-colors"
              />
            </div>
            <div>
              <label
                for="annualContribution"
                class="block text-sm font-medium text-[var(--color-cream)] mb-2"
              >
                Expected annual contribution
              </label>
              <div class="relative">
                <span class="absolute left-4 top-1/2 -translate-y-1/2 z-10 text-[var(--color-muted)]">
                  S$
                </span>
                <NumberField
                  id="annualContribution"
                  min={0}
                  step={500}
                  value={inputs.annualContribution}
                  onInput={(e) =>
                    updateInput('annualContribution', Number((e.target as HTMLInputElement).value))
                  }
                  class="w-full pl-10 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 text-[var(--color-cream)] focus:outline-none focus:border-[var(--color-accent)] transition-colors"
                />
              </div>
            </div>
          </div>
          <div>
            <label
              for="ordinarySharePercent"
              class="block text-sm font-medium text-[var(--color-cream)] mb-2"
            >
              Share in your Ordinary Account (%)
            </label>
            <NumberField
              id="ordinarySharePercent"
              min={0}
              max={100}
              step={5}
              value={inputs.ordinarySharePercent}
              onInput={(e) =>
                updateInput('ordinarySharePercent', Number((e.target as HTMLInputElement).value))
              }
              class="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-[var(--color-cream)] focus:outline-none focus:border-[var(--color-accent)] transition-colors"
            />
            {(inputs.ordinarySharePercent ?? 0) > 100 && (
              <p class="text-xs text-amber-400 mt-2">100% is the most. We use 100%.</p>
            )}
            <p class="text-xs text-[var(--color-muted)] mt-2">
              Used for the projection only. The Ordinary Account earns 2.5% a year, the Special
              Account 4%. New contributions are split the same way: CPF puts about 79% of them in
              the Ordinary Account up to age 35, 75% from 36 to 45, 70% from 46 to 50 and 57% from
              51 to 55. Leave MediSave out of the yearly amount: only about 78% of a CPF
              contribution goes to these two accounts up to age 35, falling to 72% from 51.
            </p>
          </div>
        </div>

        {/* Results */}
        <div class="space-y-6">
          <div class="bg-white/5 rounded-xl p-4">
            <h2 class="text-sm font-medium text-[var(--color-muted)] mb-3">
              {year} retirement sums
            </h2>
            <div class="space-y-3 text-sm">
              <div class="flex justify-between items-center">
                <span class="text-[var(--color-subtle)]">
                  Basic Retirement Sum ({formatCurrency(sums.basic)})
                </span>
                <StatusBadge met={result.meetsBRS} />
              </div>
              <div class="flex justify-between items-center">
                <span class="text-[var(--color-subtle)]">
                  Full Retirement Sum ({formatCurrency(sums.full)})
                </span>
                <StatusBadge met={result.meetsFRS} />
              </div>
              <div class="flex justify-between items-center">
                <span class="text-[var(--color-subtle)]">
                  Enhanced Retirement Sum ({formatCurrency(sums.enhanced)})
                </span>
                <StatusBadge met={result.meetsERS} />
              </div>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div class="bg-white/5 rounded-xl p-4">
              <p class="text-xs text-[var(--color-muted)]">Shortfall to Basic</p>
              <p class="text-xl font-semibold text-[var(--color-cream)] tabular-nums">
                {formatCurrency(result.shortfallToBRS)}
              </p>
            </div>
            <div class="bg-white/5 rounded-xl p-4">
              <p class="text-xs text-[var(--color-muted)]">Shortfall to Full</p>
              <p class="text-xl font-semibold text-[var(--color-cream)] tabular-nums">
                {formatCurrency(result.shortfallToFRS)}
              </p>
            </div>
            <div class="bg-white/5 rounded-xl p-4">
              <p class="text-xs text-[var(--color-muted)]">Shortfall to Enhanced</p>
              <p class="text-xl font-semibold text-[var(--color-cream)] tabular-nums">
                {formatCurrency(result.shortfallToERS)}
              </p>
            </div>
          </div>

          {result.projectedBalanceAt55 !== null ? (
            <div
              role="status"
              class="rounded-2xl p-6 border-2 border-emerald-500/30 bg-emerald-950/30 text-center"
            >
              <p class="text-sm text-[var(--color-muted)] mb-1">
                Projected balance at age 55 ({result.yearsToProjection}{' '}
                {result.yearsToProjection === 1 ? 'year' : 'years'} away)
              </p>
              <p class="text-4xl md:text-5xl font-display font-bold text-emerald-400 tabular-nums">
                {formatCurrency(result.projectedBalanceAt55)}
              </p>
              <p class="text-sm text-[var(--color-muted)] mt-2">
                Ordinary Account at 2.5% and Special Account at 4% a year, the extra 1% on the first
                S$60,000, plus your expected annual contribution
              </p>
            </div>
          ) : (
            <div class="bg-white/5 rounded-xl p-4 text-center">
              <p class="text-[var(--color-subtle)] text-sm">
                {result.currentAge === 0
                  ? 'Enter your age to see a projection to 55.'
                  : 'No projection shown: you are already at or past age 55.'}
              </p>
            </div>
          )}

          <p class="text-xs text-[var(--color-muted)]">
            {year} figures from the CPF Board, for people who turn 55 in {year}. The Basic and Full
            sums that apply to you are those of the year you turn 55 (Full Retirement Sum for{' '}
            {RATE_YEARS.map((y) => `${y}: ${formatCurrency(CPF_SUMS[y].full)}`).join('; ')}): if you
            are younger they will be higher, and if you are older yours were lower and stay fixed.
            This calculator does not output a CPF LIFE monthly payout, and it does not recommend any
            contribution level or withdrawal strategy.
          </p>
        </div>
      </div>
    </div>
  );
}
