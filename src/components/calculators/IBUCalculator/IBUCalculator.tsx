/**
 * IBU Calculator Component
 * Calculate hop bitterness for homebrewing
 */
import { ResultCard, Input, Select, ButtonGroup, Label } from '../../ui';
import ShareResults from '../../ui/ShareResults';
import type { IBUInputs, HopAddition } from './types';
import { HOP_VARIETIES } from './types';
import { calculateIBU, GRAMS_PER_OUNCE, LITERS_PER_GALLON } from './calculations';
import { plural } from '../../../lib/plural';
import { tidyNumber } from '../../../lib/tidyNumber';
import { useCalculatorState } from '../../../hooks/useCalculatorBase';

function generateId(): string {
  return Math.random().toString(36).substr(2, 9);
}

export function IBUCalculator() {
  const {
    inputs,
    result: results,
    setInputs,
  } = useCalculatorState<IBUInputs, ReturnType<typeof calculateIBU>>({
    defaults: {
      batchSize: 5,
      batchUnit: 'gallons',
      originalGravity: 1.055,
      hopAdditions: [
        {
          id: generateId(),
          hopName: 'Cascade',
          weight: 1,
          weightUnit: 'oz',
          alphaAcid: 5.5,
          boilTime: 60,
          form: 'pellet',
        },
      ],
      formula: 'tinseth',
    },
    compute: calculateIBU,
  });

  const addHopAddition = () => {
    setInputs({
      ...inputs,
      hopAdditions: [
        ...inputs.hopAdditions,
        {
          id: generateId(),
          hopName: 'Cascade',
          weight: 1,
          weightUnit: 'oz',
          alphaAcid: 5.5,
          boilTime: 15,
          form: 'pellet',
        },
      ],
    });
  };

  const removeHopAddition = (id: string) => {
    if (inputs.hopAdditions.length > 1) {
      setInputs({
        ...inputs,
        hopAdditions: inputs.hopAdditions.filter((h) => h.id !== id),
      });
    }
  };

  // Updater form, so that two changes in one event (hop name and alpha acid) both hold
  const updateHopAddition = (id: string, field: keyof HopAddition, value: string | number) => {
    setInputs((prev) => ({
      ...prev,
      hopAdditions: prev.hopAdditions.map((h) => (h.id === id ? { ...h, [field]: value } : h)),
    }));
  };

  // A unit switch keeps the same beer and changes the number
  const changeBatchUnit = (batchUnit: IBUInputs['batchUnit']) => {
    if (batchUnit === inputs.batchUnit) return;
    const factor = batchUnit === 'liters' ? LITERS_PER_GALLON : 1 / LITERS_PER_GALLON;
    setInputs({ ...inputs, batchUnit, batchSize: tidyNumber(inputs.batchSize * factor) });
  };

  const changeWeightUnit = (hop: HopAddition, weightUnit: HopAddition['weightUnit']) => {
    if (weightUnit === hop.weightUnit) return;
    const factor = weightUnit === 'g' ? GRAMS_PER_OUNCE : 1 / GRAMS_PER_OUNCE;
    updateHopAddition(hop.id, 'weightUnit', weightUnit);
    updateHopAddition(hop.id, 'weight', tidyNumber(hop.weight * factor));
  };

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      {/* Inputs */}
      <div className="space-y-6">
        <div className="rounded-2xl bg-[var(--color-surface)] p-6 ring-1 ring-white/10">
          <h2 className="mb-6 text-lg font-semibold text-[var(--color-text)]">Batch Settings</h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="batch-size">Batch Size ({inputs.batchUnit})</Label>
              <Input
                id="batch-size"
                type="number"
                value={inputs.batchSize}
                onChange={(e) =>
                  setInputs({
                    ...inputs,
                    batchSize: Math.max(0, parseFloat(e.currentTarget.value) || 0),
                  })
                }
                min={1}
                max={inputs.batchUnit === 'liters' ? 380 : 100}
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
                value={inputs.batchUnit}
                onChange={(v) => changeBatchUnit(v as IBUInputs['batchUnit'])}
              />
            </div>

            <div>
              <Label htmlFor="original-gravity">Original Gravity (SG)</Label>
              <Input
                id="original-gravity"
                type="number"
                value={inputs.originalGravity}
                onChange={(e) =>
                  setInputs({
                    ...inputs,
                    originalGravity: Math.max(1, parseFloat(e.currentTarget.value) || 1),
                  })
                }
                min={1.0}
                max={1.2}
                step={0.001}
              />
            </div>

            <div>
              <Label htmlFor="ibu-formula">IBU Formula</Label>
              <Select
                id="ibu-formula"
                value={inputs.formula}
                onChange={(v) =>
                  setInputs({ ...inputs, formula: v as 'tinseth' | 'rager' | 'garetz' })
                }
                options={[
                  { value: 'tinseth', label: 'Tinseth (recommended)' },
                  { value: 'rager', label: 'Rager' },
                  { value: 'garetz', label: 'Garetz' },
                ]}
              />
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-[var(--color-surface)] p-6 ring-1 ring-white/10">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[var(--color-text)]">Hop Additions</h2>
            <button
              onClick={addHopAddition}
              className="rounded-lg bg-amber-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-amber-500"
            >
              + Add Hop
            </button>
          </div>

          <div className="space-y-4">
            {inputs.hopAdditions.map((hop, index) => (
              <div key={hop.id} className="rounded-lg bg-amber-900/20 p-4 ring-1 ring-amber-500/20">
                <div className="mb-3 flex items-center justify-between">
                  <span className="font-medium text-amber-400">Addition #{index + 1}</span>
                  {inputs.hopAdditions.length > 1 && (
                    <button
                      onClick={() => removeHopAddition(hop.id)}
                      className="text-sm text-red-400 hover:text-red-300"
                    >
                      Remove
                    </button>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <Label htmlFor={`hop-variety-${hop.id}`}>Hop Variety</Label>
                    <Select
                      id={`hop-variety-${hop.id}`}
                      value={hop.hopName}
                      onChange={(v) => {
                        const variety = HOP_VARIETIES.find((h) => h.name === v);
                        updateHopAddition(hop.id, 'hopName', v);
                        if (variety) {
                          updateHopAddition(
                            hop.id,
                            'alphaAcid',
                            (variety.alphaMin + variety.alphaMax) / 2
                          );
                        }
                      }}
                      options={HOP_VARIETIES.map((h) => ({ value: h.name, label: h.name }))}
                    />
                  </div>

                  <div>
                    <Label htmlFor={`hop-alpha-acid-${hop.id}`}>Alpha Acid (%)</Label>
                    <Input
                      id={`hop-alpha-acid-${hop.id}`}
                      type="number"
                      value={hop.alphaAcid}
                      onChange={(e) =>
                        updateHopAddition(
                          hop.id,
                          'alphaAcid',
                          Math.max(0, parseFloat(e.currentTarget.value) || 0)
                        )
                      }
                      min={1}
                      max={25}
                      step={0.1}
                    />
                  </div>

                  <div>
                    <Label htmlFor={`hop-weight-${hop.id}`}>{`Weight (${hop.weightUnit})`}</Label>
                    <Input
                      id={`hop-weight-${hop.id}`}
                      type="number"
                      value={hop.weight}
                      onChange={(e) =>
                        updateHopAddition(
                          hop.id,
                          'weight',
                          Math.max(0, parseFloat(e.currentTarget.value) || 0)
                        )
                      }
                      min={0.1}
                      max={hop.weightUnit === 'g' ? 570 : 20}
                      step={0.1}
                    />
                  </div>

                  <div>
                    <Label htmlFor={`hop-boil-time-${hop.id}`}>Boil Time (min)</Label>
                    <Input
                      id={`hop-boil-time-${hop.id}`}
                      type="number"
                      value={hop.boilTime}
                      onChange={(e) =>
                        updateHopAddition(
                          hop.id,
                          'boilTime',
                          Math.max(0, parseInt(e.currentTarget.value) || 0)
                        )
                      }
                      min={0}
                      max={120}
                    />
                  </div>

                  <div>
                    <Label htmlFor={`hop-form-${hop.id}`}>Form</Label>
                    <Select
                      id={`hop-form-${hop.id}`}
                      value={hop.form}
                      onChange={(v) => updateHopAddition(hop.id, 'form', v)}
                      options={[
                        { value: 'pellet', label: 'Pellet (+10% util)' },
                        { value: 'whole', label: 'Whole Leaf' },
                        { value: 'plug', label: 'Plug (+2% util)' },
                      ]}
                    />
                  </div>

                  <ButtonGroup
                    options={[
                      { value: 'oz', label: 'oz' },
                      { value: 'g', label: 'grams' },
                    ]}
                    value={hop.weightUnit}
                    onChange={(v) => changeWeightUnit(hop, v as HopAddition['weightUnit'])}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Results */}
      <div className="space-y-6">
        <div className="rounded-2xl bg-gradient-to-br from-amber-500/20 to-amber-600/10 p-6 ring-1 ring-amber-500/30">
          <h2 className="mb-4 text-lg font-semibold text-amber-300">Total Bitterness</h2>
          <div className="text-center">
            <div className="text-5xl font-bold text-amber-400">{results.totalIBU}</div>
            <div className="mt-1 text-lg text-amber-300">IBU</div>
            <div className="mt-3 text-sm text-amber-200/70">{results.beerStyle}</div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <ResultCard
            label="BU:GU Ratio"
            value={results.bitteringRatio.toFixed(2)}
            subtitle={
              results.bitteringRatio < 0.5
                ? 'Malty'
                : results.bitteringRatio < 0.8
                  ? 'Balanced'
                  : 'Hoppy'
            }
          />
          <ResultCard label="Hop Additions" value={inputs.hopAdditions.length.toString()} />
        </div>

        <div className="rounded-2xl bg-[var(--color-surface)] p-6 ring-1 ring-white/10">
          <h3 className="mb-4 text-lg font-semibold text-[var(--color-text)]">IBU Breakdown</h3>
          <div className="space-y-3">
            {results.ibuByAddition.map((addition, _index) => {
              const hop = inputs.hopAdditions.find((h) => h.id === addition.id);
              return (
                <div key={addition.id} className="flex items-center justify-between">
                  <div>
                    <span className="text-[var(--color-text)]">
                      {hop?.hopName} @ {hop?.boilTime} min
                    </span>
                    <span className="ml-2 text-xs text-[var(--color-subtle)]">
                      ({addition.utilization}% util)
                    </span>
                  </div>
                  <span className="font-medium text-amber-400">{addition.ibu} IBU</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-lg bg-green-900/20 p-4 ring-1 ring-green-500/30">
          <h4 className="mb-2 font-medium text-green-400">IBU Guidelines</h4>
          <ul className="space-y-1 text-sm text-green-200/80">
            <li>• Light Lager: 8-12 IBU</li>
            <li>• Pale Ale: 30-50 IBU</li>
            <li>• IPA: 40-70 IBU</li>
            <li>• Double IPA: 60-120 IBU</li>
            <li>• Stout: 25-45 IBU</li>
          </ul>
        </div>

        <div className="flex justify-center pt-4">
          <ShareResults
            result={`Total IBU: ${results.totalIBU} (${results.beerStyle}). BU:GU Ratio: ${results.bitteringRatio.toFixed(2)}. ${plural(inputs.hopAdditions.length, 'hop addition')} in ${inputs.batchSize} ${inputs.batchUnit} batch at OG ${inputs.originalGravity}.`}
            calculatorName="IBU Calculator"
          />
        </div>
      </div>
    </div>
  );
}
