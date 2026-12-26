/**
 * Tip Calculator - React Component
 *
 * Interactive calculator for tips with bill splitting.
 * Uses the design system components.
 */
import { calculateTip, formatCurrency } from './calculations';
import {
  getDefaultInputs,
  TIP_OPTIONS,
  type TipCalculatorInputs,
  type TipCalculatorResult,
} from './types';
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
import PrintResults from '../../ui/PrintResults';
import { useCalculatorBase } from '../../../hooks/useCalculatorBase';
/** 0.125 is 12.5; one decimal keeps the half percents and drops float noise. */
const toPercent = (tip: number): number => Math.round(tip * 1000) / 10;

export default function TipCalculator() {
  const { inputs, result, updateInput, setInputs } = useCalculatorBase<
    TipCalculatorInputs,
    TipCalculatorResult
  >({
    slug: 'calc-tip-inputs',
    defaults: () => getDefaultInputs(getInitialCurrency()),
    compute: calculateTip,
  });

  const currencySymbol = getCurrencySymbol(inputs.currency);

  // Handle currency change
  const handleCurrencyChange = (newCurrency: Currency) => {
    setInputs(getDefaultInputs(newCurrency));
  };

  // Quick tip selection
  const selectTipPercentage = (percentage: number) => {
    updateInput('tipPercentage', percentage);
  };

  return (
    <ThemeProvider defaultColor="green">
      <Card variant="elevated">
        {/* Header */}
        <CalculatorHeader
          title="Calculate Your Tip"
          subtitle="Quick tip calculation with bill splitting"
          actions={<CurrencySelector value={inputs.currency} onChange={handleCurrencyChange} />}
        />

        <div className="p-6 md:p-8">
          {/* Input Section */}
          <div className="space-y-6 mb-8">
            {/* Bill Amount */}
            <div>
              <Label htmlFor="billAmount" required>
                Bill Amount
              </Label>
              <Input
                id="billAmount"
                variant="currency"
                currencySymbol={currencySymbol}
                min={0}
                step={0.01}
                value={inputs.billAmount}
                onChange={(e) => updateInput('billAmount', Number(e.currentTarget.value))}
              />
            </div>

            {/* Tip Percentage Slider */}
            <div>
              <Slider
                label="Tip Percentage"
                value={toPercent(inputs.tipPercentage)}
                step={0.5}
                onChange={(value) => updateInput('tipPercentage', value / 100)}
                min={0}
                max={50}
                showValue
                labels={{
                  min: '0%',
                  mid: '25%',
                  max: '50%',
                  current: (v) => `${v}%`,
                }}
              />
            </div>

            {/* Quick Tip Buttons */}
            <div role="group" aria-label="Quick tip percentage selection">
              <p id="quick-select-label" className="text-sm text-[var(--color-subtle)] mb-2">
                Quick select:
              </p>
              <div
                className="flex flex-wrap gap-2"
                role="radiogroup"
                aria-labelledby="quick-select-label"
              >
                {TIP_OPTIONS[inputs.currency].map(toPercent).map((pct) => (
                  <button
                    key={pct}
                    role="radio"
                    aria-checked={toPercent(inputs.tipPercentage) === pct}
                    onClick={() => selectTipPercentage(pct / 100)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                      toPercent(inputs.tipPercentage) === pct
                        ? 'bg-green-600 text-white'
                        : 'bg-[var(--color-night)] text-[var(--color-cream)] hover:bg-white/10'
                    }`}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
            </div>

            {/* Split Count */}
            <div>
              <Label htmlFor="splitCount">Split Between</Label>
              <div
                className="flex items-center gap-4"
                role="group"
                aria-label="Number of people to split bill"
              >
                <button
                  onClick={() => updateInput('splitCount', Math.max(1, inputs.splitCount - 1))}
                  aria-label="Decrease number of people"
                  className="w-12 h-12 rounded-full bg-[var(--color-night)] hover:bg-white/10 text-xl font-bold text-[var(--color-cream)] transition-all disabled:opacity-50"
                  disabled={inputs.splitCount <= 1}
                >
                  −
                </button>
                <div className="flex-1 text-center" aria-live="polite">
                  <span className="text-3xl font-bold text-[var(--color-cream)]">
                    {inputs.splitCount}
                  </span>
                  <span className="text-[var(--color-muted)] ml-2">
                    {inputs.splitCount === 1 ? 'person' : 'people'}
                  </span>
                </div>
                <button
                  onClick={() => updateInput('splitCount', Math.min(20, inputs.splitCount + 1))}
                  aria-label="Increase number of people"
                  className="w-12 h-12 rounded-full bg-[var(--color-night)] hover:bg-white/10 text-xl font-bold text-[var(--color-cream)] transition-all disabled:opacity-50"
                  disabled={inputs.splitCount >= 20}
                >
                  +
                </button>
              </div>
            </div>
          </div>

          <Divider />

          {/* Results Section */}
          <div className="space-y-6">
            {/* Primary Result */}
            <ResultCard
              label={inputs.splitCount > 1 ? 'Each Person Pays' : 'Total With Tip'}
              value={formatCurrency(
                inputs.splitCount > 1 ? result.perPersonTotal : result.totalAmount,
                result.currency
              )}
              subtitle={`${toPercent(inputs.tipPercentage)}% tip included`}
              footer={
                inputs.splitCount > 1 ? (
                  <>
                    Total bill:{' '}
                    <span className="font-semibold">
                      {formatCurrency(result.totalAmount, result.currency)}
                    </span>
                    , shares rounded up to the cent
                  </>
                ) : undefined
              }
            />

            {/* Breakdown */}
            <Grid responsive={{ sm: 2, md: 4 }} gap="md">
              <MetricCard
                label="Bill Amount"
                value={formatCurrency(
                  inputs.splitCount > 1 ? result.perPersonBill : inputs.billAmount,
                  result.currency
                )}
                sublabel={inputs.splitCount > 1 ? 'per person' : 'before tip'}
              />
              <MetricCard
                label="Tip Amount"
                value={formatCurrency(
                  inputs.splitCount > 1 ? result.perPersonTip : result.tipAmount,
                  result.currency
                )}
                sublabel={
                  inputs.splitCount > 1 ? 'per person' : `${toPercent(inputs.tipPercentage)}%`
                }
                valueColor="success"
              />
              <MetricCard
                label="Total Tip"
                value={formatCurrency(result.tipAmount, result.currency)}
                sublabel="for table"
              />
              <MetricCard
                label="Grand Total"
                value={formatCurrency(result.totalAmount, result.currency)}
                sublabel="bill + tip"
              />
            </Grid>

            {/* Tip Suggestions Table */}
            <div className="bg-[var(--color-night)] rounded-xl p-4 sm:p-6">
              <h3 className="text-sm font-semibold text-[var(--color-cream)] uppercase tracking-wider mb-4">
                Quick Reference
              </h3>
              <div
                className="overflow-x-auto"
                tabIndex={0}
                role="region"
                aria-label="Table, scrolls sideways"
              >
                <table className="w-full text-xs sm:text-sm" aria-label="Compare tip percentages">
                  <thead>
                    <tr className="text-[var(--color-muted)] text-xs uppercase tracking-wider">
                      <th scope="col" className="text-left py-2">
                        Tip %
                      </th>
                      <th scope="col" className="text-right py-2 pl-2">
                        Tip
                      </th>
                      <th scope="col" className="text-right py-2 pl-2">
                        Total
                      </th>
                      {inputs.splitCount > 1 && (
                        <th scope="col" className="text-right py-2 pl-2">
                          Per Person
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {result.suggestions.map((suggestion) => (
                      <tr
                        key={suggestion.percentage}
                        tabIndex={0}
                        role="button"
                        aria-pressed={suggestion.percentage === inputs.tipPercentage}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            selectTipPercentage(suggestion.percentage);
                          }
                        }}
                        className={`${
                          suggestion.percentage === inputs.tipPercentage
                            ? 'bg-green-900/40 font-medium text-green-400'
                            : 'hover:bg-white/5 focus:bg-white/5'
                        } cursor-pointer transition-colors focus:outline-none focus:ring-2 focus:ring-green-500/50`}
                        onClick={() => selectTipPercentage(suggestion.percentage)}
                      >
                        <td className="py-2">{toPercent(suggestion.percentage)}%</td>
                        <td className="text-right py-2 pl-2 tabular-nums">
                          {formatCurrency(suggestion.tipAmount, result.currency)}
                        </td>
                        <td className="text-right py-2 pl-2 tabular-nums">
                          {formatCurrency(suggestion.totalAmount, result.currency)}
                        </td>
                        {inputs.splitCount > 1 && (
                          <td className="text-right py-2 pl-2 tabular-nums">
                            {formatCurrency(suggestion.perPerson, result.currency)}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Tips */}
            <Alert variant="tip" title="Tipping etiquette:">
              In the US: 15% for adequate service, 18% for good, 20% for excellent and 25%+ for
              exceptional. Servers there rely on tips. In the UK 10% to 12.5% is usual, and in much
              of Europe 5% to 10% on top of the service already in the price.
            </Alert>

            {/* Share & Print Results */}
            <div className="flex justify-center gap-3 pt-4">
              <ShareResults
                result={
                  inputs.splitCount > 1
                    ? `Tip: ${formatCurrency(result.tipAmount, result.currency)} (${toPercent(inputs.tipPercentage)}%) - Each person pays ${formatCurrency(result.perPersonTotal, result.currency)}`
                    : `Tip: ${formatCurrency(result.tipAmount, result.currency)} (${toPercent(inputs.tipPercentage)}%) - Total: ${formatCurrency(result.totalAmount, result.currency)}`
                }
                calculatorName="Tip Calculator"
              />
              <PrintResults
                title="Tip Calculator Results"
                results={[
                  {
                    label: 'Bill Amount',
                    value: formatCurrency(inputs.billAmount, result.currency),
                  },
                  { label: 'Tip Percentage', value: `${toPercent(inputs.tipPercentage)}%` },
                  { label: 'Tip Amount', value: formatCurrency(result.tipAmount, result.currency) },
                  { label: 'Total', value: formatCurrency(result.totalAmount, result.currency) },
                  ...(inputs.splitCount > 1
                    ? [
                        { label: 'Split Between', value: `${inputs.splitCount} people` },
                        {
                          label: 'Per Person',
                          value: formatCurrency(result.perPersonTotal, result.currency),
                        },
                      ]
                    : []),
                ]}
              />
            </div>
          </div>
        </div>
      </Card>
    </ThemeProvider>
  );
}
