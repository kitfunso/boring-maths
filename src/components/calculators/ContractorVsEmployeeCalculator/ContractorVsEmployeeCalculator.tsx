/**
 * Contractor vs Employee Calculator - React Component
 *
 * Interactive calculator comparing contractor/freelance rates against
 * full-time employment, accounting for hidden costs and benefits.
 */
import {
  calculateComparison_main,
  formatCurrency,
  formatHourlyRate,
  formatPercent,
  getComparisonColor,
  SOCIAL_TAX_INFO,
  US_RETIREMENT_LIMIT,
} from './calculations';
import { getDefaultInputs, type ContractorVsEmployeeInputs } from './types';
import { type Currency, getCurrencySymbol, getInitialCurrency } from '../../../lib/regions';
import type { FederalFilingStatus } from '../../../lib/us-tax';
import { rateYear, ukTaxYear, ukTaxYearLabel } from '../../../lib/rateYear';
import { EU_TAX_DATA } from '../EUSalaryCalculator/types';
import {
  ThemeProvider,
  Card,
  CalculatorHeader,
  CurrencySelector,
  Label,
  Input,
  Select,
  type SelectOption,
  Grid,
  Divider,
  ResultCard,
  MetricCard,
  Alert,
} from '../../ui';
import ShareResults from '../../ui/ShareResults';
import { useCalculatorState } from '../../../hooks/useCalculatorBase';
const FILING_STATUS_OPTIONS: SelectOption<FederalFilingStatus>[] = [
  { value: 'single', label: 'Single' },
  { value: 'married_jointly', label: 'Married filing jointly' },
  { value: 'married_separately', label: 'Married filing separately' },
  { value: 'head_of_household', label: 'Head of household' },
];

const EURO_COUNTRY_OPTIONS: SelectOption[] = EU_TAX_DATA.filter((c) => c.currency === 'EUR').map(
  (c) => ({ value: c.code, label: c.name })
);

