import { calculateStudentLoan, formatCurrency } from './calculations';
import {
  getDefaultInputs,
  getLoanThreshold,
  FIRST_LOAN_YEAR,
  LOAN_PLANS,
  MAX_YEARS_AHEAD,
  type UKStudentLoanInputs,
  type LoanPlan,
} from './types';
import {
  ThemeProvider,
  Card,
  CalculatorHeader,
  Label,
  Input,
  ButtonGroup,
  Grid,
  Alert,
} from '../../ui';
import { plural } from '../../../lib/plural';
import ShareResults from '../../ui/ShareResults';
import { useCalculatorBase } from '../../../hooks/useCalculatorBase';
import { ukTaxYear, ukTaxYearLabel } from '../../../lib/rateYear';

const loanPlanOptions = Object.entries(LOAN_PLANS).map(([key, plan]) => ({
  value: key as LoanPlan,
  label: plan.name,
}));

export default function UKStudentLoanCalculator() {
  const { inputs, result, updateInput } = useCalculatorBase<
    UKStudentLoanInputs,
    ReturnType<typeof calculateStudentLoan>
  >({
    slug: 'calc-uk-student-loan-inputs',
    defaults: getDefaultInputs,
    compute: calculateStudentLoan,
  });

  const year = ukTaxYear();
  const currentPlan = LOAN_PLANS[inputs.loanPlan];
  const { threshold, note } = getLoanThreshold(inputs.loanPlan, year);
  const latestDueYear = new Date().getFullYear() + MAX_YEARS_AHEAD;
  const yearFits = inputs.firstDueYear >= FIRST_LOAN_YEAR && inputs.firstDueYear <= latestDueYear;

  return (
    <ThemeProvider defaultColor="blue">
      <Card variant="elevated">
        <CalculatorHeader
          title="UK Student Loan Calculator"
          subtitle="Project your repayments and see your write-off date"
        />

        <div className="p-6 md:p-8">
          {/* Input Section */}
          <div className="space-y-6 mb-8">
            {/* Loan Plan */}
            <div>
              <Label htmlFor="loanPlan" required>
                Loan Plan
              </Label>
              <ButtonGroup
                options={loanPlanOptions}
                value={inputs.loanPlan}
                onChange={(value) => updateInput('loanPlan', value)}
              />
              <p className="text-xs text-[var(--color-muted)] mt-2">{currentPlan.description}</p>
              {note && <p className="text-xs text-[var(--color-muted)] mt-1">{note}</p>}
            </div>

            {/* Current Loan Balance */}
            <div>
              <Label htmlFor="loanBalance" required>
                Current Loan Balance
              </Label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 z-10 text-[var(--color-muted)]">
                  £
                </span>
                <Input
                  id="loanBalance"
                  type="number"
                  value={inputs.loanBalance}
                  onChange={(e) => updateInput('loanBalance', Number(e.currentTarget.value))}
                  min={0}
                  step={1000}
                  className="pl-8"
                />
              </div>
            </div>

            {/* First due year */}
            <div>
              <Label htmlFor="firstDueYear" required>
                Year You Were First Due to Repay
              </Label>
              <Input
                id="firstDueYear"
                type="number"
                value={inputs.firstDueYear}
                onChange={(e) => updateInput('firstDueYear', Number(e.currentTarget.value))}
                min={FIRST_LOAN_YEAR}
                max={latestDueYear}
                step={1}
              />
              <p className="text-xs text-[var(--color-muted)] mt-1">
                Usually the April after you left your course. The write-off date counts from it.
                {inputs.loanPlan === 'plan1' &&
                  ' If your first loan was before 1 September 2006, it ends when you are 65: enter the year you turn 40, which gives the same date.'}
              </p>
            </div>

            {/* Annual Salary */}
            <div>
              <Label htmlFor="annualSalary" required>
                Annual Salary
              </Label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 z-10 text-[var(--color-muted)]">
                  £
                </span>
                <Input
                  id="annualSalary"
                  type="number"
                  value={inputs.annualSalary}
                  onChange={(e) => updateInput('annualSalary', Number(e.currentTarget.value))}
                  min={0}
                  step={1000}
                  className="pl-8"
                />
              </div>
              <p className="text-xs text-[var(--color-muted)] mt-1">
                Repayment threshold: {formatCurrency(threshold)}/year
              </p>
            </div>

            {/* Salary Growth */}
            <div>
              <Label htmlFor="salaryGrowth">Expected Annual Salary Growth</Label>
              <div className="relative">
                <Input
                  id="salaryGrowth"
                  type="number"
                  value={inputs.salaryGrowth}
                  onChange={(e) => updateInput('salaryGrowth', Number(e.currentTarget.value))}
                  min={0}
                  max={20}
                  step={0.5}
                  className="pr-8"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--color-muted)]">
                  %
                </span>
              </div>
            </div>
          </div>

          {/* Results Section */}
          {!yearFits ? (
            <Alert variant="info" title="Enter the year you were first due to repay">
              Enter a year from {FIRST_LOAN_YEAR} to {latestDueYear}. The write-off date counts from
              it.
            </Alert>
          ) : result.yearsLeft === 0 ? (
            <Alert variant="warning" title="The write-off date has passed">
              Counted from {inputs.firstDueYear}, this loan was due to be written off in{' '}
              {result.writeOffDate}. Check your balance with the Student Loans Company.
            </Alert>
          ) : (
            <div className="space-y-6">
              {/* Monthly Payment */}
              <div className="rounded-2xl p-6 bg-blue-950/50 border-2 border-blue-500/30">
                <div role="status" className="text-center">
                  <p className="text-sm text-[var(--color-muted)] mb-1">Monthly Repayment</p>
                  <p className="text-4xl md:text-5xl font-display font-bold text-blue-400">
                    {formatCurrency(result.monthlyRepayment)}
                  </p>
                  <p className="text-sm text-[var(--color-muted)] mt-2">
                    {result.annualRepayment > 0
                      ? `${formatCurrency(result.annualRepayment)} in the first year${inputs.firstDueYear > new Date().getFullYear() ? `, from April ${inputs.firstDueYear}` : ''}`
                      : inputs.annualSalary > threshold
                        ? 'Nothing left to repay'
                        : 'Below repayment threshold'}
                  </p>
                </div>
              </div>

              {/* Key Metrics */}
              <Grid responsive={{ sm: 2 }} gap="md">
                <div className="bg-white/5 rounded-xl p-4">
                  <p className="text-xs text-[var(--color-muted)]">
                    {result.willRepayInFull ? 'Years to Repay' : 'Write-off In'}
                  </p>
                  <p className="text-2xl font-semibold text-[var(--color-cream)]">
                    {plural(
                      result.willRepayInFull ? result.yearsToRepay : result.yearsLeft,
                      'year'
                    )}
                  </p>
                </div>
                <div className="bg-white/5 rounded-xl p-4">
                  <p className="text-xs text-[var(--color-muted)]">Total You'll Pay</p>
                  <p className="text-2xl font-semibold text-[var(--color-cream)]">
                    {formatCurrency(result.totalRepaid)}
                  </p>
                </div>
              </Grid>

              {/* Outcome */}
              {result.willRepayInFull ? (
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
                      <p className="text-emerald-400 font-medium">You'll Repay in Full</p>
                      <p className="text-sm text-[var(--color-subtle)] mt-1">
                        {result.totalRepaid > 0
                          ? `Based on your salary trajectory, you'll clear your loan in ${plural(result.yearsToRepay, 'year')}, paying ${formatCurrency(result.totalRepaid)} in total (including ${formatCurrency(result.totalInterest)} interest).`
                          : 'You have no loan balance left to repay.'}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-amber-950/30 rounded-xl p-4 border border-amber-500/30">
                  <div className="flex items-start gap-3">
                    <svg
                      className="w-5 h-5 text-amber-400 mt-0.5 flex-shrink-0"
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
                      <p className="text-amber-400 font-medium">Loan Will Be Written Off</p>
                      <p className="text-sm text-[var(--color-subtle)] mt-1">
                        Your remaining balance of {formatCurrency(result.amountWrittenOff)} will be
                        written off in {result.writeOffDate}. You'll pay{' '}
                        {formatCurrency(result.totalRepaid)} over{' '}
                        {plural(result.yearsToRepay, 'year')}. Extra payments only save you money if
                        you would clear the loan before it is written off.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <p className="text-xs text-[var(--color-muted)]">
                {'thresholdRisesFrom' in currentPlan
                  ? `The repayment threshold stays at ${formatCurrency(threshold)} until April ${currentPlan.thresholdRisesFrom}. After that, we assume that it grows as fast as your pay.`
                  : 'We assume that the repayment threshold grows as fast as your pay.'}{' '}
                If it grows more slowly, you repay more each year than shown.
                {result.willRepayInFull &&
                  result.totalRepaid > 0 &&
                  ` If it grows faster, you repay less each year and part of the loan may be written off in ${result.writeOffDate} instead.`}
              </p>

              {/* Interest Warning: overpaying saves nothing when the rest is written off */}
              {result.willRepayInFull && result.totalInterest > result.totalRepaid * 0.5 && (
                <div className="bg-red-950/30 rounded-xl p-4 border border-red-500/30">
                  <div className="flex items-start gap-3">
                    <svg
                      className="w-5 h-5 text-red-400 mt-0.5 flex-shrink-0"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                      />
                    </svg>
                    <div>
                      <p className="text-red-400 font-medium">High Interest Warning</p>
                      <p className="text-sm text-[var(--color-subtle)] mt-1">
                        Interest ({formatCurrency(result.totalInterest)}) makes up a significant
                        portion of your total repayments. Voluntary overpayments save you money only
                        if you will clear the loan before it is written off in {result.writeOffDate}
                        .
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Yearly Breakdown */}
              <div className="bg-white/5 rounded-xl p-4">
                <h3 className="text-sm font-medium text-[var(--color-muted)] mb-4">
                  Repayment Projection (First 10 Years)
                </h3>
                <div
                  className="overflow-x-auto"
                  tabIndex={0}
                  role="region"
                  aria-label="Table, scrolls sideways"
                >
                  <table className="w-full text-xs sm:text-sm">
                    <thead>
                      <tr className="text-[var(--color-muted)] border-b border-white/10">
                        <th className="text-left py-2 pr-1 sm:pr-4">Year to April</th>
                        <th className="hidden sm:table-cell text-right py-2 px-2">Salary</th>
                        <th className="text-right py-2 px-2">Repayment</th>
                        <th className="text-right py-2 px-2">Interest</th>
                        <th className="text-right py-2 pl-1 sm:pl-4">Balance</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.yearlyBreakdown.map((row) => (
                        <tr
                          key={row.year}
                          className="border-b border-white/5 text-[var(--color-subtle)]"
                        >
                          <td className="py-2 pr-1 sm:pr-4 text-[var(--color-cream)]">
                            {row.year}
                          </td>
                          <td className="hidden sm:table-cell text-right py-2 px-2">
                            {formatCurrency(row.salary)}
                          </td>
                          <td className="text-right py-2 px-2 text-emerald-400">
                            {row.repayment > 0 ? formatCurrency(row.repayment) : '-'}
                          </td>
                          <td className="text-right py-2 px-2 text-red-400">
                            {formatCurrency(row.interestCharged)}
                          </td>
                          <td className="text-right py-2 pl-1 sm:pl-4 text-[var(--color-cream)]">
                            {formatCurrency(row.balanceEnd)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Plan Details */}
              <div className="bg-white/5 rounded-xl p-4">
                <h3 className="text-sm font-medium text-[var(--color-muted)] mb-3">
                  {currentPlan.name} Details, {ukTaxYearLabel(year)}
                </h3>
                <div className="space-y-2 text-sm text-[var(--color-subtle)]">
                  <div className="flex justify-between">
                    <span>Repayment threshold</span>
                    <span className="text-[var(--color-cream)]">
                      {formatCurrency(threshold)}/year
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Repayment rate</span>
                    <span className="text-[var(--color-cream)]">
                      {currentPlan.rate * 100}% of income over threshold
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Interest rate at your salary (to 31 August 2027)</span>
                    <span className="text-[var(--color-cream)]">
                      {(result.interestRate * 100).toFixed(2)}%
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Write-off period</span>
                    <span className="text-[var(--color-cream)]">
                      {currentPlan.writeOffYears} years from the first due April
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex justify-center pt-4">
                <ShareResults
                  result={`Student loan (${currentPlan.name}): ${formatCurrency(result.monthlyRepayment)}/month repayment. Balance: ${formatCurrency(inputs.loanBalance)}. ${result.willRepayInFull ? `Repaid in ${plural(result.yearsToRepay, 'year')}` : `Written off in ${plural(result.yearsLeft, 'year')}`}. Total to repay: ${formatCurrency(result.totalRepaid)}.`}
                  calculatorName="UK Student Loan Calculator"
                />
              </div>
            </div>
          )}
        </div>
      </Card>
    </ThemeProvider>
  );
}
