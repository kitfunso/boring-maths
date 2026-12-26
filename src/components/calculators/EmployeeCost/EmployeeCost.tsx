/**
 * Employee Cost Calculator - React Component
 *
 * Calculate the true cost of an employee.
 */
import { calculateEmployeeCost } from './calculations';
import { getDefaultInputs, PUBLIC_HOLIDAYS, type EmployeeCostInputs } from './types';
import {
  type Currency,
  getCurrencySymbol,
  getInitialCurrency,
  formatCurrency,
} from '../../../lib/regions';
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
import { SOCIAL_SECURITY_WAGE_BASE } from '../../../lib/us-tax';
import { rateYear } from '../../../lib/rateYear';
export default function EmployeeCost() {
  const year = rateYear();
  const { inputs, result, updateInput, setInputs } = useCalculatorState<
    EmployeeCostInputs,
    ReturnType<typeof calculateEmployeeCost>
  >({
    defaults: () => getDefaultInputs(getInitialCurrency()),
    compute: calculateEmployeeCost,
  });

  const currencySymbol = getCurrencySymbol(inputs.currency);

  const handleCurrencyChange = (newCurrency: Currency) => {
    setInputs(getDefaultInputs(newCurrency));
  };

  const fmt = (value: number) => formatCurrency(value, inputs.currency, 0);
  const fmtHr = (value: number) => formatCurrency(value, inputs.currency, 2);

  // Calculate nominal hourly for comparison
  const nominalHourly = inputs.annualSalary / (52 * inputs.hoursPerWeek);

  return (
    <ThemeProvider defaultColor="blue">
      <Card variant="elevated">
        <CalculatorHeader
          title="Employee Cost Calculator"
          subtitle="Calculate the true cost of hiring an employee"
          actions={<CurrencySelector value={inputs.currency} onChange={handleCurrencyChange} />}
        />

        <div className="p-6 md:p-8">
          <Grid responsive={{ sm: 1, lg: 2 }} gap="lg">
            {/* Left Column - Inputs */}
            <div className="space-y-6">
              <div className="text-sm font-semibold text-blue-400 uppercase tracking-wider">
                Compensation
              </div>

              <div>
                <Label htmlFor="annualSalary" required>
                  Annual Salary
                </Label>
                <Input
                  id="annualSalary"
                  variant="currency"
                  currencySymbol={currencySymbol}
                  min={0}
                  step={1000}
                  value={inputs.annualSalary}
                  onChange={(e) =>
                    updateInput('annualSalary', Math.max(0, Number(e.currentTarget.value)))
                  }
                />
                <p className="text-xs text-[var(--color-muted)] mt-1">
                  Nominal: {fmtHr(nominalHourly)}/hr
                </p>
              </div>

              <Grid responsive={{ sm: 2 }} gap="md">
                <div>
                  <Label htmlFor="healthInsurance">Health Insurance</Label>
                  <Input
                    id="healthInsurance"
                    variant="currency"
                    currencySymbol={currencySymbol}
                    min={0}
                    step={500}
                    value={inputs.healthInsurance}
                    onChange={(e) => updateInput('healthInsurance', Number(e.currentTarget.value))}
                  />
                  <p className="text-xs text-[var(--color-muted)] mt-1">Employer portion/year</p>
                </div>

                <div>
                  <Label htmlFor="otherBenefits">Other Benefits</Label>
                  <Input
                    id="otherBenefits"
                    variant="currency"
                    currencySymbol={currencySymbol}
                    min={0}
                    step={100}
                    value={inputs.otherBenefits}
                    onChange={(e) => updateInput('otherBenefits', Number(e.currentTarget.value))}
                  />
                  <p className="text-xs text-[var(--color-muted)] mt-1">Life insurance, perks</p>
                </div>
              </Grid>

              <Slider
                label="Retirement Match %"
                value={inputs.retirementMatchPercent}
                onChange={(value) => updateInput('retirementMatchPercent', value)}
                min={0}
                max={10}
                step={0.5}
                showValue
                labels={{
                  min: '0%',
                  max: '10%',
                  current: (v) => `${v}%`,
                }}
              />

              <Slider
                label="Paid Time Off Days"
                value={inputs.ptoDays}
                onChange={(value) => updateInput('ptoDays', value)}
                min={0}
                max={40}
                step={1}
                showValue
                labels={{
                  min: '0',
                  max: '40',
                  current: (v) => `${v} days`,
                }}
              />
              <p className="text-xs text-[var(--color-muted)]">
                Not counting public holidays: the sum adds {PUBLIC_HOLIDAYS[inputs.currency]} more.
              </p>

              <Divider />

              <div className="text-sm font-semibold text-blue-400 uppercase tracking-wider">
                Taxes & Overhead
              </div>

              <Slider
                label="Payroll Tax Rate"
                value={inputs.payrollTaxPercent}
                onChange={(value) => updateInput('payrollTaxPercent', value)}
                min={0}
                max={30}
                step={0.05}
                showValue
                labels={{
                  min: '0%',
                  max: '30%',
                  current: (v) => `${v}%`,
                }}
              />
              <p className="text-xs text-[var(--color-muted)]">
                {inputs.currency === 'USD' &&
                  `FICA only. Social Security stops at $${SOCIAL_SECURITY_WAGE_BASE[year].toLocaleString('en-US')} of pay (${year}). Add your unemployment tax.`}
                {inputs.currency === 'GBP' &&
                  'Employer National Insurance, on pay above £5,000 a year. Does not take off the Employment Allowance (up to £10,500 a year for eligible employers).'}
                {inputs.currency === 'EUR' && 'On all pay. The rate varies a lot by country.'}
              </p>

              <Grid responsive={{ sm: 2 }} gap="md">
                <div>
                  <Label htmlFor="trainingBudget">Training Budget</Label>
                  <Input
                    id="trainingBudget"
                    variant="currency"
                    currencySymbol={currencySymbol}
                    min={0}
                    step={500}
                    value={inputs.trainingBudget}
                    onChange={(e) => updateInput('trainingBudget', Number(e.currentTarget.value))}
                  />
                </div>

                <div>
                  <Label htmlFor="equipmentCost">Equipment</Label>
                  <Input
                    id="equipmentCost"
                    variant="currency"
                    currencySymbol={currencySymbol}
                    min={0}
                    step={500}
                    value={inputs.equipmentCost}
                    onChange={(e) => updateInput('equipmentCost', Number(e.currentTarget.value))}
                  />
                </div>
              </Grid>

              <div>
                <Label htmlFor="officeCost">Office Space (per employee/year)</Label>
                <Input
                  id="officeCost"
                  variant="currency"
                  currencySymbol={currencySymbol}
                  min={0}
                  step={500}
                  value={inputs.officeCost}
                  onChange={(e) => updateInput('officeCost', Number(e.currentTarget.value))}
                />
              </div>

              <Divider />

              <div className="text-sm font-semibold text-blue-400 uppercase tracking-wider">
                Billable Rate
              </div>

              <Slider
                label="Target Profit Margin"
                value={inputs.profitMarginPercent}
                onChange={(value) => updateInput('profitMarginPercent', value)}
                min={10}
                max={60}
                step={5}
                showValue
                labels={{
                  min: '10%',
                  max: '60%',
                  current: (v) => `${v}%`,
                }}
              />
            </div>

            {inputs.annualSalary === 0 && (
              <div>
                <Alert variant="info" title="Enter a salary">
                  The true cost is compared with the salary, so it needs one.
                </Alert>
              </div>
            )}

            {/* Right Column - Results */}
            <div className="space-y-6" hidden={inputs.annualSalary === 0}>
              <ResultCard
                label="True Hourly Cost"
                value={`${fmtHr(result.trueHourlyCost)}/hr`}
                subtitle={`${result.hourlyMultiplier}x the nominal hourly rate`}
              />

              <Grid responsive={{ sm: 2 }} gap="md">
                <MetricCard label="Total Annual Cost" value={fmt(result.totalAnnualCost)} />
                <MetricCard label="Monthly Burden" value={fmt(result.monthlyBurdenCost)} />
                <MetricCard label="Cost per Working Day" value={fmt(result.costPerWorkingDay)} />
                <MetricCard
                  label="Billable Rate Needed"
                  value={`${fmtHr(result.billableRate)}/hr`}
                  sublabel={`for ${inputs.profitMarginPercent}% margin, all hours billed`}
                />
              </Grid>

              {/* Salary vs Total Visualization */}
              <div className="bg-blue-900/30 rounded-xl p-6">
                <h3 className="text-sm font-semibold text-blue-400 uppercase tracking-wider mb-4">
                  The {result.burdenMultiplier}x Multiplier Explained
                </h3>
                <div className="space-y-3">
                  {(
                    [
                      ['Salary', result.salaryVsTotalCost.salary, 'bg-blue-500'],
                      ['Benefits', result.salaryVsTotalCost.benefits, 'bg-green-500'],
                      ['Taxes', result.salaryVsTotalCost.taxes, 'bg-amber-500'],
                      ['Overhead', result.salaryVsTotalCost.overhead, 'bg-purple-500'],
                    ] as const
                  ).map(([name, amount, color]) => (
                    <div key={name}>
                      <div className="flex justify-between text-sm text-[var(--color-cream)] mb-1">
                        <span>{name}</span>
                        <span className="tabular-nums">{fmt(amount)}</span>
                      </div>
                      <div className="w-full bg-white/10 rounded-full h-6 overflow-hidden">
                        <div
                          className={`h-full ${color}`}
                          style={{ width: `${(amount / result.totalAnnualCost) * 100}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Cost Breakdown Table */}
              <div className="bg-[var(--color-night)] rounded-xl p-6">
                <h3 className="text-sm font-semibold text-[var(--color-cream)] uppercase tracking-wider mb-4">
                  Detailed Breakdown
                </h3>
                <div
                  className="overflow-x-auto"
                  tabIndex={0}
                  role="region"
                  aria-label="Table, scrolls sideways"
                >
                  <table className="w-full text-xs sm:text-sm">
                    <thead>
                      <tr className="text-[var(--color-muted)] text-xs uppercase sm:tracking-wider border-b border-white/10">
                        <th className="text-left py-2 pr-1 sm:pr-4">Category</th>
                        <th className="text-right py-2 px-1 sm:px-2">Annual</th>
                        <th className="text-right py-2 px-1 sm:px-2">Hourly</th>
                        <th className="text-right py-2 pl-1 sm:pl-2">% of Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {result.breakdown.map((item) => (
                        <tr key={item.category}>
                          <td className="py-2 pr-1 sm:pr-4 text-[var(--color-cream)]">
                            {item.category}
                          </td>
                          <td className="text-right py-2 px-1 sm:px-2 tabular-nums">
                            {fmt(item.annual)}
                          </td>
                          <td className="text-right py-2 px-1 sm:px-2 tabular-nums">
                            {fmtHr(item.hourly)}
                          </td>
                          <td className="text-right py-2 pl-1 sm:pl-2 tabular-nums text-[var(--color-muted)]">
                            {item.percentOfTotal}%
                          </td>
                        </tr>
                      ))}
                      <tr className="font-semibold border-t border-white/20">
                        <td className="py-2 pr-1 sm:pr-4 text-[var(--color-cream)]">Total</td>
                        <td className="text-right py-2 px-1 sm:px-2 tabular-nums text-blue-400">
                          {fmt(result.totalAnnualCost)}
                        </td>
                        <td className="text-right py-2 px-1 sm:px-2 tabular-nums text-blue-400">
                          {fmtHr(result.trueHourlyCost)}
                        </td>
                        <td className="text-right py-2 pl-1 sm:pl-2">100%</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Key Insight */}
              <Alert variant="tip" title="Why the hourly wage is not the hourly cost">
                <p className="text-sm mt-2">
                  A {fmt(inputs.annualSalary)} salary ({fmtHr(nominalHourly)}/hr nominal) actually
                  costs you {fmtHr(result.trueHourlyCost)}/hr when you factor in benefits, taxes,
                  and overhead. That's {result.hourlyMultiplier}x the nominal rate. If you bill
                  every working hour of this employee, charge at least {fmtHr(result.billableRate)}
                  /hr to make a {inputs.profitMarginPercent}% margin.
                </p>
              </Alert>

              {/* Insights */}
              {result.insights.length > 0 && (
                <Alert variant="info" title="Additional Insights">
                  <ul className="space-y-2 mt-2">
                    {result.insights.slice(0, 3).map((insight, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm">
                        <span className="text-blue-400 mt-0.5">*</span>
                        <span>{insight}</span>
                      </li>
                    ))}
                  </ul>
                </Alert>
              )}

              {/* Share Results */}
              <div className="flex justify-center pt-4">
                <ShareResults
                  result={`Employee Cost: ${fmt(result.totalAnnualCost)}/year (${fmtHr(result.trueHourlyCost)}/hr true cost) - ${result.burdenMultiplier}x burden multiplier`}
                  calculatorName="Employee Cost Calculator"
                />
              </div>
            </div>
          </Grid>
        </div>
      </Card>
    </ThemeProvider>
  );
}