export default function ContractorVsEmployeeCalculator() {
  const { inputs, result, updateInput, setInputs } = useCalculatorState<
    ContractorVsEmployeeInputs,
    ReturnType<typeof calculateComparison_main>
  >({
    defaults: () => getDefaultInputs(getInitialCurrency()),
    compute: calculateComparison_main,
  });
  const year = rateYear();

  const currencySymbol = getCurrencySymbol(inputs.currency);

  // Handle currency change
  const handleCurrencyChange = (newCurrency: Currency) => {
    setInputs(getDefaultInputs(newCurrency));
  };

  const winnerColors = getComparisonColor(result.contractor.totalValue, result.employee.totalValue);

  const { breakEvenContractRate, recommendedContractRate, breakEvenSalary } = result.comparison;
  const isTie = Math.round(result.comparison.annualDifference) === 0;
  const isContractorBetter = !isTie && result.comparison.winner === 'contractor';

  return (
    <ThemeProvider defaultColor="green">
      <Card variant="elevated">
        {/* Header */}
        <CalculatorHeader
          title="Contractor vs Employee Calculator"
          subtitle="Compare true total compensation to make informed career decisions"
          actions={<CurrencySelector value={inputs.currency} onChange={handleCurrencyChange} />}
        />

        <div className="p-6 md:p-8">
          {/* Input Section */}
          <div className="space-y-6 mb-8">
            {/* Two column layout for contractor vs employee inputs */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Contractor Column */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-green-400 uppercase tracking-wider flex items-center gap-2">
                  <span className="w-2 h-2 bg-green-400 rounded-full"></span>
                  Contractor / Freelance
                </h3>

                <div>
                  <Label htmlFor="contractorHourlyRate">Hourly Rate ({currencySymbol})</Label>
                  <Input
                    id="contractorHourlyRate"
                    type="number"
                    min={0}
                    max={1000}
                    step={5}
                    value={inputs.contractorHourlyRate}
                    onChange={(e) =>
                      updateInput('contractorHourlyRate', Number(e.currentTarget.value))
                    }
                  />
                </div>

                <Grid responsive={{ sm: 2 }} gap="sm">
                  <div>
                    <Label htmlFor="billableHours">Hrs/Week</Label>
                    <Input
                      id="billableHours"
                      type="number"
                      min={1}
                      max={80}
                      value={inputs.contractorBillableHoursPerWeek}
                      onChange={(e) =>
                        updateInput('contractorBillableHoursPerWeek', Number(e.currentTarget.value))
                      }
                    />
                    <p className="text-xs text-[var(--color-muted)] mt-1">
                      Hours you can bill, often 30-35
                    </p>
                  </div>
                  <div>
                    <Label htmlFor="weeksPerYear">Weeks/Year</Label>
                    <Input
                      id="weeksPerYear"
                      type="number"
                      min={1}
                      max={52}
                      value={inputs.contractorWeeksPerYear}
                      onChange={(e) =>
                        updateInput('contractorWeeksPerYear', Number(e.currentTarget.value))
                      }
                    />
                  </div>
                </Grid>

                <div className="text-sm text-[var(--color-muted)] bg-[var(--color-charcoal)] rounded-lg p-3">
                  Annual gross:{' '}
                  {formatCurrency(
                    inputs.contractorHourlyRate *
                      inputs.contractorBillableHoursPerWeek *
                      inputs.contractorWeeksPerYear,
                    inputs.currency
                  )}
                </div>

                <div>
                  <Label htmlFor="contractorHealth">
                    Health Insurance ({currencySymbol}/month)
                  </Label>
                  <Input
                    id="contractorHealth"
                    type="number"
                    min={0}
                    max={5000}
                    step={50}
                    value={inputs.contractorHealthInsuranceMonthly}
                    onChange={(e) =>
                      updateInput('contractorHealthInsuranceMonthly', Number(e.currentTarget.value))
                    }
                  />
                </div>

                <div>
                  <Label htmlFor="contractorRetirement">Retirement Contribution (%)</Label>
                  <Input
                    id="contractorRetirement"
                    type="number"
                    min={0}
                    max={25}
                    step={1}
                    value={inputs.contractorRetirementContribPercent}
                    onChange={(e) =>
                      updateInput(
                        'contractorRetirementContribPercent',
                        Number(e.currentTarget.value)
                      )
                    }
                  />
                  {inputs.currency === 'USD' && (
                    <p className="text-xs text-[var(--color-muted)] mt-1">
                      Share of gross, up to the {year} plan limit of{' '}
                      {formatCurrency(US_RETIREMENT_LIMIT[year], 'USD')}. Your own limit can be
                      lower.
                    </p>
                  )}
                </div>

                <div>
                  <Label htmlFor="businessExpenses">
                    Business Expenses ({currencySymbol}/month)
                  </Label>
                  <Input
                    id="businessExpenses"
                    type="number"
                    min={0}
                    max={5000}
                    step={50}
                    value={inputs.contractorBusinessExpensesMonthly}
                    onChange={(e) =>
                      updateInput(
                        'contractorBusinessExpensesMonthly',
                        Number(e.currentTarget.value)
                      )
                    }
                  />
                  <p className="text-xs text-[var(--color-muted)] mt-1">
                    Software, equipment, coworking, etc.
                  </p>
                </div>

                <Grid responsive={{ sm: 2 }} gap="sm">
                  <div>
                    <Label htmlFor="accounting">Accounting/Year</Label>
                    <Input
                      id="accounting"
                      type="number"
                      min={0}
                      max={10000}
                      step={100}
                      value={inputs.contractorAccountingAnnual}
                      onChange={(e) =>
                        updateInput('contractorAccountingAnnual', Number(e.currentTarget.value))
                      }
                    />
                  </div>
                  <div>
                    <Label htmlFor="insurance">Insurance/Year</Label>
                    <Input
                      id="insurance"
                      type="number"
                      min={0}
                      max={10000}
                      step={100}
                      value={inputs.contractorInsuranceAnnual}
                      onChange={(e) =>
                        updateInput('contractorInsuranceAnnual', Number(e.currentTarget.value))
                      }
                    />
                  </div>
                </Grid>
              </div>

              {/* Employee Column */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-blue-400 uppercase tracking-wider flex items-center gap-2">
                  <span className="w-2 h-2 bg-blue-400 rounded-full"></span>
                  Full-Time Employee
                </h3>

                <div>
                  <Label htmlFor="employeeSalary">Annual Salary ({currencySymbol})</Label>
                  <Input
                    id="employeeSalary"
                    type="number"
                    min={0}
                    max={1000000}
                    step={5000}
                    value={inputs.employeeSalary}
                    onChange={(e) => updateInput('employeeSalary', Number(e.currentTarget.value))}
                  />
                </div>

                <div>
                  <Label htmlFor="bonusPercent">Annual Bonus (%)</Label>
                  <Input
                    id="bonusPercent"
                    type="number"
                    min={0}
                    max={100}
                    step={5}
                    value={inputs.employeeBonusPercent}
                    onChange={(e) =>
                      updateInput('employeeBonusPercent', Number(e.currentTarget.value))
                    }
                  />
                </div>

                <div>
                  <Label htmlFor="match401k">
                    {inputs.currency === 'USD'
                      ? 'Employer 401k Match (% of salary)'
                      : 'Employer Pension (% of salary)'}
                  </Label>
                  <Input
                    id="match401k"
                    type="number"
                    min={0}
                    max={25}
                    step={0.5}
                    value={inputs.employer401kMatch}
                    onChange={(e) =>
                      updateInput('employer401kMatch', Number(e.currentTarget.value))
                    }
                  />
                  <p className="text-xs text-[var(--color-muted)] mt-1">
                    What the employer pays in. A 50% match on the first 6% of pay is 3.
                  </p>
                </div>

                <div>
                  <Label htmlFor="employerHealth">
                    Employer Health Insurance ({currencySymbol}/month)
                  </Label>
                  <Input
                    id="employerHealth"
                    type="number"
                    min={0}
                    max={3000}
                    step={50}
                    value={inputs.employerHealthInsuranceMonthly}
                    onChange={(e) =>
                      updateInput('employerHealthInsuranceMonthly', Number(e.currentTarget.value))
                    }
                  />
                  <p className="text-xs text-[var(--color-muted)] mt-1">
                    What employer pays (check benefits statement)
                  </p>
                </div>

                <Grid responsive={{ sm: 2 }} gap="sm">
                  <div>
                    <Label htmlFor="dental">Dental/Vision</Label>
                    <Input
                      id="dental"
                      type="number"
                      min={0}
                      max={500}
                      step={10}
                      value={inputs.employerDentalVisionMonthly}
                      onChange={(e) =>
                        updateInput('employerDentalVisionMonthly', Number(e.currentTarget.value))
                      }
                    />
                    <p className="text-xs text-[var(--color-muted)] mt-1">per month</p>
                  </div>
                  <div>
                    <Label htmlFor="lifeDisability">Life/Disability</Label>
                    <Input
                      id="lifeDisability"
                      type="number"
                      min={0}
                      max={500}
                      step={10}
                      value={inputs.employerLifeDisabilityMonthly}
                      onChange={(e) =>
                        updateInput('employerLifeDisabilityMonthly', Number(e.currentTarget.value))
                      }
                    />
                    <p className="text-xs text-[var(--color-muted)] mt-1">per month</p>
                  </div>
                </Grid>

                <Grid responsive={{ sm: 2 }} gap="sm">
                  <div>
                    <Label htmlFor="pto">PTO Days</Label>
                    <Input
                      id="pto"
                      type="number"
                      min={0}
                      max={50}
                      value={inputs.paidTimeOffDays}
                      onChange={(e) =>
                        updateInput('paidTimeOffDays', Number(e.currentTarget.value))
                      }
                    />
                  </div>
                  <div>
                    <Label htmlFor="holidays">Paid Holidays</Label>
                    <Input
                      id="holidays"
                      type="number"
                      min={0}
                      max={20}
                      value={inputs.paidHolidaysDays}
                      onChange={(e) =>
                        updateInput('paidHolidaysDays', Number(e.currentTarget.value))
                      }
                    />
                  </div>
                </Grid>

                <div>
                  <Label htmlFor="otherBenefits">Other Benefits ({currencySymbol}/year)</Label>
                  <Input
                    id="otherBenefits"
                    type="number"
                    min={0}
                    max={50000}
                    step={500}
                    value={inputs.otherBenefitsAnnual}
                    onChange={(e) =>
                      updateInput('otherBenefitsAnnual', Number(e.currentTarget.value))
                    }
                  />
                  <p className="text-xs text-[var(--color-muted)] mt-1">
                    Stock grants, gym, tuition, etc.
                  </p>
                </div>
              </div>
            </div>

            {/* Tax Settings */}
            <details className="group">
              <summary className="min-h-6 cursor-pointer text-sm font-semibold text-green-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                <span>Tax Settings</span>
                <svg
                  className="w-4 h-4 transition-transform group-open:rotate-180"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </summary>
              <Grid responsive={{ sm: 1, md: 2 }} gap="md" className="mt-3">
                {inputs.currency === 'USD' && (
                  <>
                    <div>
                      <Label htmlFor="filingStatus">Filing Status</Label>
                      <Select
                        id="filingStatus"
                        options={FILING_STATUS_OPTIONS}
                        value={inputs.filingStatus}
                        onChange={(value) => updateInput('filingStatus', value)}
                      />
                      <p className="text-xs text-[var(--color-muted)] mt-1">
                        {year} federal brackets, standard deduction and 20% QBI deduction
                      </p>
                    </div>
                    <div>
                      <Label htmlFor="stateTax">State Tax Rate (%)</Label>
                      <Input
                        id="stateTax"
                        type="number"
                        min={0}
                        max={15}
                        step={0.5}
                        value={inputs.stateTaxRate * 100}
                        onChange={(e) =>
                          updateInput('stateTaxRate', Number(e.currentTarget.value) / 100)
                        }
                      />
                      <p className="text-xs text-[var(--color-muted)] mt-1">
                        Flat rate on adjusted gross income
                      </p>
                    </div>
                  </>
                )}
                {inputs.currency === 'EUR' && (
                  <>
                    <div>
                      <Label htmlFor="euCountry">Country</Label>
                      <Select
                        id="euCountry"
                        options={EURO_COUNTRY_OPTIONS}
                        value={inputs.euCountry}
                        onChange={(value) => updateInput('euCountry', value)}
                      />
                      <p className="text-xs text-[var(--color-muted)] mt-1">
                        {year} income tax and employee social security for this country
                      </p>
                    </div>
                    <div>
                      <Label htmlFor="seSocial">Self-Employed Social Contributions (%)</Label>
                      <Input
                        id="seSocial"
                        type="number"
                        min={0}
                        max={50}
                        step={0.5}
                        value={inputs.selfEmployedSocialRate * 100}
                        onChange={(e) =>
                          updateInput('selfEmployedSocialRate', Number(e.currentTarget.value) / 100)
                        }
                      />
                      <p className="text-xs text-[var(--color-muted)] mt-1">
                        Depends on the country and scheme. Enter your own rate. It changes the
                        social contributions only: income tax uses the country's employee rules,
                        without Austria's low rate on the 13th and 14th salary or France's 10% off
                        for work costs, so the contractor figure is a rough guide.
                        {inputs.euCountry === 'NL' &&
                          ' Enter only the income-related health contribution (Zvw): the national insurance in box 1 (27.65% on the first €38,883, less tax credits) is added for you.'}
                      </p>
                    </div>
                  </>
                )}
                {inputs.currency === 'GBP' && (
                  <p className="text-sm text-[var(--color-muted)]">
                    {ukTaxYearLabel(ukTaxYear())} income tax and National Insurance (England, Wales
                    and Northern Ireland). Contractors pay Class 4 on profit; employees pay Class 1
                    on pay. The contractor side is a sole trader only: a limited company, an
                    umbrella company or an inside-IR35 contract gives a different result.
                  </p>
                )}
              </Grid>
            </details>
          </div>

          <Divider />

          {/* Results Section */}
          <div className="space-y-6">
            {/* Primary Result */}
            <ResultCard
              label={
                isTie ? 'No Difference' : isContractorBetter ? 'Contractor Wins!' : 'Employee Wins!'
              }
              value={formatCurrency(result.comparison.annualDifference, result.currency)}
              subtitle={`${isTie ? 'Both are worth the same' : isContractorBetter ? 'Contracting is worth more' : 'Full-time employment is worth more'} a year: net pay plus benefits and retirement savings`}
              footer={
                <>
                  That's{' '}
                  <span className="font-semibold">
                    {formatCurrency(result.comparison.monthlyDifference, result.currency)}
                  </span>{' '}
                  more per month
                  {result.comparison.percentageDifference > 0 &&
                    ` (${formatPercent(result.comparison.percentageDifference)} difference)`}
                </>
              }
            />

            {/* Side by Side Comparison */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div
                className={`bg-[var(--color-night)] rounded-xl p-6 border-2 ${isContractorBetter ? 'border-green-500' : 'border-transparent'}`}
              >
                <div className="text-sm uppercase tracking-wider text-green-400 mb-2 flex items-center gap-2">
                  <span className="w-2 h-2 bg-green-400 rounded-full"></span>
                  Contractor
                </div>
                <div className="text-3xl font-bold text-[var(--color-cream)] mb-1">
                  {formatCurrency(result.contractor.totalValue, result.currency)}
                </div>
                <div className="text-sm text-[var(--color-muted)]">
                  Total value a year: net income{' '}
                  {formatCurrency(result.contractor.netIncome, result.currency)} plus{' '}
                  {formatCurrency(result.contractor.retirementContribution, result.currency)} into
                  your own retirement
                </div>
                <div className="mt-4 pt-4 border-t border-[var(--color-charcoal)]">
                  <div className="text-lg font-semibold text-[var(--color-cream)]">
                    {formatHourlyRate(result.contractor.effectiveHourlyRate, result.currency)}
                  </div>
                  <div className="text-sm text-[var(--color-muted)]">
                    Effective hourly (after costs)
                  </div>
                </div>
              </div>

              <div
                className={`bg-[var(--color-night)] rounded-xl p-6 border-2 ${!isTie && !isContractorBetter ? 'border-blue-500' : 'border-transparent'}`}
              >
                <div className="text-sm uppercase tracking-wider text-blue-400 mb-2 flex items-center gap-2">
                  <span className="w-2 h-2 bg-blue-400 rounded-full"></span>
                  Employee
                </div>
                <div className="text-3xl font-bold text-[var(--color-cream)] mb-1">
                  {formatCurrency(result.employee.totalValue, result.currency)}
                </div>
                <div className="text-sm text-[var(--color-muted)]">
                  Total value a year: net income{' '}
                  {formatCurrency(result.employee.netIncome, result.currency)} plus{' '}
                  {formatCurrency(result.employee.totalBenefitsValue, result.currency)} in benefits
                </div>
                <div className="mt-4 pt-4 border-t border-[var(--color-charcoal)]">
                  <div className="text-lg font-semibold text-[var(--color-cream)]">
                    {formatHourlyRate(result.employee.effectiveHourlyRate, result.currency)}
                  </div>
                  <div className="text-sm text-[var(--color-muted)]">
                    Effective hourly (actual work hours)
                  </div>
                </div>
              </div>
            </div>

            {/* Break-Even Analysis */}
            <div className="bg-green-950/30 rounded-xl p-6">
              <h3 className="text-sm font-semibold text-green-400 uppercase tracking-wider mb-4">
                Break-Even Analysis
              </h3>
              <Grid responsive={{ sm: 1, md: 2 }} gap="lg">
                <div>
                  <div className="text-sm text-[var(--color-muted)] mb-1">
                    To match the employee's total value, charge:
                  </div>
                  <div className="text-2xl font-bold text-[var(--color-cream)]">
                    {recommendedContractRate === null
                      ? 'Not reachable'
                      : formatHourlyRate(recommendedContractRate, result.currency)}
                  </div>
                  <div className="text-sm text-[var(--color-muted)] mt-1">
                    {breakEvenContractRate === null
                      ? 'Enter billable hours and weeks to get a rate'
                      : `(Break-even: ${formatHourlyRate(breakEvenContractRate, result.currency)}, plus a 10% buffer)`}
                  </div>
                </div>
                <div>
                  <div className="text-sm text-[var(--color-muted)] mb-1">
                    To match the contractor's total value, need salary:
                  </div>
                  <div className="text-2xl font-bold text-[var(--color-cream)]">
                    {breakEvenSalary === null
                      ? 'Not reachable'
                      : formatCurrency(breakEvenSalary, result.currency)}
                  </div>
                  <div className="text-sm text-[var(--color-muted)] mt-1">
                    Rate multiplier: {result.comparison.rateToSalaryMultiplier.toFixed(2)}x salary
                  </div>
                </div>
              </Grid>
            </div>

            {/* Detailed Breakdown */}
            <div
              className="bg-[var(--color-night)] rounded-xl p-6 overflow-x-auto"
              tabIndex={0}
              role="region"
              aria-label="Table, scrolls sideways"
            >
              <h3 className="text-sm font-semibold text-[var(--color-cream)] uppercase tracking-wider mb-4">
                Detailed Comparison
              </h3>
              <table className="w-full text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[var(--color-charcoal)]">
                    <th className="text-left py-2 pr-2 text-[var(--color-muted)] font-medium">
                      Item
                    </th>
                    <th className="text-right py-2 pl-2 text-green-400 font-medium">Contractor</th>
                    <th className="text-right py-2 pl-2 text-blue-400 font-medium">Employee</th>
                  </tr>
                </thead>
                <tbody>
                  {result.lineItems.map((item, index) => (
                    <tr key={index} className="border-b border-[var(--color-charcoal)]/50">
                      <td className="py-2 pr-2 text-[var(--color-cream)]">
                        {item.label}
                        {item.note && (
                          <span className="block text-xs text-[var(--color-muted)]">
                            {item.note}
                          </span>
                        )}
                      </td>
                      <td
                        className={`text-right py-2 pl-2 ${item.contractor < 0 ? 'text-red-400' : item.contractor > 0 ? 'text-green-400' : 'text-[var(--color-muted)]'}`}
                      >
                        {item.contractor !== 0
                          ? formatCurrency(item.contractor, result.currency)
                          : '-'}
                      </td>
                      <td
                        className={`text-right py-2 pl-2 ${item.employee < 0 ? 'text-red-400' : item.employee > 0 ? 'text-blue-400' : 'text-[var(--color-muted)]'}`}
                      >
                        {item.employee !== 0 ? formatCurrency(item.employee, result.currency) : '-'}
                      </td>
                    </tr>
                  ))}
                  <tr className="font-bold">
                    <td className="py-3 pr-2 text-[var(--color-cream)]">Net Income</td>
                    <td className="text-right py-3 pl-2 text-[var(--color-cream)]">
                      {formatCurrency(result.contractor.netIncome, result.currency)}
                    </td>
                    <td className="text-right py-3 pl-2 text-[var(--color-cream)]">
                      {formatCurrency(result.employee.netIncome, result.currency)}
                    </td>
                  </tr>
                  <tr className="font-bold">
                    <td className="py-3 pr-2 text-[var(--color-cream)]">
                      Total Value
                      <span className="block text-xs font-normal text-[var(--color-muted)]">
                        Net income plus benefits and retirement savings. Tax due when you draw a
                        pension is not included.
                      </span>
                    </td>
                    <td className={`text-right py-3 pl-2 ${winnerColors.contractor}`}>
                      {formatCurrency(result.contractor.totalValue, result.currency)}
                    </td>
                    <td className={`text-right py-3 pl-2 ${winnerColors.employee}`}>
                      {formatCurrency(result.employee.totalValue, result.currency)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Key Metrics */}
            <Grid responsive={{ sm: 2, md: 4 }} gap="md">
              <MetricCard
                label="Hours Worked"
                value={result.hoursWorkedContractor.toLocaleString()}
                sublabel={`vs ${result.hoursWorkedEmployee.toLocaleString()} employee`}
              />
              <MetricCard
                label="Total Benefits"
                value={formatCurrency(result.employee.totalBenefitsValue, result.currency)}
                sublabel={`Paid days off (${formatCurrency(result.employee.ptoValue, result.currency)}) are in the salary`}
              />
              <MetricCard
                label={
                  inputs.currency === 'GBP'
                    ? 'Class 4 NI'
                    : inputs.currency === 'EUR'
                      ? 'Social Contributions'
                      : 'Self-Emp Tax'
                }
                value={formatCurrency(result.contractor.socialTax, result.currency)}
                sublabel={SOCIAL_TAX_INFO[inputs.currency].label}
              />
              <MetricCard
                label="Business Costs"
                value={formatCurrency(
                  result.contractor.businessExpenses + result.contractor.professionalServices,
                  result.currency
                )}
                sublabel="Contractor expenses"
              />
            </Grid>

            {/* Tips */}
            <Alert variant="tip" title="Negotiation Tips">
              <ul className="list-disc list-inside space-y-1 text-sm">
                {inputs.currency === 'USD' && (
                  <li>
                    With a full benefits package and 40 billed hours a week, break-even is about
                    1.3x (high pay) to 1.7x (pay near $60,000) the hourly salary in the US. At 35
                    hours it is about 1.5x to 2x
                  </li>
                )}
                <li>
                  Don't forget to account for non-billable hours (admin, marketing, invoicing)
                </li>
                <li>
                  Factor in the value of stability, paid leave, and career growth as an employee
                </li>
                <li>
                  As a contractor, you may deduct home office, equipment, and professional
                  development
                </li>
                {inputs.currency === 'USD' && (
                  <li>
                    Consider forming an S-Corp at higher income levels to reduce self-employment tax
                  </li>
                )}
              </ul>
            </Alert>

            {/* Share Results */}
            <div className="flex justify-center pt-4">
              <ShareResults
                result={`${isTie ? 'No difference between the two.' : `${isContractorBetter ? 'Contracting' : 'Employment'} wins by ${formatCurrency(result.comparison.annualDifference, result.currency)}/year!`} Contractor: ${formatHourlyRate(inputs.contractorHourlyRate, result.currency)} (${formatCurrency(result.contractor.totalValue, result.currency)} total value) vs Employee: ${formatCurrency(inputs.employeeSalary, result.currency)} salary (${formatCurrency(result.employee.totalValue, result.currency)} total value)`}
                calculatorName="Contractor vs Employee Calculator"
              />
            </div>
          </div>
        </div>
      </Card>
    </ThemeProvider>
  );
}
