/**
 * Raise Calculator - React Component
 *
 * Interactive calculator for showing the long-term value of a raise.
 * Uses the design system components.
 */
import { calculateRaise, formatCurrency } from './calculations';
import { getDefaultInputs, type RaiseCalculatorInputs, type RaiseCalculatorResult } from './types';
import { type Currency, getCurrencySymbol, getInitialCurrency } from '../../../lib/regions';
import {
  ThemeProvider,
  Card,
  CalculatorHeader,
  CurrencySelector,
  Label,
  Input,
  Slider,
  Grid,
  Divider,
  ResultCard,
  MetricCard,
  Alert,
} from '../../ui';
import ShareResults from '../../ui/ShareResults';
import { useCalculatorState } from '../../../hooks/useCalculatorBase';
/** Show the percent that the sum uses; the fields step by half a percent. */
const toPercent = (rate: number): number => Math.round(rate * 10000) / 100;

export default function RaiseCalculator() {
  const { inputs, result, updateInput, setInputs } = useCalculatorState<
    RaiseCalculatorInputs,
    RaiseCalculatorResult
  >({
    defaults: () => getDefaultInputs(getInitialCurrency()),
    compute: calculateRaise,
  });

  const currencySymbol = getCurrencySymbol(inputs.currency);

  // Handle currency change
  const handleCurrencyChange = (newCurrency: Currency) => {
    setInputs(getDefaultInputs(newCurrency));
  };

  // Quick raise percentage buttons
  const raisePresets = [3, 5, 10, 15, 20];

  return (
    <ThemeProvider defaultColor="green">
      <Card variant="elevated">
        {/* Header */}
        <CalculatorHeader
          title="Calculate Your Raise Value"
          subtitle="See the long-term impact of a salary increase"
          actions={<CurrencySelector value={inputs.currency} onChange={handleCurrencyChange} />}
        />

        <div className="p-6 md:p-8">
          {/* Input Section */}
          <div className="space-y-6 mb-8">
            {/* Current Salary */}
            <div>
              <Label htmlFor="currentSalary" required>
                Current Annual Salary
              </Label>
              <Input
                id="currentSalary"
                variant="currency"
                currencySymbol={currencySymbol}
                min={0}
                step={1000}
                value={inputs.currentSalary}
                onChange={(e) => updateInput('currentSalary', Number(e.currentTarget.value))}
              />
            </div>

            {/* Raise Percentage */}
            <div>
              <Slider
                label="Raise Percentage"
                value={Math.round(inputs.raisePercentage * 100)}
                onChange={(value) => updateInput('raisePercentage', value / 100)}
                min={1}
                max={30}
                showValue
                labels={{
                  min: '1%',
                  mid: '15%',
                  max: '30%',
                  current: (v) => `${v}%`,
                }}
              />
              <div className="flex flex-wrap gap-2 mt-3">
                {raisePresets.map((pct) => (
                  <button
                    key={pct}
                    onClick={() => updateInput('raisePercentage', pct / 100)}
                    className={`px-3 py-1.5 rounded-lg text-sm transition-all ${
                      Math.round(inputs.raisePercentage * 100) === pct
                        ? 'bg-green-600 text-white font-medium'
                        : 'bg-[var(--color-night)] text-[var(--color-cream)] hover:bg-white/10'
                    }`}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
            </div>

            {/* Years to Retirement */}
            <Slider
              label="Years Until Retirement"
              value={inputs.yearsToRetirement}
              onChange={(value) => updateInput('yearsToRetirement', value)}
              min={5}
              max={40}
              showValue
              labels={{
                min: '5 years',
                mid: '20 years',
                max: '40 years',
                current: (v) => `${v} years`,
              }}
            />

            {/* Advanced Settings */}
            <Grid responsive={{ sm: 1, md: 2 }} gap="lg">
              <div>
                <Label htmlFor="investmentReturn">Investment Return Rate</Label>
                <Input
                  id="investmentReturn"
                  variant="percentage"
                  min={0}
                  max={15}
                  step={0.5}
                  value={toPercent(inputs.investmentReturn)}
                  onChange={(e) =>
                    updateInput('investmentReturn', Number(e.currentTarget.value) / 100)
                  }
                />
                <p className="text-sm text-[var(--color-muted)] mt-1">
                  7% is typical for stock market
                </p>
              </div>

              <div>
                <Label htmlFor="annualGrowthRate">Annual Salary Growth</Label>
                <Input
                  id="annualGrowthRate"
                  variant="percentage"
                  min={0}
                  max={10}
                  step={0.5}
                  value={toPercent(inputs.annualGrowthRate)}
                  onChange={(e) =>
                    updateInput('annualGrowthRate', Number(e.currentTarget.value) / 100)
                  }
                />
                <p className="text-sm text-[var(--color-muted)] mt-1">
                  3% is typical for most careers
                </p>
              </div>
            </Grid>
          </div>

          <Divider />

          {/* Results Section */}
          <div className="space-y-6">
            {/* Primary Result */}
            <ResultCard
              label="Lifetime Value of This Raise"
              value={formatCurrency(result.lifetimeValue, result.currency)}
              subtitle={`Over ${inputs.yearsToRetirement} years, before tax`}
              footer={
                <>
                  If you invest all of it before tax at {toPercent(inputs.investmentReturn)}%:{' '}
                  <span className="font-semibold text-green-600">
                    {formatCurrency(result.investedValue, result.currency)}
                  </span>
                </>
              }
            />

            {/* Immediate Impact */}
            <Grid responsive={{ sm: 2, md: 4 }} gap="md">
              <MetricCard
                label="New Salary"
                value={formatCurrency(result.newSalary, result.currency)}
                sublabel="per year"
              />
              <MetricCard
                label="Annual Raise"
                value={formatCurrency(result.raiseAmount, result.currency)}
                sublabel={`+${Math.round(inputs.raisePercentage * 100)}%`}
                valueColor="success"
              />
              <MetricCard
                label="Monthly Raise"
                value={formatCurrency(result.monthlyRaise, result.currency)}
                sublabel="a month, before tax"
              />
              <MetricCard
                label="Hourly Equivalent"
                value={formatCurrency(result.hourlyEquivalent, result.currency, 2)}
                sublabel="per hour worked"
              />
            </Grid>

            {/* Growth Over Time */}
            <div className="bg-[var(--color-night)] rounded-xl p-4 sm:p-6">
              <h3 className="text-sm font-semibold text-[var(--color-cream)] uppercase tracking-wider mb-4">
                Value Over Time
              </h3>
              <div className="space-y-4">
                {[5, 10, 15, 20, 25, 30]
                  .filter((year) => year < inputs.yearsToRetirement)
                  .concat(inputs.yearsToRetirement)
                  .map((year) => {
                    const yearData = result.yearlyBreakdown[year - 1];
                    if (!yearData) return null;
                    return (
                      <div
                        key={year}
                        className="flex flex-wrap items-center justify-between gap-x-3"
                      >
                        <span className="text-[var(--color-subtle)]">After {year} years</span>
                        <div className="ml-auto text-right">
                          <span className="font-medium text-[var(--color-cream)]">
                            {formatCurrency(yearData.cumulativeIncome, result.currency)}
                          </span>
                          <span className="text-[var(--color-muted)] mx-2">→</span>
                          <span className="font-medium text-green-600">
                            {formatCurrency(yearData.investedValue, result.currency)}
                          </span>
                          <span className="text-xs text-[var(--color-muted)] ml-1">invested</span>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>

            {/* Perspective */}
            <div className="bg-green-50 rounded-xl p-6">
              <h3 className="text-sm font-semibold text-green-700 uppercase tracking-wider mb-3">
                Put It In Perspective
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-green-800">
                <div>
                  <span className="font-medium">Per week:</span>{' '}
                  {formatCurrency(result.raiseAmount / 52, result.currency, 2)} extra
                </div>
                <div>
                  <span className="font-medium">Per day:</span>{' '}
                  {formatCurrency(result.raiseAmount / 260, result.currency, 2)} extra
                </div>
                <div>
                  <span className="font-medium">Per paycheck (bi-weekly):</span>{' '}
                  {formatCurrency(result.raiseAmount / 26, result.currency, 2)}
                </div>
                <div>
                  <span className="font-medium">5-year cumulative:</span>{' '}
                  {formatCurrency(
                    result.yearlyBreakdown[Math.min(4, inputs.yearsToRetirement - 1)]
                      ?.cumulativeIncome || 0,
                    result.currency
                  )}
                </div>
              </div>
            </div>

            {/* Tips */}
            <Alert variant="tip" title="Negotiation tip:">
              A 3% raise on a {formatCurrency(60000, result.currency)} salary is worth about{' '}
              {formatCurrency(48000, result.currency)} before tax over 20 years, if pay grows 3% a
              year. More if invested.
            </Alert>

            {/* Share Results */}
            <div className="flex justify-center pt-4">
              <ShareResults
                result={`My ${Math.round(inputs.raisePercentage * 100)}% raise: ${formatCurrency(result.raiseAmount, result.currency)}/year (${formatCurrency(result.monthlyRaise, result.currency)}/month) - Lifetime value: ${formatCurrency(result.lifetimeValue, result.currency)}`}
                calculatorName="Raise Calculator"
              />
            </div>
          </div>
        </div>
      </Card>
    </ThemeProvider>
  );
}
