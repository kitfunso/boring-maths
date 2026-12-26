/**
 * Water Change Calculator Component
 * Calculate dilution and parameter adjustment for aquariums
 */
import { Alert, ResultCard, Input, Select, ButtonGroup, Slider, Label } from '../../ui';
import ShareResults from '../../ui/ShareResults';
import type { WaterChangeInputs } from './types';
import { PARAMETER_PRESETS, CHANGE_PRESETS, TANK_PRESETS, FREQUENCY_OPTIONS } from './types';
import { calculateWaterChange, formatParameter } from './calculations';
import { useCalculatorState } from '../../../hooks/useCalculatorBase';
import { tidyNumber } from '../../../lib/tidyNumber';

const LITERS_PER_GALLON = 3.78541;

export function WaterChangeCalculator() {
  const {
    inputs,
    result: results,
    setInputs,
  } = useCalculatorState<WaterChangeInputs, ReturnType<typeof calculateWaterChange>>({
    defaults: {
      tankVolume: 55,
      volumeUnit: 'gallons',
      changePercent: 25,
      currentParameter: 40,
      targetParameter: 20,
      parameterType: 'nitrate',
      newWaterParameter: 0,
      changeFrequency: 'weekly',
    },
    compute: calculateWaterChange,
  });

  const selectedPreset = PARAMETER_PRESETS.find((p) => p.value === inputs.parameterType);
  const unitText = selectedPreset?.unit ? ` (${selectedPreset.unit})` : '';

  const hasVolume = inputs.tankVolume > 0;
  const levelText =
    inputs.currentParameter === null
      ? ''
      : ` ${formatParameter(inputs.currentParameter, inputs.parameterType)} -> ${formatParameter(results.parameterAfterChange, inputs.parameterType)} (${Math.abs(results.reductionPercent)}% ${results.reductionPercent < 0 ? 'increase' : 'reduction'}).`;

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      {/* Inputs */}
      <div className="space-y-6">
        <div className="rounded-2xl bg-[var(--color-surface)] p-6 ring-1 ring-white/10">
          <h2 className="mb-6 text-lg font-semibold text-[var(--color-text)]">Tank Setup</h2>

          <div className="space-y-4">
            <div>
              <Label htmlFor="tank-volume">
                Tank Volume ({inputs.volumeUnit === 'gallons' ? 'gal' : 'L'})
              </Label>
              <Input
                id="tank-volume"
                type="number"
                value={inputs.tankVolume}
                onChange={(e) =>
                  setInputs({
                    ...inputs,
                    tankVolume: Math.max(0, parseFloat(e.currentTarget.value) || 0),
                  })
                }
                min={1}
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
                onChange={(v) => {
                  if (v === inputs.volumeUnit) return;
                  const factor = v === 'liters' ? LITERS_PER_GALLON : 1 / LITERS_PER_GALLON;
                  setInputs({
                    ...inputs,
                    volumeUnit: v as WaterChangeInputs['volumeUnit'],
                    tankVolume: tidyNumber(inputs.tankVolume * factor),
                  });
                }}
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {TANK_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  onClick={() =>
                    setInputs({
                      ...inputs,
                      tankVolume:
                        inputs.volumeUnit === 'gallons'
                          ? preset.gallons
                          : tidyNumber(preset.gallons * LITERS_PER_GALLON),
                    })
                  }
                  className="rounded-lg bg-[var(--color-background)] px-3 py-1.5 text-xs ring-1 ring-white/5 hover:ring-cyan-500/30"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-[var(--color-surface)] p-6 ring-1 ring-white/10">
          <h2 className="mb-6 text-lg font-semibold text-[var(--color-text)]">Water Change</h2>

          <div className="space-y-4">
            <Slider
              label="Water Change Percentage"
              value={inputs.changePercent}
              onChange={(v) => setInputs({ ...inputs, changePercent: v })}
              min={5}
              max={75}
              step={5}
              showValue
              labels={{ current: (v) => `${v}%` }}
            />

            <div className="flex flex-wrap gap-2">
              {CHANGE_PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  onClick={() => setInputs({ ...inputs, changePercent: preset.value })}
                  className={`rounded-lg px-3 py-1.5 text-xs ring-1 transition-all ${
                    inputs.changePercent === preset.value
                      ? 'bg-cyan-500/20 ring-cyan-500/50 text-cyan-300'
                      : 'bg-[var(--color-background)] ring-white/5 hover:ring-cyan-500/30'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div>
              <Label htmlFor="change-frequency">Change Frequency</Label>
              <Select
                id="change-frequency"
                value={inputs.changeFrequency}
                onChange={(v) =>
                  setInputs({
                    ...inputs,
                    changeFrequency: v as WaterChangeInputs['changeFrequency'],
                  })
                }
                options={FREQUENCY_OPTIONS.map((f) => ({
                  value: f.value,
                  label: f.label,
                }))}
              />
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-[var(--color-surface)] p-6 ring-1 ring-white/10">
          <h2 className="mb-6 text-lg font-semibold text-[var(--color-text)]">
            Parameter Tracking
          </h2>

          <div className="space-y-4">
            <div>
              <Label htmlFor="parameter-type">Parameter Type</Label>
              <Select
                id="parameter-type"
                value={inputs.parameterType}
                onChange={(v) => {
                  const preset = PARAMETER_PRESETS.find((p) => p.value === v);
                  setInputs({
                    ...inputs,
                    parameterType: v as WaterChangeInputs['parameterType'],
                    currentParameter: null, // a nitrate reading is not an ammonia reading
                    newWaterParameter: preset?.newWaterDefault || 0,
                    targetParameter: preset?.safeMax ?? 20,
                  });
                }}
                options={PARAMETER_PRESETS.map((p) => ({
                  value: p.value,
                  label: p.label,
                }))}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="current-level">Current Level{unitText}</Label>
                <Input
                  id="current-level"
                  type="number"
                  value={inputs.currentParameter ?? ''}
                  onChange={(e) => {
                    const level = parseFloat(e.currentTarget.value);
                    setInputs({
                      ...inputs,
                      currentParameter: Number.isNaN(level) ? null : Math.max(0, level),
                    });
                  }}
                  min={0}
                  step={1}
                />
              </div>
              <div>
                <Label htmlFor="target-level">Target Level{unitText}</Label>
                <Input
                  id="target-level"
                  type="number"
                  value={inputs.targetParameter}
                  onChange={(e) =>
                    setInputs({
                      ...inputs,
                      targetParameter: Math.max(0, parseFloat(e.currentTarget.value) || 0),
                    })
                  }
                  min={0}
                  step={1}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="new-water-level">New Water Level{unitText}</Label>
              <Input
                id="new-water-level"
                type="number"
                value={inputs.newWaterParameter}
                onChange={(e) =>
                  setInputs({
                    ...inputs,
                    newWaterParameter: Math.max(0, parseFloat(e.currentTarget.value) || 0),
                  })
                }
                min={0}
                step={1}
              />
            </div>

            {selectedPreset && selectedPreset.value !== 'custom' && (
              <div className="rounded-lg bg-cyan-900/20 p-3 ring-1 ring-cyan-500/20">
                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div>
                    <div className="text-green-400">
                      {selectedPreset.safeMax === 0 ? '0' : `<${selectedPreset.safeMax}`}
                    </div>
                    <div className="text-green-300/70">Ideal</div>
                  </div>
                  <div>
                    <div className="text-amber-400">
                      {selectedPreset.safeMax}-{selectedPreset.dangerMax}
                    </div>
                    <div className="text-amber-300/70">Elevated</div>
                  </div>
                  <div>
                    <div className="text-red-400">
                      {'≥'}
                      {selectedPreset.dangerMax}
                    </div>
                    <div className="text-red-300/70">Danger</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Results */}
      <div className="space-y-6">
        {hasVolume ? (
          <div className="rounded-2xl bg-gradient-to-br from-cyan-500/20 to-cyan-600/10 p-6 ring-1 ring-cyan-500/30">
            <h2 className="mb-4 text-lg font-semibold text-cyan-300">Water to Change</h2>
            <div className="text-center">
              <div className="text-5xl font-bold text-cyan-400">
                {results.waterToRemove}
                <span className="ml-2 text-2xl">{results.volumeUnit}</span>
              </div>
              <div className="mt-2 text-cyan-300">
                {inputs.changePercent}% of {inputs.tankVolume} {results.volumeUnit}
              </div>
            </div>
          </div>
        ) : (
          <Alert variant="info" title="Enter your tank volume">
            Type the size of your tank to see how much water to change.
          </Alert>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          {inputs.currentParameter === null ? (
            <Alert variant="info" title="Enter your current level" className="sm:col-span-2">
              Type the reading from your test kit to see the level after a change.
            </Alert>
          ) : (
            <>
              <ResultCard
                label="After Change"
                value={formatParameter(results.parameterAfterChange, inputs.parameterType)}
                subtitle={`from ${formatParameter(inputs.currentParameter, inputs.parameterType)}`}
              />
              <ResultCard
                label={results.reductionPercent < 0 ? 'Increase' : 'Reduction'}
                value={`${Math.abs(results.reductionPercent)}%`}
                subtitle={
                  results.reductionPercent < 0 ? 'parameter increase' : 'parameter decrease'
                }
              />
            </>
          )}
          {hasVolume && (
            <>
              <ResultCard
                label="Weekly Volume"
                value={`${results.weeklyVolume} ${results.volumeUnit}`}
              />
              <ResultCard
                label="Monthly Volume"
                value={`${results.monthlyVolume} ${results.volumeUnit}`}
              />
            </>
          )}
        </div>

        {inputs.currentParameter !== null && results.changesNeeded !== 0 && (
          <div className="rounded-2xl bg-[var(--color-surface)] p-6 ring-1 ring-white/10">
            <h3 className="mb-4 text-lg font-semibold text-[var(--color-text)]">To Reach Target</h3>
            <div className="text-center">
              <div className="text-4xl font-bold text-cyan-400">
                {results.changesNeeded === -1 ? 'Not possible' : results.changesNeeded}
              </div>
              <div className="mt-1 text-[var(--color-subtle)]">
                {results.changesNeeded === -1
                  ? 'Cannot reach target with current parameters'
                  : `back-to-back water ${results.changesNeeded === 1 ? 'change' : 'changes'} at ${inputs.changePercent}% to reach ${formatParameter(results.goalLevel, inputs.parameterType)}`}
              </div>
            </div>
          </div>
        )}

        {results.recommendations.length > 0 && (
          <div className="rounded-2xl bg-[var(--color-surface)] p-6 ring-1 ring-white/10">
            <h3 className="mb-4 text-lg font-semibold text-[var(--color-text)]">Analysis</h3>
            <ul className="space-y-2">
              {results.recommendations.map((rec, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-[var(--color-subtle)]">
                  <span className="text-cyan-400">•</span>
                  {rec}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="rounded-2xl bg-[var(--color-surface)] p-6 ring-1 ring-white/10">
          <h3 className="mb-4 text-lg font-semibold text-[var(--color-text)]">Dilution Math</h3>
          <div className="text-sm text-[var(--color-subtle)] space-y-2">
            <p>After each {inputs.changePercent}% water change:</p>
            <div className="rounded-lg bg-[var(--color-background)] p-3 font-mono text-xs">
              New Level = Current × {results.dilutionFactor.toFixed(3)} + New Water ×{' '}
              {(1 - results.dilutionFactor).toFixed(3)}
            </div>
            <p className="mt-2">
              {Math.round(results.dilutionFactor * 100)}% of original water remains after each
              change.
            </p>
          </div>
        </div>

        <div className="rounded-lg bg-amber-900/20 p-4 ring-1 ring-amber-500/30">
          <h4 className="mb-2 font-medium text-amber-400">Water Change Tips</h4>
          <ul className="space-y-1 text-sm text-amber-200/80">
            <li>• Match new water temperature within 2°F/1°C of tank</li>
            <li>• Dechlorinate new water before adding to tank</li>
            <li>• Vacuum substrate during changes to remove debris</li>
            <li>• Smaller, regular changes are better than large, infrequent ones</li>
            <li>• Test parameters before and after to verify improvement</li>
          </ul>
        </div>

        {hasVolume && (
          <div className="flex justify-center pt-4">
            <ShareResults
              result={`Water change: ${results.waterToRemove} ${results.volumeUnit} (${inputs.changePercent}%) from ${inputs.tankVolume} ${results.volumeUnit} tank.${levelText}`}
              calculatorName="Water Change Calculator"
            />
          </div>
        )}
      </div>
    </div>
  );
}
