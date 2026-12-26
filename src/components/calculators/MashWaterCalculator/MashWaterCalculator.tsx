/**
 * Mash Water Calculator Component
 * Strike water and sparge calculations for all-grain brewing
 */
import { Alert, ResultCard, Input, Select, ButtonGroup, Slider, Label } from '../../ui';
import ShareResults from '../../ui/ShareResults';
import type { MashWaterInputs } from './types';
import { MASH_TEMPS, MASH_THICKNESS, SPARGE_TYPES } from './types';
import { calculateMashWater, convertMashUnits, findMashProblem } from './calculations';
import { useCalculatorState } from '../../../hooks/useCalculatorBase';

export function MashWaterCalculator() {
  const {
    inputs,
    result: results,
    setInputs,
  } = useCalculatorState<MashWaterInputs, ReturnType<typeof calculateMashWater>>({
    defaults: {
      grainWeight: 10,
      weightUnit: 'pounds',
      grainTemp: 68,
      targetMashTemp: 152,
      tempUnit: 'fahrenheit',
      mashThickness: 1.25,
      equipmentLoss: 0.25,
      grainAbsorption: 0.125,
      boilTime: 60,
      evaporationRate: 1.0,
      preboilVolume: 6.5,
      volumeUnit: 'gallons',
      spargeType: 'batch',
      batchSpargeCount: 2,
    },
    compute: calculateMashWater,
  });

  const strikeTemp = `${results.strikeWaterTemp}${results.tempUnit}`;
  const mashTemp = `${inputs.targetMashTemp}${results.tempUnit}`;

  const problem = findMashProblem(inputs, results);
  const isNoSparge = inputs.spargeType === 'no-sparge';
  const excessRunnings = isNoSparge
    ? 0
    : Math.round((results.firstRunningsVolume - inputs.preboilVolume) * 100) / 100;
  const hasSparge = !isNoSparge && excessRunnings <= 0;
  const maxLoss = inputs.volumeUnit === 'gallons' ? 2 : 8;

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      {/* Inputs */}
      <div className="space-y-6">
        <div className="rounded-2xl bg-[var(--color-surface)] p-6 ring-1 ring-white/10">
          <h2 className="mb-6 text-lg font-semibold text-[var(--color-text)]">Grain Bill</h2>

          <div className="space-y-4">
            <div>
              <Label htmlFor="total-grain-weight">
                Total Grain Weight ({inputs.weightUnit === 'pounds' ? 'lbs' : 'kg'})
              </Label>
              <Input
                id="total-grain-weight"
                type="number"
                value={inputs.grainWeight}
                onChange={(e) =>
                  setInputs({
                    ...inputs,
                    grainWeight: Math.max(0, parseFloat(e.currentTarget.value) || 0),
                  })
                }
                min={0.5}
                step={0.5}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="mb-2 block text-sm font-medium text-[var(--color-subtle)]">
                  Weight Unit
                </label>
                <ButtonGroup
                  options={[
                    { value: 'pounds', label: 'Pounds' },
                    { value: 'kg', label: 'kg' },
                  ]}
                  value={inputs.weightUnit}
                  onChange={(v) =>
                    setInputs(
                      convertMashUnits(inputs, { weightUnit: v as MashWaterInputs['weightUnit'] })
                    )
                  }
                />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-[var(--color-subtle)]">
                  Temp Unit
                </label>
                <ButtonGroup
                  options={[
                    { value: 'fahrenheit', label: '°F' },
                    { value: 'celsius', label: '°C' },
                  ]}
                  value={inputs.tempUnit}
                  onChange={(v) =>
                    setInputs(
                      convertMashUnits(inputs, { tempUnit: v as MashWaterInputs['tempUnit'] })
                    )
                  }
                />
              </div>
            </div>

            <div>
              <Label htmlFor="grain-temperature">
                Grain Temperature ({inputs.tempUnit === 'fahrenheit' ? '°F' : '°C'})
              </Label>
              <Input
                id="grain-temperature"
                type="number"
                value={inputs.grainTemp}
                onChange={(e) =>
                  setInputs({ ...inputs, grainTemp: parseFloat(e.currentTarget.value) })
                }
              />
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-[var(--color-surface)] p-6 ring-1 ring-white/10">
          <h2 className="mb-6 text-lg font-semibold text-[var(--color-text)]">Mash Settings</h2>

          <div className="space-y-4">
            <div>
              <Label htmlFor="target-mash-temperature">
                Target Mash Temperature ({inputs.tempUnit === 'fahrenheit' ? '°F' : '°C'})
              </Label>
              <Input
                id="target-mash-temperature"
                type="number"
                value={inputs.targetMashTemp}
                onChange={(e) =>
                  setInputs({ ...inputs, targetMashTemp: parseFloat(e.currentTarget.value) })
                }
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {MASH_TEMPS.map((preset) => (
                <button
                  key={preset.label}
                  onClick={() =>
                    setInputs({
                      ...inputs,
                      targetMashTemp: inputs.tempUnit === 'fahrenheit' ? preset.temp : preset.tempC,
                    })
                  }
                  className="rounded-lg bg-[var(--color-background)] px-3 py-1.5 text-xs ring-1 ring-white/5 hover:ring-amber-500/30"
                >
                  {preset.label} (
                  {inputs.tempUnit === 'fahrenheit' ? `${preset.temp}°F` : `${preset.tempC}°C`})
                </button>
              ))}
            </div>

            {isNoSparge && (
              <p className="text-sm text-[var(--color-subtle)]">
                No sparge: all the water goes in the mash, so your volumes set the thickness.
              </p>
            )}
            <Slider
              label="Mash Thickness"
              disabled={isNoSparge}
              value={results.mashThickness}
              onChange={(v) => setInputs({ ...inputs, mashThickness: v })}
              min={0.75}
              max={2.5}
              step={0.125}
              showValue
              labels={{
                current: (v) =>
                  inputs.volumeUnit === 'gallons' ? `${v} qt/lb` : `${(v * 2.086).toFixed(1)} L/kg`,
              }}
            />

            <div className="flex flex-wrap gap-2">
              {MASH_THICKNESS.map((preset) => (
                <button
                  key={preset.label}
                  onClick={() =>
                    setInputs({
                      ...inputs,
                      mashThickness: preset.qtPerLb,
                    })
                  }
                  disabled={isNoSparge}
                  className="disabled:opacity-50 disabled:cursor-not-allowed rounded-lg bg-[var(--color-background)] px-3 py-1.5 text-xs ring-1 ring-white/5 hover:ring-amber-500/30"
                >
                  {inputs.volumeUnit === 'gallons'
                    ? preset.label
                    : preset.label.replace(/\(.*\)/, `(${preset.LPerKg} L/kg)`)}
                </button>
              ))}
            </div>

            <Slider
              label="Grain Absorption"
              value={inputs.grainAbsorption}
              onChange={(v) => setInputs({ ...inputs, grainAbsorption: v })}
              min={0.05}
              max={0.2}
              step={0.005}
              showValue
              labels={{
                current: (v) =>
                  inputs.volumeUnit === 'gallons'
                    ? `${v} gal/lb`
                    : `${(v * 8.345).toFixed(2)} L/kg`,
              }}
            />
          </div>
        </div>

        <div className="rounded-2xl bg-[var(--color-surface)] p-6 ring-1 ring-white/10">
          <h2 className="mb-6 text-lg font-semibold text-[var(--color-text)]">Sparge & Boil</h2>

          <div className="space-y-4">
            <div>
              <Label htmlFor="sparge-type">Sparge Type</Label>
              <Select
                id="sparge-type"
                value={inputs.spargeType}
                onChange={(v) =>
                  setInputs({ ...inputs, spargeType: v as MashWaterInputs['spargeType'] })
                }
                options={SPARGE_TYPES}
              />
            </div>

            {inputs.spargeType === 'batch' && (
              <div>
                <Label htmlFor="number-of-batch-sparges">Number of Batch Sparges</Label>
                <Input
                  id="number-of-batch-sparges"
                  type="number"
                  value={inputs.batchSpargeCount}
                  onChange={(e) =>
                    setInputs({
                      ...inputs,
                      batchSpargeCount: Math.max(1, parseInt(e.currentTarget.value) || 1),
                    })
                  }
                  min={1}
                  max={4}
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="pre-boil-volume">
                  Pre-Boil Volume ({inputs.volumeUnit === 'gallons' ? 'gal' : 'L'})
                </Label>
                <Input
                  id="pre-boil-volume"
                  type="number"
                  value={inputs.preboilVolume}
                  onChange={(e) =>
                    setInputs({
                      ...inputs,
                      preboilVolume: Math.max(0, parseFloat(e.currentTarget.value) || 0),
                    })
                  }
                  min={1}
                  step={0.5}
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
                    setInputs(
                      convertMashUnits(inputs, { volumeUnit: v as MashWaterInputs['volumeUnit'] })
                    )
                  }
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="boil-time">Boil Time (min)</Label>
                <Input
                  id="boil-time"
                  type="number"
                  value={inputs.boilTime}
                  onChange={(e) =>
                    setInputs({
                      ...inputs,
                      boilTime: Math.max(0, parseInt(e.currentTarget.value) || 0),
                    })
                  }
                  min={30}
                  max={120}
                  step={15}
                />
              </div>
              <div>
                <Label htmlFor="evaporation-rate">
                  Evaporation Rate ({`${inputs.volumeUnit === 'gallons' ? 'gal' : 'L'}/hr`})
                </Label>
                <Input
                  id="evaporation-rate"
                  type="number"
                  value={inputs.evaporationRate}
                  onChange={(e) =>
                    setInputs({
                      ...inputs,
                      evaporationRate: Math.max(0, parseFloat(e.currentTarget.value) || 0),
                    })
                  }
                  min={0.5}
                  max={maxLoss}
                  step={0.1}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="equipment-dead-space">
                Equipment Dead Space ({inputs.volumeUnit === 'gallons' ? 'gal' : 'L'})
              </Label>
              <Input
                id="equipment-dead-space"
                type="number"
                value={inputs.equipmentLoss}
                onChange={(e) =>
                  setInputs({
                    ...inputs,
                    equipmentLoss: Math.max(0, parseFloat(e.currentTarget.value) || 0),
                  })
                }
                min={0}
                max={maxLoss}
                step={0.1}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Results */}
      <div className="space-y-6">
        {problem ? (
          <Alert variant="info" title={problem.title}>
            {problem.text}
          </Alert>
        ) : (
          <>
            <div className="rounded-2xl bg-gradient-to-br from-amber-500/20 to-amber-600/10 p-6 ring-1 ring-amber-500/30">
              <h2 className="mb-4 text-lg font-semibold text-amber-300">Strike Water</h2>
              <div className="text-center">
                <div className="text-5xl font-bold text-amber-400">{strikeTemp}</div>
                <div className="mt-2 text-amber-300">heat water to this temperature</div>
              </div>
            </div>

            {excessRunnings > 0 && (
              <Alert variant="warning" title="Too much water in the mash">
                Your mash gives {excessRunnings} {results.volumeUnit} more than your pre-boil
                volume. Use a thicker mash or no sparge.
              </Alert>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <ResultCard
                label="Strike Water Volume"
                value={`${results.strikeWaterVolume} ${results.volumeUnit}`}
              />
              <ResultCard
                label="Total Water Needed"
                value={`${results.totalWaterNeeded} ${results.volumeUnit}`}
              />
              <ResultCard
                label="First Runnings"
                value={`${results.firstRunningsVolume} ${results.volumeUnit}`}
              />
              <ResultCard
                label="Post-Boil Volume"
                value={`${results.postBoilVolume} ${results.volumeUnit}`}
              />
            </div>

            <div className="rounded-2xl bg-[var(--color-surface)] p-6 ring-1 ring-white/10">
              <h3 className="mb-4 text-lg font-semibold text-[var(--color-text)]">Mash Details</h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-[var(--color-subtle)]">Total Mash Volume</span>
                  <span className="font-medium text-[var(--color-text)]">
                    {results.totalMashVolume} {results.volumeUnit}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--color-subtle)]">Water Absorbed by Grain</span>
                  <span className="font-medium text-[var(--color-text)]">
                    {results.waterAbsorbedByGrain} {results.volumeUnit}
                  </span>
                </div>
              </div>
            </div>

            {hasSparge && (
              <div className="rounded-2xl bg-[var(--color-surface)] p-6 ring-1 ring-white/10">
                <h3 className="mb-4 text-lg font-semibold text-[var(--color-text)]">
                  Sparge Water
                </h3>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-[var(--color-subtle)]">Total Sparge Water</span>
                    <span className="font-medium text-[var(--color-text)]">
                      {results.spargeWaterVolume} {results.volumeUnit}
                    </span>
                  </div>
                  {inputs.spargeType === 'batch' && (
                    <div className="flex justify-between">
                      <span className="text-[var(--color-subtle)]">Per Batch Sparge</span>
                      <span className="font-medium text-amber-400">
                        {results.spargeWaterPerBatch} {results.volumeUnit}
                      </span>
                    </div>
                  )}
                  <div className="mt-4 rounded-lg bg-amber-900/20 p-3 ring-1 ring-amber-500/20">
                    <p className="text-sm text-amber-200/80">
                      Heat sparge water to 168-170°F (75-77°C) to help with lautering and prevent
                      tannin extraction.
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="rounded-2xl bg-[var(--color-surface)] p-6 ring-1 ring-white/10">
              <h3 className="mb-4 text-lg font-semibold text-[var(--color-text)]">
                Brew Day Summary
              </h3>
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <span className="w-6 text-center font-bold text-amber-400">1</span>
                  <span className="text-[var(--color-subtle)]">
                    Heat {results.strikeWaterVolume} {results.volumeUnit} to {strikeTemp}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-6 text-center font-bold text-amber-400">2</span>
                  <span className="text-[var(--color-subtle)]">
                    Add grain, target mash temp: {mashTemp}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-6 text-center font-bold text-amber-400">3</span>
                  <span className="text-[var(--color-subtle)]">Mash for 60 minutes</span>
                </div>
                {hasSparge && (
                  <div className="flex items-center gap-2">
                    <span className="w-6 text-center font-bold text-amber-400">4</span>
                    <span className="text-[var(--color-subtle)]">
                      {inputs.spargeType === 'batch'
                        ? `Batch sparge ${inputs.batchSpargeCount}x with ${results.spargeWaterPerBatch} ${results.volumeUnit} each`
                        : `Fly sparge with ${results.spargeWaterVolume} ${results.volumeUnit}`}
                    </span>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <span className="w-6 text-center font-bold text-amber-400">
                    {hasSparge ? 5 : 4}
                  </span>
                  <span className="text-[var(--color-subtle)]">
                    Collect {inputs.preboilVolume} {results.volumeUnit} pre-boil
                  </span>
                </div>
              </div>
            </div>
          </>
        )}

        <div className="rounded-lg bg-amber-900/20 p-4 ring-1 ring-amber-500/30">
          <h4 className="mb-2 font-medium text-amber-400">Mash Tips</h4>
          <ul className="space-y-1 text-sm text-amber-200/80">
            <li>• Preheat your mash tun to reduce heat loss</li>
            <li>• Stir well when adding grain to avoid dough balls</li>
            <li>• Lower mash temps = more fermentable, drier beer</li>
            <li>• Higher mash temps = more body, sweeter beer</li>
            <li>• Check actual mash temp after mixing and adjust</li>
          </ul>
        </div>

        {!problem && (
          <div className="flex justify-center pt-4">
            <ShareResults
              result={`Strike water: ${results.strikeWaterVolume} ${results.volumeUnit} at ${strikeTemp}. Total water: ${results.totalWaterNeeded} ${results.volumeUnit}. Target mash: ${mashTemp} for ${inputs.grainWeight} ${inputs.weightUnit === 'pounds' ? 'lbs' : 'kg'} grain.`}
              calculatorName="Mash Water Calculator"
            />
          </div>
        )}
      </div>
    </div>
  );
}
