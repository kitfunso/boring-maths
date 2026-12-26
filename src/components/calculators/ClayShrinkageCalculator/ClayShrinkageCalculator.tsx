/**
 * Clay Shrinkage Calculator - React Component
 */

import { useMemo } from 'preact/hooks';
import {
  calculateClayShrinkage,
  convertSize,
  formatSize,
  getShrinkageCategory,
  generateShrinkageTable,
} from './calculations';
import {
  getDefaultInputs,
  CLAY_TYPES,
  CONE_TEMPS,
  MAX_SHRINKAGE,
  type ClayShrinkageInputs,
  type CalculationMode,
} from './types';
import {
  ThemeProvider,
  Card,
  CalculatorHeader,
  Label,
  Input,
  Grid,
  Divider,
  ResultCard,
  MetricCard,
  ButtonGroup,
  Alert,
} from '../../ui';
import ShareResults from '../../ui/ShareResults';
import { useCalculatorState } from '../../../hooks/useCalculatorBase';

export default function ClayShrinkageCalculator() {
  const { inputs, result, updateInput, setInputs } = useCalculatorState<
    ClayShrinkageInputs,
    ReturnType<typeof calculateClayShrinkage>
  >({
    defaults: () => getDefaultInputs(),
    compute: calculateClayShrinkage,
  });

  const shrinkageTable = useMemo(
    () => generateShrinkageTable(result.totalShrinkage, inputs.unit),
    [result.totalShrinkage, inputs.unit]
  );

  const handleClayTypeChange = (clayType: string) => {
    const clay = CLAY_TYPES.find((c) => c.value === clayType);
    setInputs((prev) => ({
      ...prev,
      clayType,
      shrinkagePercent: clay?.totalShrinkage || prev.shrinkagePercent,
    }));
  };

  const isComplete = inputs.knownSize > 0 && result.totalShrinkage > 0;
  const resultSize = formatSize(result.resultSize, inputs.unit);
  // The eighth is for a ruler; a lid needs the exact size too
  const resultSizeText =
    inputs.unit === 'in' ? `${resultSize} (${result.resultSize.toFixed(2)}")` : resultSize;

  const shrinkageCategory = getShrinkageCategory(result.totalShrinkage);

  return (
    <ThemeProvider defaultColor="red">
      <Card variant="elevated">
        <CalculatorHeader
          title="Clay Shrinkage Calculator"
          subtitle="Calculate pottery size changes from wet to fired"
        />

        <div className="p-6 md:p-8">
          {/* Calculation Mode */}
          <div className="mb-6">
            <Label>I want to calculate...</Label>
            <ButtonGroup
              options={[
                { value: 'thrown-to-fired', label: 'Fired size (I know thrown size)' },
                { value: 'fired-to-thrown', label: 'Thrown size (I want specific fired size)' },
              ]}
              value={inputs.calculationMode}
              onChange={(value) => updateInput('calculationMode', value as CalculationMode)}
              size="sm"
            />
          </div>

          {/* Size Input */}
          <div className="mb-6">
            <Grid responsive={{ sm: 2 }} gap="md">
              <div>
                <Label htmlFor="size">
                  {inputs.calculationMode === 'thrown-to-fired'
                    ? 'Thrown (Wet) Size'
                    : 'Desired Fired Size'}
                </Label>
                <div className="flex gap-2 items-start">
                  <Input
                    id="size"
                    type="number"
                    value={inputs.knownSize}
                    onChange={(e) =>
                      updateInput('knownSize', Math.max(0, Number(e.currentTarget.value)))
                    }
                    min={0.1}
                    step={0.125}
                  />
                  <ButtonGroup
                    options={[
                      { value: 'in', label: 'in' },
                      { value: 'cm', label: 'cm' },
                    ]}
                    value={inputs.unit}
                    onChange={(value) => {
                      const unit = value as ClayShrinkageInputs['unit'];
                      setInputs((prev) => ({
                        ...prev,
                        unit,
                        knownSize: convertSize(prev.knownSize, prev.unit, unit),
                      }));
                    }}
                    className="w-32 shrink-0"
                    size="sm"
                  />
                </div>
              </div>
            </Grid>
          </div>

          {/* Clay Type */}
          <div className="mb-6">
            <Label htmlFor="clayType">Clay Body</Label>
            <select
              id="clayType"
              value={inputs.clayType}
              onChange={(e) => handleClayTypeChange((e.target as HTMLSelectElement).value)}
              className="w-full px-3 sm:px-4 py-3 text-sm sm:text-base bg-white/5 border border-white/10 rounded-lg text-[var(--color-cream)]"
            >
              <optgroup label="Earthenware">
                {CLAY_TYPES.filter(
                  (c) => c.value.includes('earthenware') || c.value === 'terracotta'
                ).map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.totalShrinkage}% - {c.label}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Stoneware">
                {CLAY_TYPES.filter(
                  (c) => c.value.includes('stoneware') || c.value === 'speckled-buff'
                ).map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.totalShrinkage}% - {c.label}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Porcelain">
                {CLAY_TYPES.filter((c) => c.value.includes('porcelain')).map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.totalShrinkage}% - {c.label}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Specialty">
                {CLAY_TYPES.filter((c) =>
                  ['raku', 'paper-clay', 'sculpture', 'custom'].includes(c.value)
                ).map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

          {/* Custom Shrinkage */}
          {inputs.clayType === 'custom' && (
            <div className="mb-6">
              <Label htmlFor="shrinkage">Custom Shrinkage Percentage</Label>
              <Input
                id="shrinkage"
                type="number"
                value={inputs.shrinkagePercent}
                onChange={(e) =>
                  updateInput('shrinkagePercent', Math.max(0, Number(e.currentTarget.value)))
                }
                min={0}
                max={30}
                step={0.5}
                variant="percentage"
              />
              {inputs.shrinkagePercent > MAX_SHRINKAGE && (
                <p className="text-xs text-[var(--color-muted)] mt-1">
                  {MAX_SHRINKAGE}% is the most this tool counts, so the result uses {MAX_SHRINKAGE}
                  %.
                </p>
              )}
            </div>
          )}

          <Divider />

          {/* Results */}
          <div className="space-y-6">
            {isComplete ? (
              <>
                {/* Primary Result */}
                <ResultCard
                  label={
                    inputs.calculationMode === 'thrown-to-fired' ? 'Fired Size' : 'Throw At Size'
                  }
                  value={resultSizeText}
                  subtitle={
                    inputs.calculationMode === 'thrown-to-fired'
                      ? `${inputs.knownSize}${inputs.unit === 'in' ? '"' : 'cm'} thrown → ${resultSize} fired`
                      : `Throw at ${resultSize} to get ${inputs.knownSize}${inputs.unit === 'in' ? '"' : 'cm'} fired`
                  }
                />

                {/* Shrinkage Breakdown */}
                <Grid responsive={{ sm: 2, md: 4 }} gap="md">
                  <MetricCard
                    label="Total Shrinkage"
                    value={`${result.totalShrinkage}%`}
                    sublabel={shrinkageCategory.label}
                  />
                  <MetricCard
                    label="Drying Shrinkage"
                    value={`${result.dryShrinkage}%`}
                    sublabel="wet to bone dry"
                  />
                  <MetricCard
                    label="Firing Shrinkage"
                    value={`${result.firingShrinkage}%`}
                    sublabel="bone dry to fired"
                  />
                  <MetricCard
                    label="Size Change"
                    value={`${result.sizeChange.toFixed(2)}${inputs.unit === 'in' ? '"' : 'cm'}`}
                    sublabel="total difference"
                  />
                </Grid>
              </>
            ) : (
              <Alert variant="info" title="Enter a size and a shrinkage">
                Type the size of the piece to see its fired or thrown size. Custom clay needs a
                percentage too.
              </Alert>
            )}
            {/* Quick Reference Table */}
            <div className="bg-[var(--color-night)] rounded-xl p-6">
              <h3 className="text-sm font-semibold text-[var(--color-cream)] uppercase tracking-wider mb-4">
                Quick Reference Table ({result.totalShrinkage}% shrinkage)
              </h3>
              <div
                className="overflow-x-auto"
                tabIndex={0}
                role="region"
                aria-label="Table, scrolls sideways"
              >
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-white/10">
                      <th className="text-left py-2 pr-4 text-[var(--color-muted)]">Thrown Size</th>
                      <th className="text-left py-2 text-[var(--color-muted)]">Fired Size</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shrinkageTable.map((row) => (
                      <tr key={row.thrown} className="border-b border-white/5">
                        <td className="py-2 pr-4">
                          {row.thrown}
                          {inputs.unit === 'in' ? '"' : 'cm'}
                        </td>
                        <td className="py-2 text-[var(--color-accent)]">
                          {row.fired}
                          {inputs.unit === 'in' ? '"' : 'cm'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Cone Temperature Reference */}
            <div className="bg-[var(--color-night)] rounded-xl p-6">
              <h3 className="text-sm font-semibold text-[var(--color-cream)] uppercase tracking-wider mb-4">
                Cone Temperature Reference
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {CONE_TEMPS.filter((c) => ['06', '04', '6', '10'].includes(c.cone)).map((cone) => (
                  <div key={cone.cone} className="bg-white/5 rounded-lg p-3 text-center">
                    <div className="text-lg font-bold text-[var(--color-cream)]">
                      Cone {cone.cone}
                    </div>
                    <div className="text-sm text-[var(--color-muted)]">
                      {cone.tempF}°F / {cone.tempC}°C
                    </div>
                    <div className="text-xs text-[var(--color-accent)]">{cone.category}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Formula */}
            <div className="bg-[var(--color-night)] rounded-xl p-6">
              <h3 className="text-sm font-semibold text-[var(--color-cream)] uppercase tracking-wider mb-4">
                Formulas
              </h3>
              <div className="space-y-2 font-mono text-sm bg-black/30 rounded-lg p-4 text-orange-400">
                <div>Fired Size = Thrown Size × (1 - Shrinkage%)</div>
                <div>Thrown Size = Desired Fired Size ÷ (1 - Shrinkage%)</div>
              </div>
            </div>

            {/* Tips */}
            <Alert variant="tip" title="Pottery Tips:">
              Always test your specific clay body - shrinkage varies between batches and brands.
              Make test tiles and measure before and after firing. For lids and matching pieces,
              throw from the same batch of clay on the same day.
            </Alert>

            {/* Share */}
            {isComplete && (
              <div className="flex justify-center pt-4">
                <ShareResults
                  result={`${inputs.knownSize}${inputs.unit === 'in' ? '"' : 'cm'} ${inputs.calculationMode === 'thrown-to-fired' ? 'thrown' : 'fired'} → ${resultSizeText} (${result.totalShrinkage}% shrinkage)`}
                  calculatorName="Clay Shrinkage Calculator"
                />
              </div>
            )}
          </div>
        </div>
      </Card>
    </ThemeProvider>
  );
}
