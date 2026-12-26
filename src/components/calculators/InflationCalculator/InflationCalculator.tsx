/**
 * Inflation Calculator - React Component
 */

import { useMemo } from 'preact/hooks';
import {
  calculateInflation,
  formatCurrency,
  formatPercent,
  getDecadeAverages,
} from './calculations';
import {
  DEFAULT_INFLATION_RATE,
  FIRST_YEAR,
  getDefaultInputs,
  MIN_YEAR,
  MAX_YEAR,
  LAST_YEAR,
  type InflationInputs,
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
  Alert,
  Checkbox,
} from '../../ui';
import { plural } from '../../../lib/plural';
import ShareResults from '../../ui/ShareResults';
import { useCalculatorState } from '../../../hooks/useCalculatorBase';

export default function InflationCalculator() {
  const { inputs, result, updateInput } = useCalculatorState<
    InflationInputs,
    ReturnType<typeof calculateInflation>
  >({
    defaults: () => getDefaultInputs(),
    compute: calculateInflation,
  });

  const decadeAverages = useMemo(() => getDecadeAverages(), []);

  const isForward = inputs.endYear >= inputs.startYear;
  const hasYears = inputs.startYear >= FIRST_YEAR && inputs.endYear >= FIRST_YEAR;
  const outOfRange =
    !inputs.useCustomRate &&
    [inputs.startYear, inputs.endYear].some((year) => year < MIN_YEAR || year > MAX_YEAR);

  return (
    <ThemeProvider defaultColor="yellow">
      <Card variant="elevated">
        <CalculatorHeader
          title="Inflation Calculator"
          subtitle="Calculate purchasing power over time"
        />

        <div className="p-6 md:p-8">
          <div className="space-y-6 mb-8">
            {/* Amount Input */}
            <div>
              <Label htmlFor="amount" required>
                Amount
              </Label>
              <Input
                id="amount"
                variant="currency"
                currencySymbol="$"
                type="number"
                min={0}
                step={100}
                value={inputs.amount}
                onChange={(e) => updateInput('amount', Number(e.currentTarget.value))}
              />
            </div>

            {/* Year Inputs */}
            <Grid responsive={{ sm: 1, md: 2 }} gap="lg">
              <div>
                <Label htmlFor="startYear" required>
                  From Year
                </Label>
                <Input
                  id="startYear"
                  type="number"
                  min={MIN_YEAR}
                  max={MAX_YEAR}
                  value={inputs.startYear}
                  onChange={(e) =>
                    updateInput('startYear', Math.min(Number(e.currentTarget.value), LAST_YEAR))
                  }
                />
              </div>
              <div>
                <Label htmlFor="endYear" required>
                  To Year
                </Label>
                <Input
                  id="endYear"
                  type="number"
                  min={MIN_YEAR}
                  max={MAX_YEAR}
                  value={inputs.endYear}
                  onChange={(e) =>
                    updateInput('endYear', Math.min(Number(e.currentTarget.value), LAST_YEAR))
                  }
                />
              </div>
            </Grid>

            {/* Custom Rate Toggle */}
            <div className="bg-[var(--color-night)] rounded-xl p-4">
              <Checkbox
                id="useCustomRate"
                label="Use custom inflation rate instead of historical data"
                checked={inputs.useCustomRate}
                onChange={(checked) => updateInput('useCustomRate', checked)}
              />
              {inputs.useCustomRate && (
                <div className="mt-4">
                  <Label htmlFor="customRate">Annual Inflation Rate (%)</Label>
                  <Input
                    id="customRate"
                    variant="percentage"
                    type="number"
                    min={-10}
                    max={50}
                    step={0.1}
                    value={inputs.customRate}
                    onChange={(e) =>
                      updateInput('customRate', Math.min(Number(e.currentTarget.value), 100))
                    }
                  />
                </div>
              )}
            </div>
          </div>

          <Divider />

          {/* Results */}
          <div className="space-y-6">
            {hasYears ? (
              <>
                {outOfRange && (
                  <Alert variant="warning" title="No data for that year">
                    The price data runs from {MIN_YEAR} to {MAX_YEAR}. For other years this result
                    uses a guess of {DEFAULT_INFLATION_RATE}% a year.
                  </Alert>
                )}

                <ResultCard
                  label={`${formatCurrency(inputs.amount)} in ${inputs.startYear} ${isForward ? 'equals' : 'was worth'}`}
                  value={formatCurrency(result.adjustedAmount)}
                  subtitle={`in ${inputs.endYear} dollars`}
                  footer={
                    <>
                      {plural(result.yearsElapsed, 'year')}, {formatPercent(result.totalInflation)}{' '}
                      total change
                    </>
                  }
                />

                {/* Key Metrics */}
                <Grid responsive={{ sm: 2, md: 4 }} gap="md">
                  <MetricCard
                    label="Original Amount"
                    value={formatCurrency(result.originalAmount)}
                    sublabel={`in ${inputs.startYear}`}
                  />
                  <MetricCard
                    label="Adjusted Amount"
                    value={formatCurrency(result.adjustedAmount)}
                    sublabel={`in ${inputs.endYear}`}
                    valueColor="themed"
                  />
                  <MetricCard
                    label={isForward ? 'Total Inflation' : 'Total Change'}
                    value={formatPercent(result.totalInflation)}
                    sublabel={`over ${plural(result.yearsElapsed, 'year')}`}
                    valueColor={result.totalInflation > 0 ? 'error' : 'success'}
                  />
                  <MetricCard
                    label={isForward ? 'Avg. Annual Rate' : 'Avg. Annual Change'}
                    value={formatPercent(result.averageAnnualRate)}
                    sublabel="compound rate"
                  />
                </Grid>

                {/* Purchasing Power Visual */}
                {isForward && result.purchasingPowerLost > 0 && (
                  <div className="bg-[var(--color-night)] rounded-xl p-6">
                    <h3 className="text-sm font-semibold text-[var(--color-cream)] uppercase tracking-wider mb-4">
                      Purchasing Power Lost
                    </h3>
                    <div className="mb-2">
                      <div className="flex justify-between text-sm mb-1">
                        <span>
                          What {formatCurrency(inputs.amount)} buys in {inputs.endYear} vs{' '}
                          {inputs.startYear}
                        </span>
                        <span className="text-red-400">
                          -{result.purchasingPowerLost.toFixed(1)}%
                        </span>
                      </div>
                      <div className="w-full bg-green-900/50 rounded-full h-6 overflow-hidden">
                        <div
                          className="h-full bg-red-500/70 rounded-r-full transition-all"
                          style={{
                            width: `${Math.min(result.purchasingPowerLost, 100)}%`,
                            marginLeft: 'auto',
                          }}
                        />
                      </div>
                    </div>
                    <p className="text-sm text-[var(--color-muted)] mt-3">
                      You would need {formatCurrency(result.adjustedAmount)} in {inputs.endYear} to
                      have the same purchasing power as {formatCurrency(inputs.amount)} in{' '}
                      {inputs.startYear}.
                    </p>
                  </div>
                )}
              </>
            ) : (
              <Alert variant="info" title="Enter a year">
                Use a From Year and a To Year of {FIRST_YEAR} or later, with four digits.
              </Alert>
            )}

            {/* Historical Decade Averages */}
            <div className="bg-[var(--color-night)] rounded-xl p-6">
              <h3 className="text-sm font-semibold text-[var(--color-cream)] uppercase tracking-wider mb-4">
                US Inflation by Decade
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                {decadeAverages.map((d) => (
                  <div
                    key={d.decade}
                    className={`text-center p-3 rounded-lg ${
                      d.rate > 5
                        ? 'bg-red-900/30'
                        : d.rate > 3
                          ? 'bg-amber-900/30'
                          : 'bg-green-900/30'
                    }`}
                  >
                    <p
                      className={`text-lg font-bold ${
                        d.rate > 5
                          ? 'text-red-400'
                          : d.rate > 3
                            ? 'text-amber-400'
                            : 'text-green-400'
                      }`}
                    >
                      {d.rate.toFixed(1)}%
                    </p>
                    <p className="text-xs text-[var(--color-muted)]">{d.decade}</p>
                  </div>
                ))}
              </div>
              <p className="text-xs text-[var(--color-muted)] mt-3">
                Average annual inflation rate per decade. The 1970s had the highest inflation
                (stagflation era).
              </p>
            </div>

            {/* Tips */}
            <Alert variant="tip" title="Understanding Inflation:">
              Inflation measures how much prices increase over time, reducing purchasing power. The
              Federal Reserve targets 2% annual inflation. Prices rose about 2.7% a year from 1920
              to {MAX_YEAR}. High inflation (1970s-80s) and deflation (Great Depression) are both
              economically challenging.
            </Alert>

            {/* Share */}
            {hasYears && (
              <div className="flex justify-center pt-4">
                <ShareResults
                  result={`${formatCurrency(inputs.amount)} in ${inputs.startYear} = ${formatCurrency(result.adjustedAmount)} in ${inputs.endYear} (${formatPercent(result.totalInflation)} ${isForward ? 'inflation' : 'change'} over ${plural(result.yearsElapsed, 'year')})`}
                  calculatorName="Inflation Calculator"
                />
              </div>
            )}
          </div>
        </div>
      </Card>
    </ThemeProvider>
  );
}
