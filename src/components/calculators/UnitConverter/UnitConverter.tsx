/**
 * Unit Converter - React Component
 *
 * Convert between various units of measurement.
 */

import { useMemo } from 'preact/hooks';
import { tidyNumber } from '../../../lib/tidyNumber';
import {
  convert,
  formatValue,
  getAllConversions,
  isBelowAbsoluteZero,
  unitName,
} from './calculations';
import {
  getDefaultInputs,
  UNITS,
  CATEGORY_LABELS,
  type UnitConverterInputs,
  type UnitCategory,
} from './types';
import {
  ThemeProvider,
  Card,
  CalculatorHeader,
  Label,
  Input,
  Select,
  ButtonGroup,
  Grid,
  Divider,
  Alert,
} from '../../ui';
import ShareResults from '../../ui/ShareResults';
import { useCalculatorState } from '../../../hooks/useCalculatorBase';
export default function UnitConverter() {
  const { inputs, result, updateInput, setInputs } = useCalculatorState<
    UnitConverterInputs,
    ReturnType<typeof convert>
  >({
    defaults: () => getDefaultInputs(),
    compute: convert,
  });

  const allConversions = useMemo(
    () => getAllConversions(inputs.value, inputs.fromUnit, inputs.category),
    [inputs.value, inputs.fromUnit, inputs.category]
  );

  const handleCategoryChange = (category: UnitCategory) => {
    const units = UNITS[category];
    setInputs({
      category,
      fromUnit: units[0].value,
      toUnit: units[1].value,
      value: 1,
    });
  };

  const swapUnits = () => {
    setInputs((prev) => ({
      ...prev,
      fromUnit: prev.toUnit,
      toUnit: prev.fromUnit,
      value: tidyNumber(result.value, 1e-9),
    }));
  };

  const categoryOptions = Object.entries(CATEGORY_LABELS).map(([value, label]) => ({
    value: value as UnitCategory,
    label,
  }));

  const unitOptions = UNITS[inputs.category].map((u) => ({
    value: u.value,
    label: u.label,
  }));

  const fromLabel =
    UNITS[inputs.category].find((u) => u.value === inputs.fromUnit)?.label || inputs.fromUnit;
  const toLabel =
    UNITS[inputs.category].find((u) => u.value === inputs.toUnit)?.label || inputs.toUnit;

  const shownValue = formatValue(inputs.value);
  const from = `${shownValue} ${unitName(fromLabel, shownValue)}`;
  const toName = unitName(toLabel, result.formatted);

  return (
    <ThemeProvider defaultColor="blue">
      <Card variant="elevated">
        <CalculatorHeader
          title="Unit Converter"
          subtitle="Convert between different units of measurement"
        />

        <div className="p-6 md:p-8">
          <div className="space-y-6 mb-8">
            {/* Category Selection */}
            <div>
              <Label>Category</Label>
              <ButtonGroup
                options={categoryOptions}
                value={inputs.category}
                onChange={(value) => handleCategoryChange(value as UnitCategory)}
                columns={3}
              />
            </div>

            {/* Value Input */}
            <div>
              <Label htmlFor="value" required>
                Value
              </Label>
              <Input
                id="value"
                type="number"
                step="any"
                value={inputs.value}
                onChange={(e) => updateInput('value', Number(e.currentTarget.value))}
              />
            </div>

            {/* From/To Units */}
            <div className="flex flex-col sm:flex-row sm:items-end gap-4">
              <div className="flex-1">
                <Label htmlFor="fromUnit">From</Label>
                <Select
                  id="fromUnit"
                  options={unitOptions}
                  value={inputs.fromUnit}
                  onChange={(value) => updateInput('fromUnit', value)}
                />
              </div>

              <button
                aria-label="Swap units"
                onClick={swapUnits}
                className="self-center sm:self-auto sm:mb-1 p-3 rounded-xl bg-[var(--color-night)] border border-white/10
                         hover:bg-white/10 transition-colors"
                title="Swap units"
              >
                <svg
                  className="w-5 h-5 text-[var(--color-cream)]"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"
                  />
                </svg>
              </button>

              <div className="flex-1">
                <Label htmlFor="toUnit">To</Label>
                <Select
                  id="toUnit"
                  options={unitOptions}
                  value={inputs.toUnit}
                  onChange={(value) => updateInput('toUnit', value)}
                />
              </div>
            </div>
          </div>

          <Divider />

          {/* Results */}
          {isBelowAbsoluteZero(inputs) ? (
            <Alert variant="info" title="Below absolute zero">
              Nothing can be colder than -273.15 °C, which is 0 K. Enter a higher temperature.
            </Alert>
          ) : (
            <div className="space-y-6">
              {/* Primary Result */}
              <div
                role="status"
                className="bg-gradient-to-br from-[var(--color-accent)]/20 to-[var(--color-accent)]/10
                          rounded-2xl p-8 text-center border border-[var(--color-accent)]/30"
              >
                <div className="text-sm text-[var(--color-muted)] uppercase tracking-wide mb-2">
                  {from} =
                </div>
                <div className="text-4xl md:text-5xl font-bold text-[var(--color-cream)] tabular-nums mb-2">
                  {result.formatted}
                </div>
                <div className="text-lg text-[var(--color-accent)]">{toName}</div>
              </div>

              {/* All Conversions */}
              <div className="bg-[var(--color-night)] rounded-xl p-6 border border-white/10">
                <h3 className="text-sm font-semibold text-[var(--color-cream)] uppercase tracking-wider mb-4">
                  All Conversions from {from}
                </h3>
                <Grid responsive={{ sm: 2, md: 3 }} gap="md">
                  {allConversions.map((conv) => (
                    <div
                      key={conv.unit}
                      className={`p-4 rounded-lg border transition-colors cursor-pointer
                              ${
                                conv.unit === inputs.toUnit
                                  ? 'bg-[var(--color-accent)]/20 border-[var(--color-accent)]/50'
                                  : 'bg-[var(--color-void)] border-white/5 hover:border-white/20'
                              }`}
                      onClick={() => updateInput('toUnit', conv.unit)}
                    >
                      <p className="text-xl font-bold text-[var(--color-cream)] tabular-nums">
                        {conv.value}
                      </p>
                      <p className="text-sm text-[var(--color-muted)]">
                        {unitName(conv.label, conv.value)}
                      </p>
                    </div>
                  ))}
                </Grid>
              </div>

              {/* Share Results */}
              <div className="flex justify-center pt-4">
                <ShareResults
                  result={`${from} = ${result.formatted} ${toName}`}
                  calculatorName="Unit Converter"
                />
              </div>
            </div>
          )}
        </div>
      </Card>
    </ThemeProvider>
  );
}
