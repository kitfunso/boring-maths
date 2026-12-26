/**
 * Body Fat Calculator - Preact Component
 */
import { calculateBodyFat, convertUnits } from './calculations';
import {
  getDefaultInputs,
  BODY_FAT_CATEGORIES,
  type BodyFatInputs,
  type Sex,
  type UnitSystem,
} from './types';
import {
  ThemeProvider,
  Card,
  CalculatorHeader,
  Label,
  Input,
  ButtonGroup,
  Grid,
  Divider,
  ResultCard,
  Alert,
} from '../../ui';
import ShareResults from '../../ui/ShareResults';
import PrintResults from '../../ui/PrintResults';
import { useCalculatorBase } from '../../../hooks/useCalculatorBase';
export default function BodyFatCalculator() {
  const { inputs, result, updateInput, setInputs } = useCalculatorBase<
    BodyFatInputs,
    ReturnType<typeof calculateBodyFat>
  >({
    slug: 'calc-bodyfat-inputs',
    defaults: getDefaultInputs,
    compute: calculateBodyFat,
  });

  const handleUnitChange = (system: UnitSystem) => {
    setInputs((prev) => convertUnits(prev, system));
  };

  const metric = inputs.unitSystem === 'metric';

  const categoryColors: Record<string, string> = {
    blue: 'bg-blue-100 text-blue-800 border-blue-200',
    green: 'bg-green-100 text-green-800 border-green-200',
    yellow: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    red: 'bg-red-100 text-red-800 border-red-200',
  };

  const shareText = `My estimated body fat: ${result.bodyFatPct}% (${result.category})`;

  return (
    <ThemeProvider defaultColor="blue">
      <Card variant="elevated">
        <CalculatorHeader
          title="Body Fat Calculator"
          subtitle="Estimate body fat percentage using the U.S. Navy method"
        />

        <div class="p-6 space-y-6">
          <ButtonGroup
            options={[
              { value: 'metric', label: 'Metric (cm)' },
              { value: 'imperial', label: 'Imperial (inches)' },
            ]}
            value={inputs.unitSystem}
            onChange={(v) => handleUnitChange(v as UnitSystem)}
          />

          <div>
            <Label>Sex</Label>
            <ButtonGroup
              options={[
                { value: 'male', label: 'Male' },
                { value: 'female', label: 'Female' },
              ]}
              value={inputs.sex}
              onChange={(v) => updateInput('sex', v as Sex)}
            />
          </div>

          {/* Height */}
          {inputs.unitSystem === 'metric' ? (
            <div>
              <Label htmlFor="heightCm" required>
                Height (cm)
              </Label>
              <Input
                id="heightCm"
                type="number"
                value={inputs.heightCm}
                onChange={(e) => updateInput('heightCm', Number(e.currentTarget.value))}
                min={100}
                max={250}
              />
            </div>
          ) : (
            <Grid cols={2}>
              <div>
                <Label htmlFor="heightFeet" required>
                  Height (feet)
                </Label>
                <Input
                  id="heightFeet"
                  type="number"
                  value={inputs.heightFeet}
                  onChange={(e) => updateInput('heightFeet', Number(e.currentTarget.value))}
                  min={3}
                  max={8}
                />
              </div>
              <div>
                <Label htmlFor="heightInches" required>
                  Height (inches)
                </Label>
                <Input
                  id="heightInches"
                  type="number"
                  value={inputs.heightInches}
                  onChange={(e) => updateInput('heightInches', Number(e.currentTarget.value))}
                  min={0}
                  max={11}
                />
              </div>
            </Grid>
          )}

          {/* Measurements */}
          <Grid cols={2}>
            <div>
              <Label htmlFor="waist" required>
                Waist ({inputs.unitSystem === 'metric' ? 'cm' : 'inches'})
              </Label>
              <Input
                id="waist"
                type="number"
                value={inputs.unitSystem === 'metric' ? inputs.waistCm : inputs.waistInches}
                onChange={(e) =>
                  updateInput(
                    inputs.unitSystem === 'metric' ? 'waistCm' : 'waistInches',
                    Number(e.currentTarget.value)
                  )
                }
                min={metric ? 40 : 16}
                max={metric ? 200 : 80}
              />
              <p class="text-xs text-gray-500 mt-1">Measure at navel level</p>
            </div>
            <div>
              <Label htmlFor="neck" required>
                Neck ({inputs.unitSystem === 'metric' ? 'cm' : 'inches'})
              </Label>
              <Input
                id="neck"
                type="number"
                value={inputs.unitSystem === 'metric' ? inputs.neckCm : inputs.neckInches}
                onChange={(e) =>
                  updateInput(
                    inputs.unitSystem === 'metric' ? 'neckCm' : 'neckInches',
                    Number(e.currentTarget.value)
                  )
                }
                min={metric ? 20 : 8}
                max={metric ? 60 : 24}
              />
              <p class="text-xs text-gray-500 mt-1">Measure below larynx</p>
            </div>
          </Grid>

          {inputs.sex === 'female' && (
            <div>
              <Label htmlFor="hip" required>
                Hip ({inputs.unitSystem === 'metric' ? 'cm' : 'inches'})
              </Label>
              <Input
                id="hip"
                type="number"
                value={inputs.unitSystem === 'metric' ? inputs.hipCm : inputs.hipInches}
                onChange={(e) =>
                  updateInput(
                    inputs.unitSystem === 'metric' ? 'hipCm' : 'hipInches',
                    Number(e.currentTarget.value)
                  )
                }
                min={metric ? 50 : 20}
                max={metric ? 200 : 80}
              />
              <p class="text-xs text-gray-500 mt-1">Measure at widest point</p>
            </div>
          )}

          <Divider />

          {/* Results */}
          <ResultCard
            label="Estimated Body Fat"
            value={result.valid ? `${result.bodyFatPct}%` : '-'}
            subtitle={
              result.valid
                ? result.category
                : 'Enter every size. The waist must be larger than the neck.'
            }
          />

          {/* Category reference */}
          <div>
            <h3 class="text-lg font-semibold text-[var(--color-cream)] mb-3">
              Body Fat Categories
            </h3>
            <div class="space-y-2">
              {BODY_FAT_CATEGORIES.map((cat) => {
                const range = inputs.sex === 'male' ? cat.maleRange : cat.femaleRange;
                const isActive = cat.name === result.category;
                return (
                  <div
                    key={cat.name}
                    class={`flex justify-between items-center px-4 py-2 rounded-lg border ${
                      isActive
                        ? categoryColors[cat.color] + ' font-semibold'
                        : 'bg-gray-50 border-gray-100 text-gray-600'
                    }`}
                  >
                    <span>
                      {cat.name}
                      {isActive ? ' ←' : ''}
                    </span>
                    <span>{range[1] < 100 ? `${range[0]}% – ${range[1]}%` : `${range[0]}%+`}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <Alert variant="info">
            <strong>How to measure:</strong> Use a flexible tape measure. Waist: at navel, standing
            relaxed. Neck: just below the Adam's apple. Hips (women): at the widest point. Measure
            twice and average.
          </Alert>

          {result.valid && (
            <div class="flex gap-3 flex-wrap">
              <ShareResults result={shareText} calculatorName="Body Fat Calculator Results" />
              <PrintResults
                title="Body Fat Calculator Results"
                results={[
                  { label: 'Body Fat', value: `${result.bodyFatPct}%` },
                  { label: 'Category', value: result.category },
                ]}
              />
            </div>
          )}
        </div>
      </Card>
    </ThemeProvider>
  );
}
