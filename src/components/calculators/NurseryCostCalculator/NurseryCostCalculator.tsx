/**
 * UK Nursery Cost Calculator - React Component
 *
 * Calculate childcare costs in the UK including free hours eligibility,
 * Tax-Free Childcare, and Universal Credit support.
 */
import { less } from '../../../lib/regions';
import {
  calculateNurseryCost,
  minIncomePerParent,
  formatCurrency,
  formatCurrencyPrecise,
  formatPercent,
  formatHours,
} from './calculations';
import {
  getDefaultInputs,
  UK_REGION_LABELS,
  CHILD_AGE_LABELS,
  EMPLOYMENT_STATUS_LABELS,
  BENEFIT_STATUS_LABELS,
  type NurseryCostInputs,
  type UKRegion,
  type ChildAge,
  type EmploymentStatus,
  type BenefitStatus,
  type ChildInfo,
} from './types';
import { ThemeProvider, Card, CalculatorHeader, Label, Input, Grid, Select, Alert } from '../../ui';
import ShareResults from '../../ui/ShareResults';
import { useCalculatorBase } from '../../../hooks/useCalculatorBase';
import { rateYear, ukTaxYear } from '../../../lib/rateYear';

const STORAGE_KEY = 'calc-nursery-cost-inputs';

/** Older visits saved one household income, which the tool split evenly between working parents. */
function getDefaultsForSavedInputs(): NurseryCostInputs {
  const defaults = getDefaultInputs();
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
    if (typeof saved.householdIncome !== 'number') return defaults;
    if (saved.employmentStatus !== 'both-working') {
      return { ...defaults, parentIncome: saved.householdIncome };
    }
    const each = saved.householdIncome / 2;
    return { ...defaults, parentIncome: each, partnerIncome: each };
  } catch {
    // No storage on the server, or a saved text that is not JSON: useLocalStorage reports the latter
    return defaults;
  }
}

