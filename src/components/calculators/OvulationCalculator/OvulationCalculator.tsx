/**
 * Ovulation Calculator - Preact Component
 */
import { calculateOvulation } from './calculations';
import { getDefaultInputs, type OvulationInputs } from './types';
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
  Alert,
} from '../../ui';
import ShareResults from '../../ui/ShareResults';
import PrintResults from '../../ui/PrintResults';
import { useCalculatorBase } from '../../../hooks/useCalculatorBase';
import { localToday, toIsoDate } from '../../../lib/calendarDate';
function formatDate(dateStr: string): string {
  const d = new Date(dateStr + 'T12:00:00');
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function OvulationCalculator() {
  const { inputs, result, updateInput } = useCalculatorBase<
    OvulationInputs,
    ReturnType<typeof calculateOvulation>
  >({
    slug: 'calc-ovulation-inputs',
    defaults: getDefaultInputs,
    compute: calculateOvulation,
  });

  const today = toIsoDate(localToday());
  const dateNote =
    result.lastPeriodDate > today
      ? 'This date is in the future. Enter the first day of a period that has started.'
      : result.nextPeriodDate < today
        ? 'This date is more than one cycle ago. Enter your latest period to see the dates to come.'
        : '';

  const shareText = `Estimated ovulation: ${formatDate(result.ovulationDate)}. Fertile window: ${formatDate(result.fertileWindowStart)} – ${formatDate(result.fertileWindowEnd)}`;

  return (
    <ThemeProvider defaultColor="blue">
      <Card variant="elevated">
        <CalculatorHeader
          title="Ovulation Calculator"
          subtitle="Estimate your fertile window and ovulation date"
        />

        <div class="p-6 space-y-6">
          <Grid responsive={{ sm: 1, md: 2 }}>
            <div>
              <Label htmlFor="lastPeriodDate" required>
                First Day of Last Period
              </Label>
              <Input
                id="lastPeriodDate"
                type="date"
                value={inputs.lastPeriodDate}
                onChange={(e) => updateInput('lastPeriodDate', e.currentTarget.value)}
              />
              {result.lastPeriodDate !== inputs.lastPeriodDate && (
                <p class="text-xs text-gray-500 mt-1">
                  No date yet. The example below uses {formatDate(result.lastPeriodDate)}.
                </p>
              )}
              {dateNote && <p class="text-xs text-amber-300 mt-1">{dateNote}</p>}
            </div>
            <div>
              <Label htmlFor="cycleLength" required>
                Average Cycle Length (days)
              </Label>
              <Input
                id="cycleLength"
                type="number"
                value={inputs.cycleLength}
                onChange={(e) => updateInput('cycleLength', Number(e.currentTarget.value))}
                min={21}
                max={45}
              />
              <p class="text-xs text-gray-500 mt-1">
                {result.cycleLength === inputs.cycleLength
                  ? 'Typical range: 21–35 days'
                  : `The calculator takes 21 to 45 days. It now uses ${result.cycleLength} days.`}
              </p>
            </div>
          </Grid>

          <Divider />

          {/* Current cycle results */}
          <ResultCard
            label="Estimated Ovulation Date"
            value={formatDate(result.ovulationDate)}
            subtitle="Most fertile day"
          />

          <Grid cols={2}>
            <MetricCard
              label="Fertile Window"
              value={`${formatDate(result.fertileWindowStart)}`}
              sublabel={`to ${formatDate(result.fertileWindowEnd)}`}
            />
            <MetricCard
              label="Next Period"
              value={formatDate(result.nextPeriodDate)}
              sublabel="Expected start date"
            />
          </Grid>

          {/* Upcoming cycles */}
          <div>
            <h3 class="text-lg font-semibold text-[var(--color-cream)] mb-3">Upcoming Cycles</h3>
            <div class="space-y-3">
              {result.upcomingCycles.map((cycle, i) => (
                <div key={i} class="bg-gray-50 rounded-lg p-4 border border-gray-200">
                  <div class="flex justify-between items-center mb-1">
                    <span class="font-medium text-gray-700">Cycle {i + 2}</span>
                    <span class="text-sm text-gray-500">
                      Next period: {formatDate(cycle.nextPeriodDate)}
                    </span>
                  </div>
                  <div class="text-sm text-gray-600">
                    <span class="text-blue-600 font-medium">Ovulation:</span>{' '}
                    {formatDate(cycle.ovulationDate)}
                    {' · '}
                    <span class="text-pink-600 font-medium">Fertile:</span>{' '}
                    {formatDate(cycle.start)} – {formatDate(cycle.end)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <Alert variant="info">
            <strong>Note:</strong> This calculator provides estimates based on average cycle
            patterns. Actual ovulation can vary. Do not use this as birth control: the dates are
            only an estimate. To plan a pregnancy, ovulation predictor kits (OPKs) or basal body
            temperature tracking give more accuracy.
          </Alert>

          <div class="flex gap-3 flex-wrap">
            <ShareResults result={shareText} calculatorName="Ovulation Calculator Results" />
            <PrintResults
              title="Ovulation Calculator Results"
              results={[
                { label: 'Estimated Ovulation', value: formatDate(result.ovulationDate) },
                {
                  label: 'Fertile Window',
                  value: `${formatDate(result.fertileWindowStart)} - ${formatDate(result.fertileWindowEnd)}`,
                },
                { label: 'Next Period', value: formatDate(result.nextPeriodDate) },
              ]}
            />
          </div>
        </div>
      </Card>
    </ThemeProvider>
  );
}
