/**
 * Cooking Time Calculator - React Component
 */

import { calculateCookingTime, formatResultTime, usesDoneness, LBS_PER_KG } from './calculations';
import {
  getDefaultInputs,
  MEAT_TYPE_LABELS,
  METHOD_LABELS,
  DONENESS_LABELS,
  AVAILABLE_METHODS,
  type CookingTimeInputs,
  type MeatType,
  type CookingMethod,
  type Doneness,
  type WeightUnit,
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
  ResultCard,
  MetricCard,
  Alert,
} from '../../ui';
import ShareResults from '../../ui/ShareResults';
import { useCalculatorState } from '../../../hooks/useCalculatorBase';
import { convertUnit } from '../../../lib/convertUnit';

const USDA_WHOLE_CUT_MIN_F = 145;

const MEAT_OPTIONS = Object.entries(MEAT_TYPE_LABELS).map(([value, label]) => ({
  value,
  label,
}));

const DONENESS_OPTIONS = Object.entries(DONENESS_LABELS).map(([value, label]) => ({
  value,
  label,
}));

const WEIGHT_UNIT_OPTIONS = [
  { value: 'lbs', label: 'lbs' },
  { value: 'kg', label: 'kg' },
];

const UNIT_NAME = { lbs: 'pounds', kg: 'kg' } as const;