export default function NurseryCostCalculator() {
  const year = ukTaxYear();
  const { inputs, result, updateInput, setInputs } = useCalculatorBase<
    NurseryCostInputs,
    ReturnType<typeof calculateNurseryCost>
  >({
    slug: STORAGE_KEY,
    defaults: getDefaultsForSavedInputs,
    compute: calculateNurseryCost,
  });

  const updateChild = (
    index: number,
    field: keyof ChildInfo,
    value: ChildInfo[keyof ChildInfo]
  ) => {
    setInputs((prev) => {
      const newChildren = [...prev.children];
      newChildren[index] = { ...newChildren[index], [field]: value };
      return { ...prev, children: newChildren };
    });
  };

  const addChild = () => {
    if (inputs.children.length >= 4) return;
    setInputs((prev) => ({
      ...prev,
      children: [
        ...prev.children,
        {
          id: String(Date.now()),
          age: '2-years' as ChildAge,
          hoursPerWeek: 30,
          hasDisability: false,
        },
      ],
    }));
  };

  const removeChild = (index: number) => {
    if (inputs.children.length <= 1) return;
    setInputs((prev) => ({
      ...prev,
      children: prev.children.filter((_, i) => i !== index),
    }));
  };

  return (
    <ThemeProvider defaultColor="purple">
      <Card variant="elevated">
        <CalculatorHeader
          title="UK Nursery Cost Calculator"
          subtitle="Estimate childcare costs and government support"
        />

        <div className="p-6 md:p-8">
          {/* Input Section */}
          <div className="space-y-6 mb-8">
            {/* Region Selection */}
            <div>
              <Label htmlFor="region" required>
                Region
              </Label>
              <Select
                id="region"
                value={inputs.region}
                onChange={(value) => updateInput('region', value as UKRegion)}
                options={Object.entries(UK_REGION_LABELS).map(([value, label]) => ({
                  value,
                  label,
                }))}
              />
              <p className="text-xs text-[var(--color-muted)] mt-1">
                England only. Scotland, Wales and Northern Ireland have their own schemes, which
                this tool does not cover
              </p>
            </div>

            {/* Children Section */}
            <div className="bg-white/5 rounded-xl p-4 border border-white/10">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-[var(--color-cream)]">
                  Children in Childcare
                </h3>
                {inputs.children.length < 4 && (
                  <button
                    type="button"
                    onClick={addChild}
                    className="text-xs px-3 py-1.5 rounded-lg bg-violet-500/20 text-violet-400 hover:bg-violet-500/30 transition-colors"
                  >
                    + Add Child
                  </button>
                )}
              </div>

              <div className="space-y-4">
                {inputs.children.map((child, index) => (
                  <div key={child.id} className="bg-white/5 rounded-lg p-4 border border-white/5">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-sm font-medium text-[var(--color-subtle)]">
                        Child {index + 1}
                      </span>
                      {inputs.children.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeChild(index)}
                          className="text-xs text-red-400 hover:text-red-300"
                        >
                          Remove
                        </button>
                      )}
                    </div>

                    <Grid responsive={{ sm: 1, md: 3 }} gap="md">
                      <div>
                        <Label htmlFor={`child-age-${index}`}>Age</Label>
                        <Select
                          id={`child-age-${index}`}
                          value={child.age}
                          onChange={(value) => updateChild(index, 'age', value as ChildAge)}
                          options={Object.entries(CHILD_AGE_LABELS).map(([value, label]) => ({
                            value,
                            label,
                          }))}
                        />
                      </div>
                      <div>
                        <Label htmlFor={`child-hours-${index}`}>Hours/Week</Label>
                        <Input
                          id={`child-hours-${index}`}
                          type="number"
                          value={child.hoursPerWeek}
                          onChange={(e) =>
                            updateChild(index, 'hoursPerWeek', Number(e.currentTarget.value))
                          }
                          min={1}
                          max={50}
                          step={1}
                        />
                      </div>
                      <div className="flex items-end">
                        <label className="flex items-center gap-2 cursor-pointer py-3">
                          <input
                            type="checkbox"
                            checked={child.hasDisability}
                            onChange={(e) =>
                              updateChild(index, 'hasDisability', e.currentTarget.checked)
                            }
                            className="w-4 h-4 rounded border-white/20 bg-white/5 text-violet-500 focus:ring-violet-500"
                          />
                          <span className="text-sm text-[var(--color-subtle)]">Has disability</span>
                        </label>
                      </div>
                    </Grid>
                  </div>
                ))}
              </div>
            </div>

            {/* Employment & Income */}
            <Grid responsive={{ sm: 1, md: 2 }} gap="md">
              <div>
                <Label htmlFor="employmentStatus" required>
                  Employment Status
                </Label>
                <Select
                  id="employmentStatus"
                  value={inputs.employmentStatus}
                  onChange={(value) => updateInput('employmentStatus', value as EmploymentStatus)}
                  options={Object.entries(EMPLOYMENT_STATUS_LABELS).map(([value, label]) => ({
                    value,
                    label,
                  }))}
                />
                <p className="text-xs text-[var(--color-muted)] mt-1">
                  Sick leave and maternity or other parental leave count as work. A partner who gets
                  Carer's Allowance or some health benefits may not need to work. This tool does not
                  count that, so check on GOV.UK.
                </p>
              </div>
              <div>
                <Label htmlFor="parentIncome" required>
                  {inputs.employmentStatus === 'one-working'
                    ? "Working Parent's Yearly Income"
                    : 'Your Yearly Income'}
                </Label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 z-10 text-[var(--color-muted)]">
                    £
                  </span>
                  <Input
                    id="parentIncome"
                    type="number"
                    value={inputs.parentIncome}
                    onChange={(e) => updateInput('parentIncome', Number(e.currentTarget.value))}
                    min={0}
                    step={1000}
                    className="pl-8"
                  />
                </div>
              </div>
              {inputs.employmentStatus === 'both-working' && (
                <div>
                  <Label htmlFor="partnerIncome" required>
                    Partner's Yearly Income
                  </Label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 z-10 text-[var(--color-muted)]">
                      £
                    </span>
                    <Input
                      id="partnerIncome"
                      type="number"
                      value={inputs.partnerIncome}
                      onChange={(e) => updateInput('partnerIncome', Number(e.currentTarget.value))}
                      min={0}
                      step={1000}
                      className="pl-8"
                    />
                  </div>
                </div>
              )}
            </Grid>
            <p className="text-xs text-[var(--color-muted)]">
              Enter pay before tax and before pension contributions. For 30 free hours and Tax-Free
              Childcare each parent must earn at least{' '}
              {formatCurrency(minIncomePerParent(rateYear('04-01')))} a year this way (less if under
              21 or an apprentice). Neither can be over £100,000. That limit counts income after
              pension contributions and Gift Aid, so take those off if you are above it. The limit
              for 2-year-olds on Universal Credit is £15,400 after tax, so we take off Income Tax
              and National Insurance first.
            </p>

            {/* Benefits & Options */}
            <Grid responsive={{ sm: 1, md: 2 }} gap="md">
              <div>
                <Label htmlFor="benefitStatus">Benefits Received</Label>
                <Select
                  id="benefitStatus"
                  // Older visits can hold 'tax-credits', which ended on 5 April 2025
                  value={
                    inputs.benefitStatus in BENEFIT_STATUS_LABELS ? inputs.benefitStatus : 'none'
                  }
                  onChange={(value) => updateInput('benefitStatus', value as BenefitStatus)}
                  options={Object.entries(BENEFIT_STATUS_LABELS).map(([value, label]) => ({
                    value,
                    label,
                  }))}
                />
              </div>
              <div>
                <Label htmlFor="weeksPerYear">Childcare Weeks/Year</Label>
                <Select
                  id="weeksPerYear"
                  value={String(inputs.weeksPerYear)}
                  onChange={(value) => updateInput('weeksPerYear', Number(value))}
                  options={[
                    { value: '38', label: '38 weeks (term time only)' },
                    { value: '48', label: '48 weeks (with holidays)' },
                    { value: '52', label: '52 weeks (full year)' },
                  ]}
                />
              </div>
            </Grid>

            {/* Tax-Free Childcare Toggle */}
            {inputs.benefitStatus !== 'universal-credit' && (
              <label className="flex items-center gap-3 cursor-pointer p-4 bg-white/5 rounded-xl border border-white/10">
                <input
                  type="checkbox"
                  checked={inputs.useTaxFreeChildcare}
                  onChange={(e) => updateInput('useTaxFreeChildcare', e.currentTarget.checked)}
                  className="w-5 h-5 rounded border-white/20 bg-white/5 text-violet-500 focus:ring-violet-500"
                />
                <div>
                  <span className="text-sm font-medium text-[var(--color-cream)]">
                    Use Tax-Free Childcare
                  </span>
                  <p className="text-xs text-[var(--color-muted)]">
                    Government pays £2 for every £8 you deposit (up to £2,000/year per child)
                  </p>
                </div>
              </label>
            )}
          </div>

          {/* Results Section */}
          <div className="space-y-6">
            {/* Main Result */}
            <div className="rounded-2xl p-6 border-2 bg-violet-950/50 border-violet-500/30">
              <div role="status" className="text-center">
                <p className="text-sm text-[var(--color-muted)] mb-1">Your Annual Childcare Cost</p>
                <p className="text-4xl md:text-5xl font-display font-bold text-violet-400">
                  {formatCurrency(result.totalNetAnnualCost)}
                </p>
                <p className="text-lg text-[var(--color-cream)] mt-2">
                  {formatCurrency(result.monthlyNetCost)}/month
                </p>
                {result.totalSavings > 0 && (
                  <p className="text-sm text-green-400 mt-2">
                    Saving {formatCurrency(result.totalSavings)}/year (
                    {formatPercent(result.savingsPercentage)}) with government support
                  </p>
                )}
              </div>
            </div>

            {/* Cost Breakdown */}
            <Grid responsive={{ sm: 2, md: 4 }} gap="md">
              <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                <p className="text-xs text-[var(--color-muted)] mb-1">Gross Cost</p>
                <p className="text-xl font-bold text-[var(--color-cream)]">
                  {formatCurrency(result.totalGrossAnnualCost)}
                </p>
                <p className="text-xs text-[var(--color-muted)]">/year before support</p>
              </div>
              <div className="bg-green-950/30 rounded-xl p-4 border border-green-500/30">
                <p className="text-xs text-[var(--color-muted)] mb-1">Free Hours Value</p>
                <p className="text-xl font-bold text-green-400">
                  {less(formatCurrency(result.totalFreeHoursValue))}
                </p>
                <p className="text-xs text-[var(--color-muted)]">/year saved</p>
              </div>
              {result.taxFreeChildcareContribution > 0 && (
                <div className="bg-green-950/30 rounded-xl p-4 border border-green-500/30">
                  <p className="text-xs text-[var(--color-muted)] mb-1">Tax-Free Childcare</p>
                  <p className="text-xl font-bold text-green-400">
                    -{formatCurrency(result.taxFreeChildcareContribution)}
                  </p>
                  <p className="text-xs text-[var(--color-muted)]">/year govt top-up</p>
                </div>
              )}
              {result.ucChildcareElement > 0 && (
                <div className="bg-green-950/30 rounded-xl p-4 border border-green-500/30">
                  <p className="text-xs text-[var(--color-muted)] mb-1">UC Childcare Element</p>
                  <p className="text-xl font-bold text-green-400">
                    -{formatCurrency(result.ucChildcareElement)}
                  </p>
                  <p className="text-xs text-[var(--color-muted)]">
                    /year at most (up to 85% of costs). You get less as your pay rises
                  </p>
                </div>
              )}
              <div className="bg-violet-950/30 rounded-xl p-4 border border-violet-500/30">
                <p className="text-xs text-[var(--color-muted)] mb-1">Net Cost</p>
                <p className="text-xl font-bold text-violet-400">
                  {formatCurrency(result.totalNetAnnualCost)}
                </p>
                <p className="text-xs text-[var(--color-muted)]">/year final cost</p>
              </div>
            </Grid>

            {/* Eligibility Summary */}
            <div className="bg-white/5 rounded-xl p-4 border border-white/10">
              <h4 className="text-sm font-medium text-[var(--color-cream)] mb-3">
                Your Eligibility
              </h4>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                <EligibilityBadge
                  label="30 Free Hours"
                  eligible={result.eligibleFor30Hours}
                  description="Working parents"
                />
                <EligibilityBadge
                  label="15 Universal Hours"
                  eligible={result.eligibleFor15HoursUniversal}
                  description="All 3-4 year olds"
                />
                <EligibilityBadge
                  label="Tax-Free Childcare"
                  eligible={result.eligibleForTaxFreeChildcare}
                  description="£2 per £8 deposited"
                />
                <EligibilityBadge
                  label="UC Childcare"
                  eligible={result.eligibleForUCChildcare}
                  description="Up to 85%, all parents in work"
                />
                <EligibilityBadge
                  label="2yo 15 Hours"
                  eligible={result.eligibleFor15Hours2YearOld}
                  description="Low income on UC"
                />
              </div>
            </div>

            {year === 2027 && result.eligibleForUCChildcare && inputs.children.length > 2 && (
              <p className="text-sm text-amber-400">
                Universal Credit plans a higher limit for 3 or more children in 2027/28. The amount
                is not in yet, so this uses the limit for 2.
              </p>
            )}

            {/* Per Child Breakdown */}
            {result.childBreakdowns.length > 0 && (
              <div>
                <h3 className="text-lg font-semibold text-[var(--color-cream)] mb-4">
                  Per Child Breakdown
                </h3>
                <div className="bg-white/5 rounded-xl overflow-hidden">
                  <div
                    className="overflow-x-auto"
                    tabIndex={0}
                    role="region"
                    aria-label="Table, scrolls sideways"
                  >
                    <table className="w-full text-xs sm:text-sm">
                      <thead>
                        <tr className="border-b border-white/10">
                          <th className="text-left px-1.5 sm:px-4 py-3 font-medium text-[var(--color-muted)]">
                            Child
                          </th>
                          <th className="text-right px-1.5 sm:px-4 py-3 font-medium text-[var(--color-muted)]">
                            Rate/hr
                          </th>
                          <th className="text-right px-1.5 sm:px-4 py-3 font-medium text-[var(--color-muted)]">
                            Free Hours (term time)
                          </th>
                          <th className="text-right px-1.5 sm:px-4 py-3 font-medium text-[var(--color-muted)]">
                            Weekly cost after free hours (average)
                          </th>
                          <th className="text-right px-1.5 sm:px-4 py-3 font-medium text-[var(--color-muted)]">
                            Annual cost after free hours
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {result.childBreakdowns.map((child, index) => (
                          <tr key={child.childId} className="border-b border-white/5 last:border-0">
                            <td className="px-1.5 sm:px-4 py-3">
                              <p className="text-[var(--color-subtle)]">Child {index + 1}</p>
                              <p className="text-xs text-[var(--color-muted)]">
                                {CHILD_AGE_LABELS[child.age]} • {formatHours(child.hoursPerWeek)}
                              </p>
                            </td>
                            <td className="text-right px-1.5 sm:px-4 py-3 text-[var(--color-cream)] tabular-nums">
                              {formatCurrencyPrecise(child.hourlyRate)}
                            </td>
                            <td className="text-right px-1.5 sm:px-4 py-3 tabular-nums">
                              {child.freeHoursPerWeek > 0 ? (
                                <span className="text-green-400">{child.freeHoursPerWeek} hrs</span>
                              ) : (
                                <span className="text-[var(--color-muted)]">-</span>
                              )}
                            </td>
                            <td className="text-right px-1.5 sm:px-4 py-3 text-[var(--color-cream)] tabular-nums">
                              {formatCurrency(child.netWeeklyCost)}
                            </td>
                            <td className="text-right px-1.5 sm:px-4 py-3 font-medium text-violet-400 tabular-nums">
                              {formatCurrency(child.annualNetCost)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* Info Alert */}
            <Alert variant="tip" title="How the free hours work">
              Working parents in England can get 30 free hours for children aged 9 months to 4
              years. They start on 1 January, 1 April or 1 September after your child turns 9
              months, and you pay the full cost until then. This tool shows a full year with the
              hours. It uses the free hours in 38 term-time weeks only. Some providers spread them
              over the whole year. Then care for under 30 hours a week can cost less than shown
              here.
            </Alert>

            {/* Comparison */}
            <div className="bg-white/5 rounded-xl p-4">
              <h4 className="text-sm font-medium text-[var(--color-muted)] mb-3">
                Cost Comparison
              </h4>
              <Grid responsive={{ sm: 1, md: 3 }} gap="sm">
                <div className="text-center p-3 bg-white/5 rounded-lg">
                  <p className="text-xs text-[var(--color-muted)]">Without Support</p>
                  <p className="text-lg font-semibold text-[var(--color-cream)]">
                    {formatCurrency(result.costWithoutSupport)}
                  </p>
                </div>
                <div className="text-center p-3 bg-white/5 rounded-lg">
                  <p className="text-xs text-[var(--color-muted)]">With Free Hours Only</p>
                  <p className="text-lg font-semibold text-[var(--color-cream)]">
                    {formatCurrency(result.costWithFreeHoursOnly)}
                  </p>
                </div>
                <div className="text-center p-3 bg-violet-950/30 rounded-lg border border-violet-500/20">
                  <p className="text-xs text-[var(--color-muted)]">With All Support</p>
                  <p className="text-lg font-semibold text-violet-400">
                    {formatCurrency(result.totalNetAnnualCost)}
                  </p>
                </div>
              </Grid>
            </div>

            <div className="flex justify-center pt-4">
              <ShareResults
                result={`UK Nursery Cost: ${formatCurrency(result.totalNetAnnualCost)}/year (${formatCurrency(result.monthlyNetCost)}/month). Saving ${formatCurrency(result.totalSavings)} with government support.`}
                calculatorName="UK Nursery Cost Calculator"
              />
            </div>
          </div>
        </div>
      </Card>
    </ThemeProvider>
  );
}

// Helper component for eligibility badges
function EligibilityBadge({
  label,
  eligible,
  description,
}: {
  label: string;
  eligible: boolean;
  description: string;
}) {
  return (
    <div
      className={`p-2 rounded-lg border ${
        eligible ? 'bg-green-950/30 border-green-500/30' : 'bg-white/5 border-white/10 opacity-50'
      }`}
    >
      <div className="flex items-center gap-2">
        {eligible ? (
          <svg
            className="w-4 h-4 text-green-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        ) : (
          <svg
            className="w-4 h-4 text-[var(--color-muted)]"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        )}
        <span
          className={`text-xs font-medium ${eligible ? 'text-green-400' : 'text-[var(--color-muted)]'}`}
        >
          {label}
        </span>
      </div>
      <p className="text-xs text-[var(--color-muted)] mt-1 ml-6">{description}</p>
    </div>
  );
}
