/**
 * Baby Cost Calculator - React Component
 *
 * Estimate the costs of having a baby in the first year.
 */
import { calculateBabyCost } from './calculations';
import {
  getDefaultInputs,
  REGIONAL_COSTS,
  statutoryPayShare,
  type BabyCostInputs,
  type ChildcareType,
  type FeedingMethod,
  type DiaperPreference,
} from './types';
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
  ButtonGroup,
  Toggle,
} from '../../ui';
import ShareResults from '../../ui/ShareResults';
import { plural } from '../../../lib/plural';
import { useCalculatorState } from '../../../hooks/useCalculatorBase';
const CHILDCARE_OPTIONS = [
  { value: 'none', label: 'Stay-at-home' },
  { value: 'family', label: 'Family help' },
  { value: 'daycare', label: 'Daycare' },
  { value: 'nanny', label: 'Nanny' },
];

const FEEDING_OPTIONS = [
  { value: 'breastfeeding', label: 'Breastfeeding' },
  { value: 'formula', label: 'Formula' },
  { value: 'combination', label: 'Combination' },
];

const DIAPER_OPTIONS = [
  { value: 'disposable', label: 'Disposable' },
  { value: 'cloth', label: 'Cloth' },
  { value: 'hybrid', label: 'Hybrid' },
];

const GEAR_OPTIONS = [
  { value: 'new', label: 'Buy New' },
  { value: 'used', label: 'Used/Hand-me-downs' },
];