export default function CookingTimeCalculator() {
  const { inputs, result, updateInput, setInputs } = useCalculatorState<
    CookingTimeInputs,
    ReturnType<typeof calculateCookingTime>
  >({
    defaults: getDefaultInputs,
    compute: calculateCookingTime,
  });

  const changeWeightUnit = (weightUnit: WeightUnit) => {
    setInputs((prev) => ({
      ...prev,
      weightUnit,
      weight: convertUnit(prev.weight, UNIT_NAME[prev.weightUnit], UNIT_NAME[weightUnit]),
    }));
  };

  const isKg = inputs.weightUnit === 'kg';
  const showDoneness = usesDoneness(inputs.meatType, inputs.cookingMethod);
  const endTempsF = [result.internalTempF + 5, result.internalTempF + 10];
  const endsBelowMinimum = result.pullsEarly && endTempsF[0] < USDA_WHOLE_CUT_MIN_F;
  const isFixedTime = result.minMinutes !== undefined;
  const isSlowCooker = inputs.cookingMethod === 'slow-cooker';
  const hasResult = isFixedTime || inputs.weight > 0;
  const time = formatResultTime(result);
  const meatLabel = MEAT_TYPE_LABELS[inputs.meatType];
  const amount = isFixedTime ? '' : ` (${inputs.weight} ${inputs.weightUnit})`;
  const fanTempC = Math.round((result.temperatureC - 20) / 5) * 5;
  const availableMethods = AVAILABLE_METHODS[inputs.meatType];

  const methodOptions = availableMethods.map((m) => ({
    value: m,
    label: METHOD_LABELS[m],
  }));

  const handleMeatChange = (meatType: MeatType) => {
    const methods = AVAILABLE_METHODS[meatType];
    const method = methods.includes(inputs.cookingMethod) ? inputs.cookingMethod : methods[0];
    setInputs((prev) => ({ ...prev, meatType, cookingMethod: method }));
  };

  const handleMethodChange = (method: string) => {
    updateInput('cookingMethod', method as CookingMethod);
  };

  const shareText = `${meatLabel}${amount} via ${METHOD_LABELS[inputs.cookingMethod]}: ${time} at ${result.temperatureF > 0 ? `${result.temperatureF}F` : 'LOW'} ${result.pullsEarly ? 'and pull at' : 'to'} ${result.internalTempF}F internal${inputs.meatType === 'ham' ? ' (165F if it is not in its original packing)' : ''}. Rest ${result.restingMinutes} min.`;

  return (
    <ThemeProvider defaultColor="red">
      <Card variant="elevated">
        <CalculatorHeader
          title="Cooking Time Calculator"
          subtitle="Calculate cooking times by weight with safe internal temperatures"
        />

        <div className="p-6 md:p-8">
          <div className="space-y-6 mb-8">
            {/* Meat Type */}
            <div>
              <Label htmlFor="meatType" required>
                Meat Type
              </Label>
              <Select
                id="meatType"
                options={MEAT_OPTIONS}
                value={inputs.meatType}
                onChange={(value) => handleMeatChange(value as MeatType)}
              />
            </div>

            {/* Weight + Unit */}
            {isFixedTime ? (
              <p className="text-sm text-[var(--color-muted)]">
                {isSlowCooker
                  ? 'Slow cooker times go by the hours on LOW, not by the pound.'
                  : 'Time for pieces about 1 inch thick, side by side. More pieces do not take longer.'}
              </p>
            ) : (
              <div>
                <Label htmlFor="weight" required>
                  Weight
                </Label>
                <Grid responsive={{ sm: 2 }} gap="md">
                  <Input
                    id="weight"
                    type="number"
                    min={0.1}
                    step={0.1}
                    value={inputs.weight}
                    onChange={(e) => updateInput('weight', Number(e.currentTarget.value))}
                  />
                  <ButtonGroup
                    options={WEIGHT_UNIT_OPTIONS}
                    value={inputs.weightUnit}
                    onChange={(v) => changeWeightUnit(v as WeightUnit)}
                  />
                </Grid>
                <p className="text-sm text-[var(--color-muted)] mt-1">
                  Enter the weight of one joint. Two joints side by side take the time of one.
                </p>
              </div>
            )}

            {/* Cooking Method */}
            <div>
              <Label>Cooking Method</Label>
              <ButtonGroup
                options={methodOptions}
                value={inputs.cookingMethod}
                onChange={handleMethodChange}
              />
            </div>

            {/* Doneness (beef & lamb only) */}
            {showDoneness && (
              <div>
                <Label>Doneness</Label>
                <div className="space-y-2">
                  {DONENESS_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => updateInput('doneness', opt.value as Doneness)}
                      className={`w-full text-left p-3 rounded-xl border transition-all ${
                        inputs.doneness === opt.value
                          ? 'bg-[var(--color-accent)]/20 border-[var(--color-accent)]/50 text-[var(--color-cream)]'
                          : 'bg-[var(--color-night)] border-white/10 text-[var(--color-subtle)] hover:border-white/20'
                      }`}
                    >
                      <span className="font-medium">{opt.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <Divider />

          {/* Results */}
          <div className="space-y-6">
            {hasResult ? (
              <>
                {/* Primary: Cooking Time */}
                <ResultCard
                  label="Total Cooking Time"
                  value={time}
                  subtitle={`${meatLabel}${amount} via ${METHOD_LABELS[inputs.cookingMethod]}`}
                  footer={
                    <>
                      {result.temperatureF > 0
                        ? `Set to ${result.temperatureF}°F (${result.temperatureC}°C)${inputs.cookingMethod === 'oven' ? `, or about ${fanTempC}°C in a fan oven` : ''}`
                        : 'Cook on LOW setting'}
                    </>
                  }
                />

                {result.isSmallJoint && (
                  <Alert variant="warning" title="Too small for a time by weight:">
                    The USDA charts give minutes per pound only from 2 lb (0.9 kg) up. A smaller
                    piece needs more time per pound than shown. Cook it until a thermometer shows
                    the safe temperature.
                  </Alert>
                )}

                {/* Key Metrics */}
                <Grid responsive={{ sm: 2, md: 4 }} gap="md">
                  <MetricCard
                    label={result.pullsEarly ? 'Pull Temp' : 'Internal Temp'}
                    value={`${result.internalTempF}°F`}
                    sublabel={
                      result.pullsEarly
                        ? `${result.internalTempC}°C, ends near ${result.internalTempF + 5}-${result.internalTempF + 10}°F`
                        : inputs.meatType === 'ham'
                          ? `${result.internalTempC}°C in its original packing; 165°F (74°C) for any other cooked ham`
                          : `${result.internalTempC}°C`
                    }
                    valueColor="themed"
                  />
                  <MetricCard
                    label={result.temperatureF > 0 ? 'Oven / Device' : 'Setting'}
                    value={result.temperatureF > 0 ? `${result.temperatureF}°F` : 'LOW'}
                    sublabel={result.temperatureF > 0 ? `${result.temperatureC}°C` : 'Slow cooker'}
                  />
                  <MetricCard
                    label="Resting Time"
                    value={`${result.restingMinutes} min`}
                    sublabel="after cooking"
                    valueColor="success"
                  />
                  {!isFixedTime && (
                    <MetricCard
                      label="Rate"
                      value={`${Math.round(result.minutesPerPound * (isKg ? LBS_PER_KG : 1))} min`}
                      sublabel={isKg ? 'per kg' : 'per pound'}
                    />
                  )}
                </Grid>

                {/* Resting Reminder */}
                <Alert variant="tip" title="Resting is essential">
                  After cooking, rest the meat for {result.restingMinutes} minutes loosely tented
                  with foil. Internal temperature will rise 5-10°F during rest, and juices
                  redistribute for a more tender result.
                </Alert>

                {/* Method-specific Notes */}
                {result.notes.length > 0 && (
                  <div className="bg-[var(--color-night)] rounded-xl p-6 border border-white/10">
                    <h3 className="text-sm font-semibold text-[var(--color-cream)] uppercase tracking-wider mb-4">
                      Tips for {METHOD_LABELS[inputs.cookingMethod]}
                    </h3>
                    <ul className="space-y-2">
                      {result.notes.map((note, i) => (
                        <li key={i} className="text-sm text-[var(--color-subtle)] flex gap-2">
                          <span className="text-[var(--color-accent)] flex-shrink-0">-</span>
                          {note}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Food Safety Reminder */}
                <Alert variant="info" title="USDA food safety">
                  Always verify internal temperature with a meat thermometer inserted into the
                  thickest part, away from bone. Poultry must reach 165°F (74°C). Whole cuts of
                  beef, pork, and lamb should reach at least 145°F (63°C) with a 3-minute rest.
                  {endsBelowMinimum && (
                    <strong>
                      {' '}
                      {DONENESS_LABELS[inputs.doneness]} ends near {endTempsF[0]}-{endTempsF[1]}°F,
                      which {endTempsF[1] < USDA_WHOLE_CUT_MIN_F ? 'is' : 'can be'} below this
                      minimum.
                    </strong>
                  )}
                </Alert>
              </>
            ) : (
              <Alert variant="info" title="Enter a weight">
                Enter the weight of your meat to calculate cooking time.
              </Alert>
            )}

            {/* Share */}
            {hasResult && (
              <div className="flex justify-center pt-4">
                <ShareResults result={shareText} calculatorName="Cooking Time Calculator" />
              </div>
            )}
          </div>
        </div>
      </Card>
    </ThemeProvider>
  );
}
