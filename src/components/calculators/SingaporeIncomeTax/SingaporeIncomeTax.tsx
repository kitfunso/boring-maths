/** Singapore Income Tax Calculator - Preact component, live updating, no submit button. */

import { useState } from 'preact/hooks';
import { rateYear } from '../../../lib/rateYear';
import {
  calculateSingaporeIncomeTax,
  getDefaultInputs,
  type SingaporeIncomeTaxInputs,
} from './calculations';
import { NumberField } from '../../ui';
import { formatSgd } from '../../../lib/formatSgd';

const formatCurrency = (value: number): string => formatSgd(value, 0);

function formatBandLabel(from: number, to: number): string {
  if (to === Infinity) return `Above ${formatCurrency(from)}`;
  return `${formatCurrency(from)} - ${formatCurrency(to)}`;
}

export default function SingaporeIncomeTax() {
  const [inputs, setInputs] = useState<SingaporeIncomeTaxInputs>(getDefaultInputs());

  const year = rateYear();
  const result = calculateSingaporeIncomeTax(inputs);

  const updateInput = <K extends keyof SingaporeIncomeTaxInputs>(field: K, value: number) => {
    setInputs((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div class="calc-card">
      <div class="bg-[var(--color-night)] rounded-2xl border border-white/10 p-6 md:p-8">
        {/* Inputs */}
        <div class="space-y-6 mb-8">
          <div>
            <label
              for="assessableIncome"
              class="block text-sm font-medium text-[var(--color-cream)] mb-2"
            >
              Annual assessable income
            </label>
            <div class="relative">
              <span class="absolute left-4 top-1/2 -translate-y-1/2 z-10 text-[var(--color-muted)]">
                S$
              </span>
              <NumberField
                id="assessableIncome"
                min={0}
                step={1000}
                value={inputs.assessableIncome}
                onInput={(e) =>
                  updateInput('assessableIncome', Number((e.target as HTMLInputElement).value))
                }
                class="w-full pl-10 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 text-[var(--color-cream)] focus:outline-none focus:border-[var(--color-accent)] transition-colors"
              />
            </div>
          </div>
          <div>
            <label
              for="totalReliefs"
              class="block text-sm font-medium text-[var(--color-cream)] mb-2"
            >
              Total reliefs (optional)
            </label>
            <div class="relative">
              <span class="absolute left-4 top-1/2 -translate-y-1/2 z-10 text-[var(--color-muted)]">
                S$
              </span>
              <NumberField
                id="totalReliefs"
                min={0}
                step={500}
                value={inputs.totalReliefs}
                onInput={(e) =>
                  updateInput('totalReliefs', Number((e.target as HTMLInputElement).value))
                }
                class="w-full pl-10 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 text-[var(--color-cream)] focus:outline-none focus:border-[var(--color-accent)] transition-colors"
              />
            </div>
            <p class="text-xs text-[var(--color-muted)] mt-2">
              CPF relief, earned income relief and other reliefs you qualify for, subtracted from
              assessable income to give chargeable income. IRAS caps total reliefs at S$80,000 a
              year, so anything above that is ignored.
            </p>
          </div>
        </div>

        {/* Results */}
        <div class="space-y-6">
          <div
            role="status"
            class="rounded-2xl p-6 border-2 border-emerald-500/30 bg-emerald-950/30 text-center"
          >
            <p class="text-sm text-[var(--color-muted)] mb-1">Total tax payable</p>
            <p class="text-4xl md:text-5xl font-display font-bold text-emerald-400 tabular-nums">
              {formatCurrency(result.totalTax)}
            </p>
            <p class="text-sm text-[var(--color-muted)] mt-2">
              On {formatCurrency(result.chargeableIncome)} chargeable income
            </p>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div class="bg-white/5 rounded-xl p-4">
              <p class="text-xs text-[var(--color-muted)]">Effective tax rate</p>
              <p class="text-2xl font-semibold text-[var(--color-cream)] tabular-nums">
                {result.effectiveRate.toFixed(2)}%
              </p>
            </div>
            <div class="bg-white/5 rounded-xl p-4">
              <p class="text-xs text-[var(--color-muted)]">Marginal tax rate</p>
              <p class="text-2xl font-semibold text-[var(--color-cream)] tabular-nums">
                {result.marginalRate.toFixed(1)}%
              </p>
            </div>
          </div>

          <div class="bg-white/5 rounded-xl p-4">
            <h2 class="text-sm font-medium text-[var(--color-muted)] mb-3">Bracket breakdown</h2>
            <div class="space-y-2 text-sm">
              {result.brackets.map((band) => (
                <div class="flex justify-between" key={band.from}>
                  <span class="text-[var(--color-subtle)]">
                    {formatBandLabel(band.from, band.to)} ({(band.rate * 100).toFixed(1)}%)
                  </span>
                  <span class="text-[var(--color-cream)] tabular-nums">
                    {formatCurrency(band.tax)}
                  </span>
                </div>
              ))}
              {result.brackets.length === 0 && (
                <p class="text-[var(--color-subtle)]">No tax on this chargeable income.</p>
              )}
            </div>
          </div>

          <p class="text-xs text-[var(--color-muted)]">
            Estimate for Year of Assessment {year} (income earned in {year - 1}) using resident
            progressive rates. This calculator computes tax only; it does not recommend any
            financial product, relief claim or course of action.
          </p>
        </div>
      </div>
    </div>
  );
}
