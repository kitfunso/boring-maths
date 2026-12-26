import { less } from '../../../lib/regions';
import { calculateQuarterlyTax, formatCurrency } from './calculations';
import {
  getDefaultInputs,
  HIGH_INCOME_THRESHOLDS,
  type USQuarterlyTaxInputs,
  type FilingStatus,
} from './types';
import { rateYear } from '../../../lib/rateYear';
import { SOCIAL_SECURITY_WAGE_BASE, priorYearLastPayment } from '../../../lib/us-tax';
import { ThemeProvider, Card, CalculatorHeader, Label, Input, ButtonGroup, Grid } from '../../ui';
import ShareResults from '../../ui/ShareResults';
import { useCalculatorBase } from '../../../hooks/useCalculatorBase';
const FILING_STATUS_OPTIONS = [
  { value: 'single', label: 'Single' },
  { value: 'married_jointly', label: 'Married Joint' },
  { value: 'married_separately', label: 'Married Sep.' },
  { value: 'head_of_household', label: 'Head of House' },
];

const STORAGE_KEY = 'calc-us-quarterly-tax-inputs';

/** Saves from before the Other Income box held one total, so the part that no box shows goes there. */
function getStartInputs(): USQuarterlyTaxInputs {
  const defaults = getDefaultInputs();
  try {
    const old = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
    if (old.otherIncome === undefined && Number.isFinite(old.expectedAnnualIncome)) {
      const { selfEmploymentIncome, w2Wages } = { ...defaults, ...old };
      const rest = old.expectedAnnualIncome - selfEmploymentIncome - w2Wages;
      if (rest > 0) return { ...defaults, otherIncome: rest };
    }
  } catch {
    return defaults; // no storage, or an unreadable save that useLocalStorage reports
  }
  return defaults;
}