export default function BabyCost() {
  const { inputs, result, updateInput, setInputs } = useCalculatorState<
    BabyCostInputs,
    ReturnType<typeof calculateBabyCost>
  >({
    defaults: () => getDefaultInputs(getInitialCurrency()),
    compute: calculateBabyCost,
  });

  const currencySymbol = getCurrencySymbol(inputs.currency);

  const handleCurrencyChange = (newCurrency: Currency) => {
    setInputs(getDefaultInputs(newCurrency));
  };

  const weeksAfterLeave = Math.max(0, 52 - inputs.maternityLeaveWeeks);
  const payAfterLeave = (Math.max(0, inputs.primaryEarnerSalary) / 52) * weeksAfterLeave;

  // Statutory pay is capped, so its share of the salary moves until the user sets their own share
  const updateMaternity = (
    change: Partial<Pick<BabyCostInputs, 'primaryEarnerSalary' | 'maternityLeaveWeeks'>>
  ) =>
    setInputs((prev) => {
      const next = { ...prev, ...change };
      const share = (i: BabyCostInputs) =>
        statutoryPayShare(i.primaryEarnerSalary, i.maternityLeaveWeeks);
      return prev.currency === 'GBP' && prev.paidLeavePercent === share(prev)
        ? { ...next, paidLeavePercent: share(next) }
        : next;
    });

  const childcareBilled = result.childcareCost > 0 ? inputs.childcareMonths : 0;

  const fmt = (value: number) => formatCurrency(value, inputs.currency, 0);

  return (
    <ThemeProvider defaultColor="red">
      <Card variant="elevated">
        <CalculatorHeader
          title="Baby Cost Calculator"
          subtitle="Estimate first year expenses for your new arrival"
          actions={<CurrencySelector value={inputs.currency} onChange={handleCurrencyChange} />}
        />

        <div className="p-6 md:p-8">
          <Grid responsive={{ sm: 1, lg: 2 }} gap="lg">
            {/* Left Column - Inputs */}
            <div className="space-y-6">
              <div className="text-sm font-semibold text-rose-400 uppercase tracking-wider">
                Care & Basics
              </div>

              {/* Childcare Type */}
              <div>
                <Label>Childcare Type</Label>
                <ButtonGroup
                  options={CHILDCARE_OPTIONS}
                  value={inputs.childcareType}
                  onChange={(value) => updateInput('childcareType', value as ChildcareType)}
                />
              </div>

              {inputs.childcareType !== 'none' && inputs.childcareType !== 'family' && (
                <Slider
                  label="Months of Childcare"
                  value={inputs.childcareMonths}
                  onChange={(value) => updateInput('childcareMonths', value)}
                  min={1}
                  max={12}
                  showValue
                  labels={{
                    min: '1 mo',
                    mid: '6 mo',
                    max: '12 mo',
                    current: (v) => plural(v, 'month'),
                  }}
                />
              )}

              {inputs.currency === 'GBP' && childcareBilled > 0 && (
                <p className="text-xs text-[var(--color-muted)]">
                  The childcare price is before government help. Tax-Free Childcare can pay up to
                  £500 every 3 months, and working parents in England can get free hours from 9
                  months.{' '}
                  <a href="/calculators/uk-nursery-cost-calculator/" className="underline">
                    UK Nursery Cost Calculator
                  </a>
                </p>
              )}

              {/* Feeding Method */}
              <div>
                <Label>Feeding Method</Label>
                <ButtonGroup
                  options={FEEDING_OPTIONS}
                  value={inputs.feedingMethod}
                  onChange={(value) => updateInput('feedingMethod', value as FeedingMethod)}
                />
              </div>

              {/* Diaper Preference */}
              <div>
                <Label>Diaper Preference</Label>
                <ButtonGroup
                  options={DIAPER_OPTIONS}
                  value={inputs.diaperPreference}
                  onChange={(value) => updateInput('diaperPreference', value as DiaperPreference)}
                />
              </div>

              {/* Baby Gear */}
              <div>
                <Label>Baby Gear</Label>
                <ButtonGroup
                  options={GEAR_OPTIONS}
                  value={inputs.buyNewGear ? 'new' : 'used'}
                  onChange={(value) => updateInput('buyNewGear', value === 'new')}
                />
              </div>

              <div>
                <Label htmlFor="nurseryBudget">Nursery Budget</Label>
                <Input
                  id="nurseryBudget"
                  variant="currency"
                  currencySymbol={currencySymbol}
                  min={0}
                  step={100}
                  value={inputs.nurseryBudget}
                  onChange={(e) =>
                    updateInput('nurseryBudget', Number((e.target as HTMLInputElement).value))
                  }
                />
              </div>

              <Divider />

              <div className="text-sm font-semibold text-rose-400 uppercase tracking-wider">
                Healthcare & Income
              </div>

              {/* Health Insurance */}
              {/* The NHS covers delivery and visits, so insurance changes nothing in pounds */}
              {inputs.currency !== 'GBP' && (
                <Toggle
                  checked={inputs.hasHealthInsurance}
                  onChange={(checked) => updateInput('hasHealthInsurance', checked)}
                  label="Has Health Insurance"
                  size="md"
                />
              )}

              {inputs.hasHealthInsurance && inputs.currency === 'USD' && (
                <Grid responsive={{ sm: 2 }} gap="md">
                  <div>
                    <Label htmlFor="deductible">Deductible</Label>
                    <Input
                      id="deductible"
                      variant="currency"
                      currencySymbol={currencySymbol}
                      min={0}
                      step={100}
                      value={inputs.deductible}
                      onChange={(e) =>
                        updateInput('deductible', Number((e.target as HTMLInputElement).value))
                      }
                    />
                  </div>
                  <Slider
                    label="Copay/Coinsurance"
                    value={Math.round(inputs.copayPercent * 100)}
                    onChange={(value) => updateInput('copayPercent', value / 100)}
                    min={0}
                    max={40}
                    showValue
                    labels={{
                      min: '0%',
                      max: '40%',
                      current: (v) => `${v}%`,
                    }}
                  />
                </Grid>
              )}
              {inputs.hasHealthInsurance && inputs.currency === 'USD' && (
                <p className="text-xs text-[var(--color-muted)]">
                  Uses a {fmt(REGIONAL_COSTS.USD.delivery)} delivery bill. Your plan's out-of-pocket
                  maximum may make your share lower.
                </p>
              )}

              {/* Parental Leave */}
              <Grid responsive={{ sm: 2 }} gap="md">
                <Slider
                  label="Maternity Leave"
                  value={inputs.maternityLeaveWeeks}
                  onChange={(value) => updateMaternity({ maternityLeaveWeeks: value })}
                  min={0}
                  max={52}
                  showValue
                  labels={{
                    min: '0 wks',
                    max: '52 wks',
                    current: (v) => plural(v, 'week'),
                  }}
                />
                <Slider
                  label="Paternity Leave"
                  value={inputs.paternityLeaveWeeks}
                  onChange={(value) => updateInput('paternityLeaveWeeks', value)}
                  min={0}
                  max={12}
                  showValue
                  labels={{
                    min: '0 wks',
                    max: '12 wks',
                    current: (v) => plural(v, 'week'),
                  }}
                />
              </Grid>

              <Slider
                label="Paid Leave Percentage"
                value={Math.round(inputs.paidLeavePercent * 100)}
                onChange={(value) => updateInput('paidLeavePercent', value / 100)}
                min={0}
                max={100}
                step={1}
                showValue
                labels={{
                  min: '0%',
                  max: '100%',
                  current: (v) => `${v}%`,
                }}
              />

              {inputs.currency === 'GBP' && (
                <p className="text-xs text-[var(--color-muted)]">
                  Starts at statutory maternity pay for this salary and leave. Set your own share if
                  your employer pays more.
                </p>
              )}

              {inputs.maternityLeaveWeeks + (childcareBilled * 52) / 12 > 52 && (
                <Alert variant="warning">
                  Leave and childcare together are longer than the first year, so both are counted
                  for the same weeks.
                </Alert>
              )}

              <Grid responsive={{ sm: 2 }} gap="md">
                <div>
                  <Label htmlFor="primaryEarnerSalary">Salary of Parent on Maternity Leave</Label>
                  <Input
                    id="primaryEarnerSalary"
                    variant="currency"
                    currencySymbol={currencySymbol}
                    min={0}
                    step={1000}
                    value={inputs.primaryEarnerSalary}
                    onChange={(e) =>
                      updateMaternity({
                        primaryEarnerSalary: Number((e.target as HTMLInputElement).value),
                      })
                    }
                  />
                </div>
                <div>
                  <Label htmlFor="secondaryEarnerSalary">Salary of Parent on Paternity Leave</Label>
                  <Input
                    id="secondaryEarnerSalary"
                    variant="currency"
                    currencySymbol={currencySymbol}
                    min={0}
                    step={1000}
                    value={inputs.secondaryEarnerSalary}
                    onChange={(e) =>
                      updateInput(
                        'secondaryEarnerSalary',
                        Number((e.target as HTMLInputElement).value)
                      )
                    }
                  />
                </div>
              </Grid>
            </div>

            {/* Right Column - Results */}
            <div className="space-y-6">
              <ResultCard
                label="First Year Total"
                value={fmt(result.totalFirstYearCost)}
                subtitle="Estimated cost for baby's first year"
              />

              {inputs.childcareType === 'none' && payAfterLeave > 0 && (
                <Alert variant="info" title="Pay after the leave is not in the total.">
                  If the parent on maternity leave then stays at home for the rest of the year, the
                  pay lost after the leave is about {fmt(payAfterLeave)} before tax.
                </Alert>
              )}

              <Grid responsive={{ sm: 2 }} gap="md">
                <MetricCard label="Monthly Average" value={fmt(result.monthlyAverage)} />
                <MetricCard
                  label="Monthly Budget (with buffer)"
                  value={fmt(result.monthlyBudgetNeeded)}
                />
              </Grid>

              {/* Cost Breakdown */}
              <div className="bg-[var(--color-night)] rounded-xl p-6">
                <h3 className="text-sm font-semibold text-[var(--color-cream)] uppercase tracking-wider mb-4">
                  Cost Breakdown
                </h3>
                <div className="space-y-4">
                  {result.categories
                    .sort((a, b) => b.amount - a.amount)
                    .map((category, index) => {
                      const percent = (category.amount / result.totalFirstYearCost) * 100;
                      return (
                        <div key={index}>
                          <div className="flex justify-between items-center mb-1">
                            <span className="text-[var(--color-cream)] font-medium">
                              {category.name}
                            </span>
                            <span className="text-rose-400 font-semibold">
                              {fmt(category.amount)}
                            </span>
                          </div>
                          <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-rose-500 rounded-full transition-all duration-500"
                              style={{ width: `${percent}%` }}
                            />
                          </div>
                          <p className="text-xs text-[var(--color-muted)] mt-1">
                            {category.description} ({Math.round(percent)}%)
                          </p>
                        </div>
                      );
                    })}
                </div>
              </div>

              {/* Savings Opportunities */}
              {result.savingsOpportunities.length > 0 && (
                <Alert variant="tip" title="Savings Opportunities">
                  <ul className="space-y-1 text-sm mt-2">
                    {result.savingsOpportunities.map((tip, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-rose-400">•</span>
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </Alert>
              )}

              <Alert variant="info" title="Note:">
                Costs vary significantly by location and lifestyle. These are estimates based on
                national averages. Consider creating a detailed budget closer to your due date.
              </Alert>

              {/* Share Results */}
              <div className="flex justify-center pt-4">
                <ShareResults
                  result={`Baby First Year Cost: ${fmt(result.totalFirstYearCost)} total, ${fmt(result.monthlyAverage)}/month. Biggest expense: ${result.biggestExpense}`}
                  calculatorName="Baby Cost Calculator"
                />
              </div>
            </div>
          </Grid>
        </div>
      </Card>
    </ThemeProvider>
  );
}
