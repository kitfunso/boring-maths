/**
 * CO2 Injection Calculator Component
 * Calculate CO2 levels from pH and KH readings
 */

import { useMemo } from 'preact/hooks';
import { ResultCard, Input, ButtonGroup, Label } from '../../ui';
import ShareResults from '../../ui/ShareResults';
import type { CO2Inputs } from './types';

import { calculateCO2, calculateTargetPH, convertVolume } from './calculations';
import { useCalculatorState } from '../../../hooks/useCalculatorBase';

export function CO2Calculator() {
  const {
    inputs,
    result: results,
    setInputs,
  } = useCalculatorState<CO2Inputs, ReturnType<typeof calculateCO2>>({
    defaults: {
      ph: 6.8,
      kh: 4,
      tankVolume: 20,
      volumeUnit: 'gallons',
    },
    compute: calculateCO2,
  });

  const targetPH = useMemo(() => calculateTargetPH(inputs.kh, 30), [inputs.kh]);

  const levelColors = {
    low: 'text-blue-400',
    light: 'text-teal-400',
    optimal: 'text-green-400',
    high: 'text-yellow-400',
    dangerous: 'text-red-400',
    invalid: 'text-[var(--color-subtle)]',
  };

  const levelBgColors = {
    low: 'from-blue-500/20 to-blue-600/10 ring-blue-500/30',
    light: 'from-teal-500/20 to-teal-600/10 ring-teal-500/30',
    optimal: 'from-green-500/20 to-green-600/10 ring-green-500/30',
    high: 'from-yellow-500/20 to-yellow-600/10 ring-yellow-500/30',
    dangerous: 'from-red-500/20 to-red-600/10 ring-red-500/30',
    invalid: 'from-white/5 to-white/5 ring-white/10',
  };

  return (
    <div className="grid gap-8 md:grid-cols-2">
      {/* Inputs */}
      <div className="space-y-6">
        <div className="rounded-2xl bg-[var(--color-surface)] p-6 ring-1 ring-white/10">
          <h2 className="mb-6 text-lg font-semibold text-[var(--color-text)]">Water Parameters</h2>

          <div className="space-y-4">
            <div>
              <Label htmlFor="ph-level">pH Level (pH)</Label>
              <Input
                id="ph-level"
                type="number"
                value={inputs.ph}
                onChange={(e) =>
                  setInputs({ ...inputs, ph: parseFloat(e.currentTarget.value) || 0 })
                }
                step={0.1}
                min={5}
                max={9}
              />
            </div>

            <div>
              <Label htmlFor="carbonate-hardness-kh">Carbonate Hardness (KH) (dKH)</Label>
              <Input
                id="carbonate-hardness-kh"
                type="number"
                value={inputs.kh}
                onChange={(e) =>
                  setInputs({ ...inputs, kh: parseFloat(e.currentTarget.value) || 0 })
                }
                step={0.5}
                min={0.5}
                max={20}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-[var(--color-subtle)]">
                Volume Unit
              </label>
              <ButtonGroup
                options={[
                  { value: 'gallons', label: 'Gallons' },
                  { value: 'liters', label: 'Liters' },
                ]}
                value={inputs.volumeUnit}
                onChange={(v) =>
                  setInputs({
                    ...inputs,
                    volumeUnit: v as CO2Inputs['volumeUnit'],
                    tankVolume: convertVolume(
                      inputs.tankVolume,
                      inputs.volumeUnit,
                      v as CO2Inputs['volumeUnit']
                    ),
                  })
                }
              />
            </div>

            <div>
              <Label htmlFor="tank-volume">Tank Volume ({inputs.volumeUnit})</Label>
              <Input
                id="tank-volume"
                type="number"
                value={inputs.tankVolume}
                onChange={(e) =>
                  setInputs({ ...inputs, tankVolume: parseFloat(e.currentTarget.value) || 0 })
                }
                min={1}
                max={1000}
              />
            </div>
          </div>
        </div>

        <div className="rounded-lg bg-cyan-900/20 p-4 ring-1 ring-cyan-500/30">
          <h3 className="mb-2 font-medium text-cyan-400">pH/KH/CO2 Relationship</h3>
          <p className="text-sm text-cyan-200/80">
            CO2 dissolves in water to form carbonic acid, lowering pH.
            {inputs.kh > 0 && (
              <>
                {' '}
                With your KH of <strong>{inputs.kh} dKH</strong>, a pH of{' '}
                <strong>{targetPH}</strong> means approximately 30 ppm CO2. Do not go below that pH.
              </>
            )}
          </p>
        </div>
      </div>

      {/* Results */}
      <div className="space-y-6">
        <div
          className={`rounded-2xl bg-gradient-to-br ${levelBgColors[results.co2Level]} p-6 ring-1`}
        >
          <h2 className="mb-4 text-lg font-semibold text-[var(--color-text)]">CO2 Level</h2>
          <div className="text-center">
            <div className={`text-5xl font-bold ${levelColors[results.co2Level]}`}>
              {results.co2Level === 'invalid' ? '-' : `${results.co2ppm} ppm`}
            </div>
            <div className={`mt-2 text-lg ${levelColors[results.co2Level]}`}>
              {results.co2Level === 'invalid' && 'Enter your pH and KH'}
              {results.co2Level === 'low' && 'Low - Plants need more'}
              {results.co2Level === 'light' && 'Light - Enough for easy plants'}
              {results.co2Level === 'optimal' && 'Optimal for plant growth'}
              {results.co2Level === 'high' && 'High - Watch your fish'}
              {results.co2Level === 'dangerous' && 'DANGEROUS - Reduce now!'}
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <ResultCard label="Drop Checker Color" value={results.dropCheckerColor} />
          <ResultCard
            label="Starting Bubble Rate"
            value={`${results.suggestedBubbleRate} BPS`}
            subtitle="bubbles per second for a new setup; if yours already runs, change it in small steps"
          />
        </div>

        <div className="rounded-2xl bg-[var(--color-surface)] p-6 ring-1 ring-white/10">
          <h3 className="mb-3 text-lg font-semibold text-[var(--color-text)]">Recommendation</h3>
          <p className="text-[var(--color-subtle)]">{results.adjustmentNeeded}</p>
        </div>

        <div className="rounded-2xl bg-[var(--color-surface)] p-6 ring-1 ring-white/10">
          <h3 className="mb-4 text-lg font-semibold text-[var(--color-text)]">CO2 Reference</h3>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-blue-400">0-15 ppm</span>
              <span className="text-sm text-[var(--color-subtle)]">Low (blue drop checker)</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-teal-400">15-20 ppm</span>
              <span className="text-sm text-[var(--color-subtle)]">
                Light, enough for easy plants (blue-green)
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-green-400">20-30 ppm</span>
              <span className="text-sm text-[var(--color-subtle)]">
                Optimal (green drop checker)
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-yellow-400">30-40 ppm</span>
              <span className="text-sm text-[var(--color-subtle)]">High (yellow-green)</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-red-400">40+ ppm</span>
              <span className="text-sm text-[var(--color-subtle)]">Dangerous (yellow)</span>
            </div>
          </div>
        </div>

        <div className="rounded-lg bg-amber-900/20 p-4 ring-1 ring-amber-500/30">
          <h4 className="mb-2 font-medium text-amber-400">Important Notes</h4>
          <ul className="space-y-1 text-sm text-amber-200/80">
            <li>• Always measure pH and KH from the same water sample</li>
            <li>• This formula assumes no other acids are present in the water</li>
            <li>• Use a drop checker as a secondary CO2 indicator</li>
            <li>• Never inject CO2 at night when plants don&apos;t photosynthesize</li>
          </ul>
        </div>

        {results.co2Level !== 'invalid' && (
          <div className="flex justify-center pt-4">
            <ShareResults
              result={`CO2 Level: ${results.co2ppm} ppm (${results.co2Level}). pH: ${inputs.ph}, KH: ${inputs.kh} dKH. Starting bubble rate: ${results.suggestedBubbleRate} BPS.`}
              calculatorName="CO2 Calculator"
            />
          </div>
        )}
      </div>
    </div>
  );
}
