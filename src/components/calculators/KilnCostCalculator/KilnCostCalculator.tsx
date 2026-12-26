/**
 * Kiln Cost Calculator Component
 * Calculate electricity and gas costs for pottery kiln firings
 */

import { useMemo, useState } from 'preact/hooks';
import { ResultCard, Input, Select, ButtonGroup, Slider, Label, Alert } from '../../ui';
import ShareResults from '../../ui/ShareResults';
import type { KilnCostInputs } from './types';
import { GAS_RATES, KILN_PRESETS, FIRING_TYPES } from './types';
import { calculateKilnCost, formatTime, getConeOptions, findMissing } from './calculations';
import { useCalculatorState } from '../../../hooks/useCalculatorBase';
import { HOME_ELECTRICITY_PER_KWH } from '../../../lib/energyPrices';

export function KilnCostCalculator() {
  const {
    inputs,
    result: results,
    setInputs,
  } = useCalculatorState<KilnCostInputs, ReturnType<typeof calculateKilnCost>>({
    defaults: {
      kilnType: 'electric',
      kilnSize: 7,
      kilnWattage: 11.5,
      targetCone: '6',
      firingType: 'glaze',
      firingTime: 8,

      electricityRate: HOME_ELECTRICITY_PER_KWH.USD,
      gasRate: GAS_RATES.therm,
      gasUnit: 'therm',
      firingSchedule: 'medium',
      loadDensity: 'medium',
    },
    compute: calculateKilnCost,
  });

  // A price per therm says nothing about a price per gallon, so each unit keeps its own
  const [otherGasRate, setOtherGasRate] = useState(GAS_RATES.gallon);

  const coneOptions = useMemo(() => getConeOptions(), []);
  const missing = findMissing(inputs);

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      {/* Inputs */}
      <div className="space-y-6">
        <div className="rounded-2xl bg-[var(--color-surface)] p-6 ring-1 ring-white/10">
          <h2 className="mb-6 text-lg font-semibold text-[var(--color-text)]">Kiln Settings</h2>

          <div className="space-y-4">
            <div>
              <label className="mb-2 block text-sm font-medium text-[var(--color-subtle)]">
                Kiln Type
              </label>
              <ButtonGroup
                options={[
                  { value: 'electric', label: 'Electric' },
                  { value: 'gas', label: 'Gas' },
                ]}
                value={inputs.kilnType}
                onChange={(v) =>
                  setInputs({ ...inputs, kilnType: v as KilnCostInputs['kilnType'] })
                }
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {KILN_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  onClick={() =>
                    setInputs({
                      ...inputs,
                      kilnSize: preset.cubicFeet,
                      kilnWattage: preset.kw,
                    })
                  }
                  className="rounded-lg bg-[var(--color-background)] px-3 py-1.5 text-xs ring-1 ring-white/5 hover:ring-orange-500/30"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="kiln-size">Kiln Size (cu ft)</Label>
                <Input
                  id="kiln-size"
                  type="number"
                  value={inputs.kilnSize}
                  onChange={(e) =>
                    setInputs({ ...inputs, kilnSize: parseFloat(e.currentTarget.value) || 0 })
                  }
                  min={0.5}
                  step={0.5}
                />
              </div>
              {inputs.kilnType === 'electric' && (
                <div>
                  <Label htmlFor="kiln-wattage">Kiln Wattage (kW)</Label>
                  <Input
                    id="kiln-wattage"
                    type="number"
                    value={inputs.kilnWattage}
                    onChange={(e) =>
                      setInputs({ ...inputs, kilnWattage: parseFloat(e.currentTarget.value) || 0 })
                    }
                    min={1}
                    step={0.5}
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-[var(--color-surface)] p-6 ring-1 ring-white/10">
          <h2 className="mb-6 text-lg font-semibold text-[var(--color-text)]">Firing Program</h2>

          <div className="space-y-4">
            <div>
              <Label htmlFor="firing-type">Firing Type</Label>
              <Select
                id="firing-type"
                value={inputs.firingType}
                onChange={(v) => {
                  const firingType = FIRING_TYPES.find((f) => f.value === v);
                  setInputs({
                    ...inputs,
                    firingType: v as KilnCostInputs['firingType'],
                    targetCone: firingType?.defaultCone || inputs.targetCone,
                  });
                }}
                options={FIRING_TYPES.map((f) => ({ value: f.value, label: f.label }))}
              />
            </div>

            <div>
              <Label htmlFor="target-cone">Target Cone</Label>
              <Select
                id="target-cone"
                value={inputs.targetCone}
                onChange={(v) => setInputs({ ...inputs, targetCone: v })}
                options={coneOptions}
              />
            </div>

            {inputs.firingType === 'custom' && (
              <div>
                <Label htmlFor="firing-time">Firing Time (hours)</Label>
                <Input
                  id="firing-time"
                  type="number"
                  value={inputs.firingTime}
                  onChange={(e) =>
                    setInputs({ ...inputs, firingTime: parseFloat(e.currentTarget.value) || 0 })
                  }
                  min={1}
                  max={24}
                  step={0.5}
                />
              </div>
            )}

            {inputs.firingType !== 'custom' && (
              <div>
                <label className="mb-2 block text-sm font-medium text-[var(--color-subtle)]">
                  Firing Schedule
                </label>
                <ButtonGroup
                  options={[
                    { value: 'slow', label: 'Slow' },
                    { value: 'medium', label: 'Medium' },
                    { value: 'fast', label: 'Fast' },
                  ]}
                  value={inputs.firingSchedule}
                  onChange={(v) =>
                    setInputs({
                      ...inputs,
                      firingSchedule: v as KilnCostInputs['firingSchedule'],
                    })
                  }
                />
              </div>
            )}

            {inputs.kilnType === 'electric' && (
              <div>
                <label className="mb-2 block text-sm font-medium text-[var(--color-subtle)]">
                  Load Density
                </label>
                <ButtonGroup
                  options={[
                    { value: 'light', label: 'Light' },
                    { value: 'medium', label: 'Medium' },
                    { value: 'heavy', label: 'Heavy' },
                  ]}
                  value={inputs.loadDensity}
                  onChange={(v) =>
                    setInputs({ ...inputs, loadDensity: v as KilnCostInputs['loadDensity'] })
                  }
                />
              </div>
            )}
          </div>
        </div>

        <div className="rounded-2xl bg-[var(--color-surface)] p-6 ring-1 ring-white/10">
          <h2 className="mb-6 text-lg font-semibold text-[var(--color-text)]">Energy Rates</h2>

          <div className="space-y-4">
            {inputs.kilnType === 'electric' ? (
              <Slider
                label="Electricity Rate"
                value={inputs.electricityRate}
                onChange={(v) => setInputs({ ...inputs, electricityRate: v })}
                min={0.05}
                max={0.4}
                step={0.01}
                showValue
                labels={{ current: (v) => `$${v.toFixed(2)}/kWh` }}
              />
            ) : (
              <>
                <div>
                  <label className="mb-2 block text-sm font-medium text-[var(--color-subtle)]">
                    Gas Unit
                  </label>
                  <ButtonGroup
                    options={[
                      { value: 'therm', label: 'Therms (NG)' },
                      { value: 'gallon', label: 'Gallons (Propane)' },
                    ]}
                    value={inputs.gasUnit}
                    onChange={(v) => {
                      if (v === inputs.gasUnit) return;
                      setInputs({
                        ...inputs,
                        gasUnit: v as KilnCostInputs['gasUnit'],
                        gasRate: otherGasRate,
                      });
                      setOtherGasRate(inputs.gasRate);
                    }}
                  />
                </div>
                <div>
                  <Label htmlFor="inputs-gasunit-therm-natural-gas-rate-pr">
                    {inputs.gasUnit === 'therm' ? 'Natural Gas Rate' : 'Propane Rate'} (
                    {inputs.gasUnit === 'therm' ? '$/therm' : '$/gal'})
                  </Label>
                  <Input
                    id="inputs-gasunit-therm-natural-gas-rate-pr"
                    type="number"
                    value={inputs.gasRate || ''}
                    onChange={(e) =>
                      setInputs({ ...inputs, gasRate: parseFloat(e.currentTarget.value) || 0 })
                    }
                    min={0.1}
                    step={0.1}
                  />
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Results */}
      <div className="space-y-6">
        {missing ? (
          <Alert variant="info" title={`Enter your ${missing}`}>
            The firing cost shows here when it is filled in.
          </Alert>
        ) : (
          <>
            <div className="rounded-2xl bg-gradient-to-br from-orange-500/20 to-orange-600/10 p-6 ring-1 ring-orange-500/30">
              <h2 className="mb-4 text-lg font-semibold text-orange-300">Firing Cost</h2>
              <div className="text-center">
                <div className="text-5xl font-bold text-orange-400">
                  ${results.totalCost.toFixed(2)}
                </div>
                <div className="mt-2 text-orange-300">estimated cost for this firing</div>
                {inputs.firingType !== 'custom' && results.peakTemperature > 2232 && (
                  <p className="mt-2 text-sm text-orange-200">
                    Above cone 6 this keeps the cone 6 firing time, so a real firing costs more.
                    Choose Custom Program and enter your own hours.
                  </p>
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <ResultCard label="Firing Time" value={formatTime(results.estimatedTime)} />
              <ResultCard
                label="Peak Temperature"
                value={`${results.peakTemperature}°F`}
                subtitle={`${results.peakTempC}°C`}
              />
              <ResultCard
                label="Energy Used"
                value={`${results.energyUsed} ${inputs.kilnType === 'electric' ? 'kWh' : inputs.gasUnit === 'therm' ? 'therms' : 'gal'}`}
              />
              <ResultCard
                label="Cost Per Cu Ft"
                value={`$${results.costPerCubicFoot.toFixed(2)}`}
              />
            </div>

            <div className="rounded-2xl bg-[var(--color-surface)] p-6 ring-1 ring-white/10">
              <h3 className="mb-4 text-lg font-semibold text-[var(--color-text)]">
                Firing Details
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-[var(--color-subtle)]">Target Cone</span>
                  <span className="font-medium text-[var(--color-text)]">
                    Cone {inputs.targetCone}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--color-subtle)]">Firing Type</span>
                  <span className="font-medium text-[var(--color-text)]">
                    {FIRING_TYPES.find((f) => f.value === inputs.firingType)?.label}
                  </span>
                </div>
                {inputs.firingType !== 'custom' && (
                  <div className="flex justify-between">
                    <span className="text-[var(--color-subtle)]">Schedule</span>
                    <span className="font-medium text-[var(--color-text)]">
                      {inputs.firingSchedule.charAt(0).toUpperCase() +
                        inputs.firingSchedule.slice(1)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between border-t border-white/10 pt-3">
                  <span className="text-[var(--color-subtle)]">CO₂ Emissions</span>
                  <span className="font-medium text-orange-400">~{results.co2Emissions} lbs</span>
                </div>
              </div>
            </div>
          </>
        )}

        <div className="rounded-2xl bg-[var(--color-surface)] p-6 ring-1 ring-white/10">
          <h3 className="mb-4 text-lg font-semibold text-[var(--color-text)]">
            Quick Cone Reference
          </h3>
          <div className="grid grid-cols-3 gap-2 text-sm">
            <div className="rounded-lg bg-red-900/20 p-2 text-center">
              <div className="font-medium text-red-400">Low Fire</div>
              <div className="text-xs text-[var(--color-subtle)]">06-04</div>
              <div className="text-xs text-[var(--color-subtle)]">1828-1945°F</div>
            </div>
            <div className="rounded-lg bg-orange-900/20 p-2 text-center">
              <div className="font-medium text-orange-400">Mid Fire</div>
              <div className="text-xs text-[var(--color-subtle)]">5-6</div>
              <div className="text-xs text-[var(--color-subtle)]">2167-2232°F</div>
            </div>
            <div className="rounded-lg bg-yellow-900/20 p-2 text-center">
              <div className="font-medium text-yellow-400">High Fire</div>
              <div className="text-xs text-[var(--color-subtle)]">9-10</div>
              <div className="text-xs text-[var(--color-subtle)]">2300-2345°F</div>
            </div>
          </div>
        </div>

        <div className="rounded-lg bg-orange-900/20 p-4 ring-1 ring-orange-500/30">
          <h4 className="mb-2 font-medium text-orange-400">Tip of the Day</h4>
          <p className="text-sm text-orange-200/80">{results.tipOfTheDay}</p>
        </div>

        <div className="rounded-lg bg-amber-900/20 p-4 ring-1 ring-amber-500/30">
          <h4 className="mb-2 font-medium text-amber-400">Cost Saving Tips</h4>
          <ul className="space-y-1 text-sm text-amber-200/80">
            <li>• Fire full loads to maximize efficiency</li>
            <li>• Consider off-peak electricity rates (nights/weekends)</li>
            <li>• Maintain elements regularly for consistent heating</li>
            <li>• Use a kiln shelf system that allows good air flow</li>
            <li>• Track your firings to identify cost patterns</li>
          </ul>
        </div>

        {!missing && (
          <div className="flex justify-center pt-4">
            <ShareResults
              result={`Kiln firing cost: $${results.totalCost.toFixed(2)}. Cone ${inputs.targetCone} (${results.peakTemperature}F/${results.peakTempC}C). ${formatTime(results.estimatedTime)} firing time. Energy: ${results.energyUsed} ${inputs.kilnType === 'electric' ? 'kWh' : inputs.gasUnit}.`}
              calculatorName="Kiln Cost Calculator"
            />
          </div>
        )}
      </div>
    </div>
  );
}