export default function USQuarterlyTaxCalculator() {
  const { inputs, result, updateInput } = useCalculatorBase<
    USQuarterlyTaxInputs,
    ReturnType<typeof calculateQuarterlyTax>
  >({
    slug: STORAGE_KEY,
    defaults: getStartInputs,
    compute: calculateQuarterlyTax,
  });

  const year = rateYear();
  const priorYear = year - 1;
  const priorLastPayment = priorYearLastPayment(year);

  const getPenaltyRiskColor = () => {
    switch (result.penaltyRisk) {
      case 'none':
        return 'bg-emerald-950/30 border-emerald-500/30';
      case 'low':
        return 'bg-amber-950/30 border-amber-500/30';
      case 'high':
        return 'bg-rose-950/30 border-rose-500/30';
    }
  };

  const getPenaltyRiskTextColor = () => {
    switch (result.penaltyRisk) {
      case 'none':
        return 'text-emerald-400';
      case 'low':
        return 'text-amber-400';
      case 'high':
        return 'text-rose-400';
    }
  };

  return (
    <ThemeProvider defaultColor="purple">
      <Card variant="elevated">
        <CalculatorHeader
          title="Quarterly Estimated Tax Calculator"
          subtitle="Calculate your quarterly payments and avoid underpayment penalties"
        />

        <div className="p-6 md:p-8">
          {/* Input Section */}
          <div className="space-y-6 mb-8">
            {/* Filing Status */}
            <div>
              <Label required>Filing Status</Label>
              <ButtonGroup
                options={FILING_STATUS_OPTIONS}
                value={inputs.filingStatus}
                onChange={(value) => updateInput('filingStatus', value as FilingStatus)}
              />
            </div>

            {/* Self-Employment Income */}
            <div>
              <Label htmlFor="selfEmploymentIncome">Self-Employment Income (1099)</Label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 z-10 text-[var(--color-muted)]">
                  $
                </span>
                <Input
                  id="selfEmploymentIncome"
                  type="number"
                  value={inputs.selfEmploymentIncome}
                  onChange={(e) =>
                    updateInput('selfEmploymentIncome', Number(e.currentTarget.value))
                  }
                  min={0}
                  step={1000}
                  className="pl-8"
                />
              </div>
              <p className="text-xs text-[var(--color-muted)] mt-1">
                Net profit from self-employment (after business expenses)
              </p>
            </div>

            {/* Wages and other income */}
            <div>
              <Label htmlFor="w2Wages">Your Own W-2 Wages</Label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 z-10 text-[var(--color-muted)]">
                  $
                </span>
                <Input
                  id="w2Wages"
                  type="number"
                  value={inputs.w2Wages}
                  onChange={(e) => updateInput('w2Wages', Number(e.currentTarget.value))}
                  min={0}
                  step={1000}
                  className="pl-8"
                />
              </div>
              <p className="text-xs text-[var(--color-muted)] mt-1">
                Salary from a job. It uses up the Social Security limit first.
              </p>
            </div>

            {inputs.filingStatus === 'married_jointly' && (
              <div>
                <Label htmlFor="spouseWages">Spouse's W-2 Wages</Label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 z-10 text-[var(--color-muted)]">
                    $
                  </span>
                  <Input
                    id="spouseWages"
                    type="number"
                    value={inputs.spouseWages}
                    onChange={(e) => updateInput('spouseWages', Number(e.currentTarget.value))}
                    min={0}
                    step={1000}
                    className="pl-8"
                  />
                </div>
                <p className="text-xs text-[var(--color-muted)] mt-1">
                  Counts for income tax and the 0.9% Medicare threshold, not for your Social
                  Security limit. If your spouse also has self-employment income, their tax is
                  worked out separately.
                </p>
              </div>
            )}

            <div>
              <Label htmlFor="otherIncome">Other Income</Label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 z-10 text-[var(--color-muted)]">
                  $
                </span>
                <Input
                  id="otherIncome"
                  type="number"
                  value={inputs.otherIncome}
                  onChange={(e) => updateInput('otherIncome', Number(e.currentTarget.value))}
                  min={0}
                  step={1000}
                  className="pl-8"
                />
              </div>
              <p className="text-xs text-[var(--color-muted)] mt-1">
                Interest, rent, pension and similar. Leave out long-term capital gains: they have
                their own rates.
              </p>
            </div>

            <p className="text-sm text-[var(--color-muted)]">
              Expected income for {year}: {formatCurrency(result.expectedAnnualIncome)}
            </p>

            {/* W-2 Withholdings */}
            <div>
              <Label htmlFor="withholdingsFromW2">Expected W-2 Withholdings</Label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 z-10 text-[var(--color-muted)]">
                  $
                </span>
                <Input
                  id="withholdingsFromW2"
                  type="number"
                  value={inputs.withholdingsFromW2}
                  onChange={(e) => updateInput('withholdingsFromW2', Number(e.currentTarget.value))}
                  min={0}
                  step={100}
                  className="pl-8"
                />
              </div>
              <p className="text-xs text-[var(--color-muted)] mt-1">
                Federal income tax withheld from paychecks over the whole year
              </p>
            </div>

            {/* Prior Year Tax */}
            <div>
              <Label htmlFor="priorYearTax" required>
                Prior Year Total Tax ({priorYear})
              </Label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 z-10 text-[var(--color-muted)]">
                  $
                </span>
                <Input
                  id="priorYearTax"
                  type="number"
                  value={inputs.priorYearTax}
                  onChange={(e) => updateInput('priorYearTax', Number(e.currentTarget.value))}
                  min={0}
                  step={100}
                  className="pl-8"
                />
              </div>
              <p className="text-xs text-[var(--color-muted)] mt-1">
                Line 24 from your {priorYear} Form 1040 (total tax). Left at 0, only the 90% rule is
                checked.
              </p>
            </div>

            {/* Prior Year AGI */}
            <div>
              <Label htmlFor="priorYearAGI" required>
                Prior Year AGI ({priorYear})
              </Label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 z-10 text-[var(--color-muted)]">
                  $
                </span>
                <Input
                  id="priorYearAGI"
                  type="number"
                  value={inputs.priorYearAGI}
                  onChange={(e) => updateInput('priorYearAGI', Number(e.currentTarget.value))}
                  min={0}
                  step={1000}
                  className="pl-8"
                />
              </div>
              <p className="text-xs text-[var(--color-muted)] mt-1">
                Line 11b from your {priorYear} Form 1040 (determines 100% vs 110% safe harbor)
              </p>
            </div>
          </div>

          {/* Results Section */}
          <div className="space-y-6">
            {/* Main Result - Quarterly Payment */}
            <div className="rounded-2xl p-6 bg-violet-950/50 border-2 border-violet-500/30">
              <div role="status" className="text-center">
                <p className="text-sm text-[var(--color-muted)] mb-1">Quarterly Payment Due</p>
                <p className="text-4xl md:text-5xl font-display font-bold text-violet-400">
                  {formatCurrency(result.quarterlyPayment)}
                </p>
                <p className="text-sm text-[var(--color-muted)] mt-2">
                  Pay this amount 4 times per year. If you missed earlier dates, add the missed
                  amounts to your next payment.
                </p>
              </div>
            </div>

            {/* Penalty Risk Status */}
            <div className={`rounded-xl p-4 border ${getPenaltyRiskColor()}`}>
              <div className="flex items-start gap-3">
                <svg
                  className={`w-5 h-5 mt-0.5 flex-shrink-0 ${getPenaltyRiskTextColor()}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  {result.penaltyRisk === 'none' ? (
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  ) : result.penaltyRisk === 'low' ? (
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                    />
                  ) : (
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  )}
                </svg>
                <div>
                  <p className={`font-medium ${getPenaltyRiskTextColor()}`}>
                    {result.penaltyRisk === 'none' && 'No Penalty Risk'}
                    {result.penaltyRisk === 'low' && 'Low Penalty Risk'}
                    {result.penaltyRisk === 'high' && 'High Penalty Risk'}
                  </p>
                  <p className="text-sm text-[var(--color-subtle)] mt-1">
                    {result.penaltyRisk === 'none' &&
                      (result.remainingTaxDue < 1000
                        ? 'You owe less than $1,000, so no underpayment penalty applies.'
                        : 'Your withholding alone avoids an underpayment penalty.')}
                    {result.penaltyRisk === 'low' &&
                      'Your withholding falls a little short of safe harbor. Make the payments below.'}
                    {result.penaltyRisk === 'high' &&
                      'Without the payments below you would face an underpayment penalty.'}
                  </p>
                </div>
              </div>
            </div>

            {/* Payment Schedule */}
            <div className="bg-white/5 rounded-xl p-4">
              <h3 className="text-sm font-medium text-[var(--color-muted)] mb-4">
                {year} Payment Schedule
              </h3>
              {priorLastPayment && (
                <p className="text-sm text-[var(--color-subtle)] mb-4">
                  Not in this list: the last payment for {priorYear}, due {priorLastPayment}.
                </p>
              )}
              <div className="space-y-3">
                {result.quarterPayments.map((payment) => (
                  <div
                    key={payment.quarter}
                    className="flex items-center justify-between py-2 border-b border-white/5 last:border-0"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-8 h-8 rounded-full bg-violet-500/20 flex items-center justify-center text-sm font-bold text-violet-400">
                        Q{payment.quarter}
                      </span>
                      <div>
                        <p className="text-[var(--color-cream)] font-medium">{payment.dueDate}</p>
                        <p className="text-xs text-[var(--color-muted)]">
                          Cumulative: {formatCurrency(payment.cumulativeAmount)}
                        </p>
                      </div>
                    </div>
                    <p className="text-lg font-semibold text-violet-400">
                      {formatCurrency(payment.amount)}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Tax Breakdown */}
            <Grid responsive={{ sm: 2 }} gap="md">
              <div className="bg-white/5 rounded-xl p-4">
                <p className="text-xs text-[var(--color-muted)]">Self-Employment Tax</p>
                <p className="text-2xl font-semibold text-rose-400">
                  {formatCurrency(result.selfEmploymentTax)}
                </p>
                <p className="text-xs text-[var(--color-muted)] mt-1">
                  Up to 15.3% on 92.35% of SE profit; Social Security stops at{' '}
                  {formatCurrency(SOCIAL_SECURITY_WAGE_BASE[year])}
                </p>
              </div>
              <div className="bg-white/5 rounded-xl p-4">
                <p className="text-xs text-[var(--color-muted)]">Federal Income Tax</p>
                <p className="text-2xl font-semibold text-blue-400">
                  {formatCurrency(result.federalIncomeTax)}
                </p>
                <p className="text-xs text-[var(--color-muted)] mt-1">
                  {result.qbiDeduction > 0
                    ? `After the standard and ${formatCurrency(result.qbiDeduction)} QBI deductions`
                    : 'After the standard deduction'}
                </p>
              </div>
            </Grid>

            {/* Summary */}
            <div className="bg-white/5 rounded-xl p-4">
              <h3 className="text-sm font-medium text-[var(--color-muted)] mb-3">Tax Summary</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-[var(--color-subtle)]">
                  <span>Estimated total tax</span>
                  <span className="text-[var(--color-cream)]">
                    {formatCurrency(result.estimatedTotalTax)}
                  </span>
                </div>
                <div className="flex justify-between text-[var(--color-subtle)]">
                  <span>Already withheld (W-2)</span>
                  <span className="text-emerald-400">
                    {less(formatCurrency(result.alreadyWithheld))}
                  </span>
                </div>
                <div className="flex justify-between border-t border-white/10 pt-2 mt-2">
                  <span className="text-[var(--color-cream)] font-medium">Remaining tax due</span>
                  <span className="text-violet-400 font-semibold">
                    {formatCurrency(result.remainingTaxDue)}
                  </span>
                </div>
              </div>
            </div>

            {/* Safe Harbor Rules */}
            <div className="bg-amber-950/30 rounded-xl p-4 border border-amber-500/30">
              <h3 className="text-sm font-medium text-amber-400 mb-1">Safe Harbor Rules</h3>
              <p className="text-xs text-[var(--color-muted)] mb-3">
                A tick means your withholding alone already covers that rule.
              </p>
              <div className="space-y-3 text-sm text-[var(--color-subtle)]">
                <div className="flex items-center gap-2">
                  <span
                    className={
                      result.meetsCurrentYearSafeHarbor ? 'text-emerald-400' : 'text-rose-400'
                    }
                  >
                    {result.meetsCurrentYearSafeHarbor ? '✓' : '✗'}
                  </span>
                  <span>
                    Pay 90% of current year tax ({formatCurrency(result.currentYearSafeHarbor)})
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={
                      result.meetsPriorYearSafeHarbor ? 'text-emerald-400' : 'text-rose-400'
                    }
                  >
                    {result.meetsPriorYearSafeHarbor ? '✓' : '✗'}
                  </span>
                  {result.priorYearKnown ? (
                    <span>
                      Pay{' '}
                      {inputs.priorYearAGI > HIGH_INCOME_THRESHOLDS[inputs.filingStatus]
                        ? '110%'
                        : '100%'}{' '}
                      of prior year tax ({formatCurrency(result.priorYearSafeHarbor)})
                    </span>
                  ) : (
                    <span>
                      Prior-year rule not checked: enter your {priorYear} total tax. If you had no{' '}
                      {priorYear} tax liability for a full 12-month year as a US citizen or
                      resident, you do not have to pay estimated tax for {year}.
                    </span>
                  )}
                </div>
                <p className="text-xs text-[var(--color-muted)] mt-2">
                  Meeting either rule avoids underpayment penalties. If your prior year AGI exceeds{' '}
                  {formatCurrency(HIGH_INCOME_THRESHOLDS[inputs.filingStatus])}, you must pay 110%
                  of prior year tax.
                </p>
              </div>
            </div>

            {/* Annualized Income Advice */}
            {result.annualizedIncomeAdvice && (
              <div className="bg-blue-950/30 rounded-xl p-4 border border-blue-500/30">
                <div className="flex items-start gap-3">
                  <svg
                    className="w-5 h-5 text-blue-400 mt-0.5 flex-shrink-0"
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
                    <p className="text-blue-400 font-medium">Variable Income Tip</p>
                    <p className="text-sm text-[var(--color-subtle)] mt-1">
                      {result.annualizedIncomeAdvice}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="flex justify-center pt-4">
              <ShareResults
                result={`Quarterly payment: ${formatCurrency(result.quarterlyPayment)}. Est. total tax: ${formatCurrency(result.estimatedTotalTax)}. SE tax: ${formatCurrency(result.selfEmploymentTax)}, Federal: ${formatCurrency(result.federalIncomeTax)}. Penalty risk: ${result.penaltyRisk}.`}
                calculatorName="Quarterly Estimated Tax Calculator"
              />
            </div>
          </div>
        </div>
      </Card>
    </ThemeProvider>
  );
}
