import { less } from '../../../lib/regions';
import { calculateDividendTaxResult, formatCurrency } from './calculations';
import {
  getDefaultInputs,
  DIVIDEND_RATES,
  ratePercent,
  type TaxRegion,
  type UKDividendTaxInputs,
} from './types';
import { ThemeProvider, Card, CalculatorHeader, Label, Input, ButtonGroup, Grid } from '../../ui';
import ShareResults from '../../ui/ShareResults';
import { useCalculatorBase } from '../../../hooks/useCalculatorBase';
import { ukTaxYear, ukTaxYearLabel } from '../../../lib/rateYear';

const taxRegionOptions = [
  { value: 'england' as TaxRegion, label: 'England/NI/Wales' },
  { value: 'scotland' as TaxRegion, label: 'Scotland' },
];

export default function UKDividendTaxCalculator() {
  const { inputs, result, updateInput } = useCalculatorBase<
    UKDividendTaxInputs,
    ReturnType<typeof calculateDividendTaxResult>
  >({
    slug: 'calc-uk-dividend-tax-inputs',
    defaults: getDefaultInputs,
    compute: calculateDividendTaxResult,
  });
  const year = ukTaxYear();
  const rates = DIVIDEND_RATES[year];

  return (
    <ThemeProvider defaultColor="yellow">
      <Card variant="elevated">
        <CalculatorHeader
          title="UK Dividend Tax Calculator"
          subtitle="Calculate tax on dividends and compare with salary"
        />

        <div className="p-6 md:p-8">
          {/* Input Section */}
          <div className="space-y-6 mb-8">
            {/* Tax Region */}
            <div>
              <Label htmlFor="taxRegion" required>
                Tax Region
              </Label>
              <ButtonGroup
                options={taxRegionOptions}
                value={inputs.taxRegion}
                onChange={(value) => updateInput('taxRegion', value)}
              />
              <p className="text-xs text-[var(--color-muted)] mt-1">
                Changes the tax on your salary. Dividend rates are the same across the UK.
              </p>
            </div>

            {/* Salary Income */}
            <div>
              <Label htmlFor="salaryIncome" required>
                Annual Salary / Employment Income
              </Label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 z-10 text-[var(--color-muted)]">
                  £
                </span>
                <Input
                  id="salaryIncome"
                  type="number"
                  value={inputs.salaryIncome}
                  onChange={(e) => updateInput('salaryIncome', Number(e.currentTarget.value))}
                  min={0}
                  step={1000}
                  className="pl-8"
                />
              </div>
              <p className="text-xs text-[var(--color-muted)] mt-1">
                Your total employment income before dividends
              </p>
            </div>

            {/* Dividend Income */}
            <div>
              <Label htmlFor="dividendIncome" required>
                Annual Dividend Income
              </Label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 z-10 text-[var(--color-muted)]">
                  £
                </span>
                <Input
                  id="dividendIncome"
                  type="number"
                  value={inputs.dividendIncome}
                  onChange={(e) => updateInput('dividendIncome', Number(e.currentTarget.value))}
                  min={0}
                  step={1000}
                  className="pl-8"
                />
              </div>
              <p className="text-xs text-[var(--color-muted)] mt-1">
                Dividends from UK or overseas companies
              </p>
            </div>
          </div>

          {/* Results Section */}
          <div className="space-y-6">
            {/* Main Result - Dividend Tax */}
            <div className="rounded-2xl p-6 bg-amber-950/50 border-2 border-amber-500/30">
              <div role="status" className="text-center">
                <p className="text-sm text-[var(--color-muted)] mb-1">Tax on Dividends</p>
                <p className="text-4xl md:text-5xl font-display font-bold text-amber-400">
                  {formatCurrency(result.dividendTax)}
                </p>
                <p className="text-sm text-[var(--color-muted)] mt-2">
                  Effective rate: {result.effectiveDividendRate}%
                </p>
                {result.extraSalaryTax >= 1 && (
                  <p className="text-sm text-[var(--color-cream)] mt-2">
                    The dividends also add {formatCurrency(result.extraSalaryTax)} to the tax on
                    your salary, because they cut your Personal Allowance.
                  </p>
                )}
              </div>
            </div>

            {/* Allowance Status */}
            <div
              className={`rounded-xl p-4 border ${
                result.allowanceRemaining > 0
                  ? 'bg-emerald-950/30 border-emerald-500/30'
                  : 'bg-amber-950/30 border-amber-500/30'
              }`}
            >
              <div className="flex items-start gap-3">
                <svg
                  className={`w-5 h-5 mt-0.5 flex-shrink-0 ${
                    result.allowanceRemaining > 0 ? 'text-emerald-400' : 'text-amber-400'
                  }`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <div>
                  <p
                    className={`font-medium ${
                      result.allowanceRemaining > 0 ? 'text-emerald-400' : 'text-amber-400'
                    }`}
                  >
                    Dividend Allowance (£{rates.allowance})
                  </p>
                  <p className="text-sm text-[var(--color-subtle)] mt-1">
                    {result.allowanceRemaining > 0
                      ? `${formatCurrency(result.allowanceRemaining)} of your allowance unused`
                      : 'Full allowance used – all additional dividends are taxed'}
                  </p>
                </div>
              </div>
            </div>

            {/* Dividend Breakdown */}
            {result.dividendBreakdown.length > 0 && (
              <div className="bg-white/5 rounded-xl p-4">
                <h3 className="text-sm font-medium text-[var(--color-muted)] mb-4">
                  Dividend Tax Breakdown
                </h3>
                <div className="space-y-3">
                  {result.dividendBreakdown.map((item, index) => (
                    <div
                      key={index}
                      className="flex justify-between items-center py-2 border-b border-white/5 last:border-0"
                    >
                      <div>
                        <p className="text-[var(--color-cream)]">{item.band}</p>
                        <p className="text-sm text-[var(--color-muted)]">
                          {formatCurrency(item.amount)}
                        </p>
                      </div>
                      <p
                        className={`font-semibold ${item.tax === 0 ? 'text-emerald-400' : 'text-amber-400'}`}
                      >
                        {formatCurrency(item.tax)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Total Tax Summary */}
            <Grid responsive={{ sm: 2 }} gap="md">
              <div className="bg-white/5 rounded-xl p-4">
                <p className="text-xs text-[var(--color-muted)]">Income Tax (on salary)</p>
                <p className="text-2xl font-semibold text-red-400">
                  {formatCurrency(result.incomeTaxOnSalary)}
                </p>
              </div>
              <div className="bg-white/5 rounded-xl p-4">
                <p className="text-xs text-[var(--color-muted)]">National Insurance (on salary)</p>
                <p className="text-2xl font-semibold text-red-400">
                  {formatCurrency(result.niOnSalary)}
                </p>
              </div>
            </Grid>

            {/* Salary vs Dividend Comparison */}
            {result.salaryVsDividendSaving > 0 && (
              <div className="bg-emerald-950/30 rounded-xl p-4 border border-emerald-500/30">
                <div className="flex items-start gap-3">
                  <svg
                    className="w-5 h-5 text-emerald-400 mt-0.5 flex-shrink-0"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                  <div>
                    <p className="text-emerald-400 font-medium">Dividend Advantage</p>
                    <p className="text-sm text-[var(--color-subtle)] mt-1">
                      Taking {formatCurrency(inputs.dividendIncome)} as dividends instead of salary
                      saves you{' '}
                      <span className="text-emerald-400 font-semibold">
                        {formatCurrency(result.salaryVsDividendSaving)}
                      </span>{' '}
                      per year. This counts only your own Income Tax and National Insurance. The
                      Corporation Tax your company pays on the profit, and the employer National
                      Insurance it pays on a salary, are not included and can make salary the better
                      choice.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Total Summary */}
            <div className="bg-white/5 rounded-xl p-4">
              <h3 className="text-sm font-medium text-[var(--color-muted)] mb-3">Annual Summary</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-[var(--color-subtle)]">
                  <span>Total income</span>
                  <span className="text-[var(--color-cream)]">
                    {formatCurrency(result.totalIncome, 2)}
                  </span>
                </div>
                <div className="flex justify-between text-[var(--color-subtle)]">
                  <span>Income tax (salary)</span>
                  <span className="text-red-400">
                    {less(formatCurrency(result.incomeTaxOnSalary, 2))}
                  </span>
                </div>
                <div className="flex justify-between text-[var(--color-subtle)]">
                  <span>National Insurance</span>
                  <span className="text-red-400">{less(formatCurrency(result.niOnSalary, 2))}</span>
                </div>
                <div className="flex justify-between text-[var(--color-subtle)]">
                  <span>Dividend tax</span>
                  <span className="text-amber-400">
                    {less(formatCurrency(result.dividendTax, 2))}
                  </span>
                </div>
                <div className="flex justify-between border-t border-white/10 pt-2 mt-2">
                  <span className="text-[var(--color-cream)] font-medium">Net income</span>
                  <span className="text-emerald-400 font-semibold">
                    {formatCurrency(result.totalIncome - result.totalTax, 2)}
                  </span>
                </div>
              </div>
            </div>

            {/* Tax Rates Info */}
            <div className="bg-white/5 rounded-xl p-4">
              <h3 className="text-sm font-medium text-[var(--color-muted)] mb-3">
                {ukTaxYearLabel(year)} Dividend Tax Rates
              </h3>
              <div className="space-y-2 text-sm text-[var(--color-subtle)]">
                <div className="flex justify-between">
                  <span>Tax-free allowance</span>
                  <span className="text-[var(--color-cream)]">£{rates.allowance}</span>
                </div>
                <div className="flex justify-between">
                  <span>Basic rate (up to £50,270)</span>
                  <span className="text-[var(--color-cream)]">{ratePercent(rates.basicRate)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Higher rate (£50,271-£125,140)</span>
                  <span className="text-[var(--color-cream)]">{ratePercent(rates.higherRate)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Additional rate (over £125,140)</span>
                  <span className="text-[var(--color-cream)]">
                    {ratePercent(rates.additionalRate)}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex justify-center pt-4">
              <ShareResults
                result={`Dividend tax: ${formatCurrency(result.dividendTax)} on ${formatCurrency(inputs.dividendIncome)} dividends (${result.effectiveDividendRate}% effective rate). Total income: ${formatCurrency(result.totalIncome)}, net after all taxes: ${formatCurrency(result.totalIncome - result.totalTax)}.`}
                calculatorName="UK Dividend Tax Calculator"
              />
            </div>
          </div>
        </div>
      </Card>
    </ThemeProvider>
  );
}
