/**
 * US Paycheck Calculator - React Component
 */
import { calculatePaycheck, formatCurrency, formatPercent, getStateName } from './calculations';
import {
  getDefaultInputs,
  PAY_FREQUENCIES,
  FILING_STATUSES,
  type PaycheckInputs,
  type PayFrequency,
  type FilingStatus,
} from './types';
import { employeeLimit } from '../401kCalculator/calculations';
import { HSA_LIMITS } from '../HSACalculator/types';
import { STATE_TAX } from './stateTaxByYear';
import { rateYear } from '../../../lib/rateYear';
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
export default function USPaycheckCalculator() {
  const { inputs, result, updateInput } = useCalculatorState<
    PaycheckInputs,
    ReturnType<typeof calculatePaycheck>
  >({
    defaults: () => getDefaultInputs(),
    compute: calculatePaycheck,
  });

  const year = rateYear();
  const limit401k = employeeLimit(49, year);
  const hsaLimits = HSA_LIMITS[year];

  // Group states by region for easier selection
  const states = Object.entries(STATE_TAX[year])
    .map(([code, data]) => ({ code, ...data }))
    .sort((a, b) => a.name.localeCompare(b.name));

  const selectedState = STATE_TAX[year][inputs.state];
  const frequency = PAY_FREQUENCIES.find((p) => p.value === inputs.payFrequency);
  const payPeriods = frequency?.periods ?? 26;
  const perWord = frequency?.per ?? 'paycheck';
  const over401k = inputs.preTax401k * payPeriods > limit401k;
  const overHSA = inputs.preTaxHSA * payPeriods > hsaLimits.individual;
  const with401k = calculatePaycheck({ ...inputs, preTax401k: (500 * 12) / payPeriods });
  const monthlyTaxSaved =
    with401k.netPay > 0 ? 500 - ((result.netPay - with401k.netPay) * payPeriods) / 12 : 0;

  // Calculate percentages for breakdown
  const deductionBreakdown = [
    { label: 'Federal Tax', value: result.federalTax, color: 'bg-blue-500' },
    { label: 'State Tax', value: result.stateTax, color: 'bg-purple-500' },
    { label: 'State Payroll Contributions', value: result.statePayroll, color: 'bg-indigo-500' },
    { label: 'Social Security', value: result.socialSecurity, color: 'bg-amber-500' },
    { label: 'Medicare', value: result.medicare, color: 'bg-pink-500' },
    { label: 'Pre-tax (401k/HSA)', value: result.preTaxDeductions, color: 'bg-green-500' },
  ].filter((d) => d.value > 0);

  return (
    <ThemeProvider defaultColor="blue">
      <Card variant="elevated">
        <CalculatorHeader
          title="US Paycheck Calculator"
          subtitle="Calculate your take-home pay after taxes and deductions"
        />

        <div className="p-6 md:p-8">
          {/* Income Section */}
          <div className="mb-6">
            <h3 className="text-sm font-semibold text-[var(--color-cream)] uppercase tracking-wider mb-4">
              Income Details
            </h3>
            <Grid responsive={{ sm: 2 }} gap="md">
              <div>
                <Label htmlFor="grossSalary">Annual Gross Salary</Label>
                <Input
                  id="grossSalary"
                  type="number"
                  value={inputs.grossSalary}
                  onChange={(e) => updateInput('grossSalary', Number(e.currentTarget.value))}
                  prefix="$"
                  min={0}
                  step={1000}
                />
              </div>
              <div>
                <Label>Pay Frequency</Label>
                <ButtonGroup
                  options={PAY_FREQUENCIES.map((p) => ({ value: p.value, label: p.label }))}
                  value={inputs.payFrequency}
                  onChange={(value) => updateInput('payFrequency', value as PayFrequency)}
                  size="sm"
                />
              </div>
            </Grid>
          </div>

          {/* Tax Status Section */}
          <div className="mb-6">
            <h3 className="text-sm font-semibold text-[var(--color-cream)] uppercase tracking-wider mb-4">
              Tax Status
            </h3>
            <Grid responsive={{ sm: 2 }} gap="md">
              <div>
                <Label>Filing Status</Label>
                <ButtonGroup
                  options={FILING_STATUSES.map((s) => ({ value: s.value, label: s.label }))}
                  value={inputs.filingStatus}
                  onChange={(value) => updateInput('filingStatus', value as FilingStatus)}
                  size="sm"
                />
              </div>
              <div>
                <Label htmlFor="state">State</Label>
                <select
                  id="state"
                  value={inputs.state}
                  onChange={(e) => updateInput('state', (e.target as HTMLSelectElement).value)}
                  className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-[var(--color-cream)]"
                >
                  {states.map((state) => (
                    <option key={state.code} value={state.code}>
                      {state.name}
                    </option>
                  ))}
                </select>
              </div>
            </Grid>
          </div>

          {/* Pre-tax Deductions */}
          <div className="mb-6">
            <h3 className="text-sm font-semibold text-[var(--color-cream)] uppercase tracking-wider mb-4">
              Pre-tax Deductions (per paycheck)
            </h3>
            <Grid responsive={{ sm: 3 }} gap="md">
              <div>
                <Label htmlFor="preTax401k">401(k) Contribution</Label>
                <Input
                  id="preTax401k"
                  type="number"
                  value={inputs.preTax401k}
                  onChange={(e) => updateInput('preTax401k', Number(e.currentTarget.value))}
                  prefix="$"
                  min={0}
                />
              </div>
              <div>
                <Label htmlFor="preTaxHSA">HSA Contribution</Label>
                <Input
                  id="preTaxHSA"
                  type="number"
                  value={inputs.preTaxHSA}
                  onChange={(e) => updateInput('preTaxHSA', Number(e.currentTarget.value))}
                  prefix="$"
                  min={0}
                />
              </div>
              <div>
                <Label htmlFor="additionalWithholding">Additional Withholding</Label>
                <Input
                  id="additionalWithholding"
                  type="number"
                  value={inputs.additionalWithholding}
                  onChange={(e) =>
                    updateInput('additionalWithholding', Number(e.currentTarget.value))
                  }
                  prefix="$"
                  min={0}
                />
              </div>
            </Grid>
          </div>

          <Divider />

          {/* Results */}
          {!(result.grossPay > 0) ? (
            <Alert variant="info" title="Enter your gross salary">
              Enter your yearly pay before tax to see your take-home pay.
            </Alert>
          ) : result.totalDeductions > result.grossPay ? (
            <Alert variant="warning" title="Your deductions come to more than your pay">
              Lower the 401(k), HSA or additional withholding.
            </Alert>
          ) : (
            <div className="space-y-6">
              <ResultCard
                label="Your Take-Home Pay"
                value={formatCurrency(result.netPay)}
                subtitle={`per ${perWord}`}
              />

              {/* Per-Paycheck Breakdown */}
              <Grid responsive={{ sm: 2, md: 4 }} gap="md">
                <MetricCard
                  label="Gross Pay"
                  value={formatCurrency(result.grossPay)}
                  sublabel="before taxes"
                />
                <MetricCard
                  label="Total Deductions"
                  value={formatCurrency(result.totalDeductions)}
                  sublabel="taxes + pre-tax"
                  valueColor="error"
                />
                <MetricCard
                  label="Net Pay"
                  value={formatCurrency(result.netPay)}
                  sublabel="take-home"
                  valueColor="success"
                />
                <MetricCard
                  label="Effective Tax Rate"
                  value={formatPercent(result.effectiveTaxRate)}
                  sublabel="of gross pay"
                />
              </Grid>

              {/* Annual Summary */}
              <div className="bg-[var(--color-night)] rounded-xl p-6">
                <h3 className="text-sm font-semibold text-[var(--color-cream)] uppercase tracking-wider mb-4">
                  Annual Summary
                </h3>
                <Grid responsive={{ sm: 2 }} gap="md">
                  <div className="text-center p-4 bg-white/5 rounded-lg">
                    <div className="text-2xl font-bold text-[var(--color-cream)]">
                      {formatCurrency(result.annualGross)}
                    </div>
                    <div className="text-sm text-[var(--color-muted)]">Gross Income</div>
                  </div>
                  <div className="text-center p-4 bg-white/5 rounded-lg">
                    <div className="text-2xl font-bold text-green-400">
                      {formatCurrency(result.annualNet)}
                    </div>
                    <div className="text-sm text-[var(--color-muted)]">Net Income</div>
                  </div>
                </Grid>
              </div>

              {/* Deduction Breakdown */}
              <div className="bg-[var(--color-night)] rounded-xl p-6">
                <h3 className="text-sm font-semibold text-[var(--color-cream)] uppercase tracking-wider mb-4">
                  Deduction Breakdown (per paycheck)
                </h3>
                <div className="space-y-3">
                  {deductionBreakdown.map((item) => {
                    const percent = result.grossPay > 0 ? (item.value / result.grossPay) * 100 : 0;
                    return (
                      <div key={item.label}>
                        <div className="flex justify-between text-sm mb-1">
                          <span>{item.label}</span>
                          <span>
                            {formatCurrency(item.value)} ({percent.toFixed(1)}%)
                          </span>
                        </div>
                        <div className="w-full bg-white/10 rounded-full h-3 overflow-hidden">
                          <div
                            className={`h-full ${item.color} rounded-full`}
                            style={{ width: `${Math.min(percent * 2, 100)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-4 pt-4 border-t border-white/10 flex justify-between">
                  <span className="font-semibold">Total Deductions</span>
                  <span className="font-semibold text-red-400">
                    {formatCurrency(result.totalDeductions)}
                  </span>
                </div>
              </div>

              {/* Tax Details */}
              <Grid responsive={{ sm: 2 }} gap="md">
                <div className="bg-blue-900/20 rounded-xl p-4">
                  <h4 className="font-semibold text-blue-400 mb-3">Federal Taxes</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span>Income Tax</span>
                      <span>{formatCurrency(result.federalTax)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Social Security (6.2%)</span>
                      <span>{formatCurrency(result.socialSecurity)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Medicare (1.45%)</span>
                      <span>{formatCurrency(result.medicare)}</span>
                    </div>
                  </div>
                </div>
                <div className="bg-purple-900/20 rounded-xl p-4">
                  <h4 className="font-semibold text-purple-400 mb-3">State Taxes</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span>{getStateName(inputs.state)}</span>
                      <span>{formatCurrency(result.stateTax)}</span>
                    </div>
                    {(selectedState?.payroll ?? []).length > 0 && (
                      <div className="flex justify-between">
                        <span>
                          {selectedState?.payroll
                            ?.map((p) => `${p.name} (${p.percent}%)`)
                            .join(', ')}
                        </span>
                        <span>{formatCurrency(result.statePayroll)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-[var(--color-muted)]">
                      <span>Share of gross pay</span>
                      <span>
                        {formatPercent(
                          result.grossPay > 0
                            ? ((result.stateTax + result.statePayroll) / result.grossPay) * 100
                            : 0
                        )}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--color-muted)]">
                      Estimate from the state's rates, standard deduction and personal exemption.
                      Credits for children and a few small high-income limits are left out, and some
                      employers pay state contributions for you.{' '}
                      {selectedState && (
                        <a href={selectedState.source} rel="noopener" className="underline">
                          State source
                        </a>
                      )}
                    </p>
                    {selectedState?.held2026 && (
                      <p className="text-xs text-amber-400">
                        Not published for {year} when we last checked, so still the 2026 value:{' '}
                        {selectedState.held2026}.
                      </p>
                    )}
                    {selectedState?.hasLocalTax && (
                      <div className="text-xs text-amber-400 mt-2">
                        {selectedState.countyTax
                          ? `* Every county here adds its own income tax (${selectedState.countyTax} of taxable income), not included`
                          : '* This state may have additional local taxes not included'}
                      </div>
                    )}
                  </div>
                </div>
              </Grid>

              {(over401k || overHSA) && (
                <Alert variant="warning" title={`Above the ${year} Limit:`}>
                  {over401k &&
                    `Your 401(k) entry comes to more than ${formatCurrency(limit401k)} a year, the most you can defer under age 50 (${formatCurrency(employeeLimit(50, year))} from 50, ${formatCurrency(employeeLimit(60, year))} at ages 60 to 63). `}
                  {overHSA &&
                    `Your HSA entry comes to more than ${formatCurrency(hsaLimits.individual)} a year, the self-only limit (${formatCurrency(hsaLimits.family)} for family cover). `}
                  Money above the limit is taxed, so your real take-home pay would be lower.
                </Alert>
              )}

              {/* Tips */}
              {inputs.preTax401k === 0 && inputs.preTaxHSA === 0 && (
                <Alert variant="tip" title="Maximize Your Paycheck:">
                  Consider contributing to a 401(k) or HSA. These pre-tax deductions reduce your
                  taxable income, meaning you pay less in taxes while saving for retirement or
                  healthcare.
                  {monthlyTaxSaved > 0 &&
                    ` With your entries, a $500/month 401(k) contribution would lower your taxes by about ${formatCurrency(monthlyTaxSaved)} a month.`}
                </Alert>
              )}

              {!selectedState?.rates && (
                <Alert variant="info" title="No State Income Tax">
                  {getStateName(inputs.state)} is one of the states with no state tax on wages. This
                  means more of your paycheck stays in your pocket compared to high-tax states.
                </Alert>
              )}

              {/* Share */}
              <div className="flex justify-center pt-4">
                <ShareResults
                  result={`Take-home: ${formatCurrency(result.netPay)}/${perWord} (${formatCurrency(result.annualNet)}/year) from ${formatCurrency(inputs.grossSalary)} salary`}
                  calculatorName="US Paycheck Calculator"
                />
              </div>
            </div>
          )}
        </div>
      </Card>
    </ThemeProvider>
  );
}
