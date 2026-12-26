/**
 * EU Salary Calculator - React Component
 */

import { useMemo } from 'preact/hooks';
import {
  calculateSalary,
  calculateAllCountries,
  formatCurrency,
  formatPercent,
  getCountryByCode,
} from './calculations';
import { EU_TAX_DATA, EXAMPLE_SALARY, getDefaultInputs, type SalaryInputs } from './types';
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
  Alert,
} from '../../ui';
import ShareResults from '../../ui/ShareResults';
import { useCalculatorState } from '../../../hooks/useCalculatorBase';
import { rateYear } from '../../../lib/rateYear';

export default function EUSalaryCalculator() {
  const year = rateYear();
  const { inputs, result, updateInput, setInputs } = useCalculatorState<
    SalaryInputs,
    ReturnType<typeof calculateSalary>
  >({
    defaults: () => getDefaultInputs(),
    compute: (current) => calculateSalary(current, year),
  });

  const allCountries = useMemo(
    () => calculateAllCountries(inputs.grossSalary, year),
    [inputs.grossSalary]
  );

  const selectedCountry = getCountryByCode(inputs.countryCode) || EU_TAX_DATA[0];
  const handleCountryChange = (countryCode: string) => {
    const currency = getCountryByCode(countryCode)?.currency ?? 'EUR';
    setInputs((prev) => ({
      countryCode,
      grossSalary:
        currency === selectedCountry.currency ? prev.grossSalary : EXAMPLE_SALARY[currency],
    }));
  };

  const shareOfGross = (part: number) =>
    result.grossSalary > 0 ? (part / result.grossSalary) * 100 : 0;
  // A wage bonus can make the tax negative and the net more than the gross; a bar stays in its box
  const barWidth = (share: number) => `${Math.min(100, Math.max(0, share))}%`;

  return (
    <ThemeProvider defaultColor="purple">
      <Card variant="elevated">
        <CalculatorHeader
          title="EU Salary Calculator"
          subtitle="Compare net salary across European countries"
        />

        <div className="p-6 md:p-8">
          <div className="space-y-6 mb-8">
            {/* Country Selection */}
            <div>
              <Label htmlFor="country">Select Country</Label>
              <select
                id="country"
                value={inputs.countryCode}
                onChange={(e) => handleCountryChange((e.target as HTMLSelectElement).value)}
                className="w-full px-4 py-3 bg-[var(--color-night)] border border-white/10 rounded-xl
                         text-[var(--color-cream)] focus:border-[var(--color-accent)] focus:ring-2
                         focus:ring-[var(--color-accent)]/20 transition-all"
              >
                {EU_TAX_DATA.map((country) => (
                  <option key={country.code} value={country.code}>
                    {country.name} ({country.currency})
                  </option>
                ))}
              </select>
            </div>

            {/* Gross Salary Input */}
            <div>
              <Label htmlFor="grossSalary" required>
                Annual Gross Salary ({selectedCountry.currency})
              </Label>
              <Input
                id="grossSalary"
                variant="currency"
                currencySymbol={
                  selectedCountry.currency === 'EUR'
                    ? '€'
                    : selectedCountry.currency === 'PLN'
                      ? 'zł'
                      : selectedCountry.currency === 'SEK'
                        ? 'kr'
                        : selectedCountry.currency === 'DKK'
                          ? 'kr'
                          : '€'
                }
                type="number"
                min={0}
                step={1000}
                value={inputs.grossSalary}
                onChange={(e) => updateInput('grossSalary', Number(e.currentTarget.value))}
              />
              <p className="text-sm text-[var(--color-muted)] mt-1">
                A country with another currency starts with an example salary. Enter your own in{' '}
                {selectedCountry.currency}.
              </p>
            </div>
          </div>

          <Divider />

          {inputs.grossSalary === 0 && (
            <Alert variant="info" title="Enter a salary">
              Enter your yearly salary before tax to see the net salary.
            </Alert>
          )}

          {/* Results */}
          <div className="space-y-6" hidden={inputs.grossSalary === 0}>
            <ResultCard
              label="Annual Net Salary"
              value={formatCurrency(result.netSalary, result.country.currency)}
              subtitle={`${formatPercent(result.effectiveTaxRate)} effective tax rate, ${result.rateYear} rates`}
              footer={<>Monthly: {formatCurrency(result.monthlyNet, result.country.currency)}</>}
            />

            {/* Breakdown */}
            <Grid responsive={{ sm: 2, md: 4 }} gap="md">
              <MetricCard
                label="Gross Salary"
                value={formatCurrency(result.grossSalary, result.country.currency)}
                sublabel="annual"
              />
              <MetricCard
                label="Social Security"
                value={formatCurrency(result.socialSecurity, result.country.currency)}
                sublabel={`${formatPercent(shareOfGross(result.socialSecurity))} of gross`}
                valueColor="error"
              />
              <MetricCard
                label="Income Tax"
                value={formatCurrency(result.incomeTax, result.country.currency)}
                sublabel="annual"
                valueColor="error"
              />
              <MetricCard
                label="Net Salary"
                value={formatCurrency(result.netSalary, result.country.currency)}
                sublabel={formatPercent(100 - result.effectiveTaxRate) + ' take-home'}
                valueColor="success"
              />
            </Grid>

            {/* Tax Breakdown Visual */}
            <div className="bg-[var(--color-night)] rounded-xl p-6">
              <h3 className="text-sm font-semibold text-[var(--color-cream)] uppercase tracking-wider mb-4">
                {result.country.name} Tax Breakdown
              </h3>
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>Net Salary</span>
                    <span className="text-green-400">
                      {formatPercent(100 - result.effectiveTaxRate)}
                    </span>
                  </div>
                  <div className="w-full bg-white/10 rounded-full h-4 overflow-hidden">
                    <div
                      className="h-full bg-green-500 rounded-full"
                      style={{ width: barWidth(100 - result.effectiveTaxRate) }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>Income Tax</span>
                    <span className="text-red-400">
                      {formatPercent(shareOfGross(result.incomeTax))}
                    </span>
                  </div>
                  <div className="w-full bg-white/10 rounded-full h-4 overflow-hidden">
                    <div
                      className="h-full bg-red-500 rounded-full"
                      style={{ width: barWidth(shareOfGross(result.incomeTax)) }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>Social Security</span>
                    <span className="text-amber-400">
                      {formatPercent(shareOfGross(result.socialSecurity))}
                    </span>
                  </div>
                  <div className="w-full bg-white/10 rounded-full h-4 overflow-hidden">
                    <div
                      className="h-full bg-amber-500 rounded-full"
                      style={{ width: barWidth(shareOfGross(result.socialSecurity)) }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* No exchange rate here, so a zloty or krona salary cannot be compared in euro */}
            {selectedCountry.currency === 'EUR' && (
              <div className="bg-[var(--color-night)] rounded-xl p-6">
                <h3 className="text-sm font-semibold text-[var(--color-cream)] uppercase tracking-wider mb-4">
                  Compare Across EU Countries
                </h3>
                <p className="text-sm text-[var(--color-muted)] mb-4">
                  Same gross salary ({formatCurrency(inputs.grossSalary, 'EUR')}) in different
                  countries:
                </p>
                <div
                  className="overflow-x-auto"
                  tabIndex={0}
                  role="region"
                  aria-label="Table, scrolls sideways"
                >
                  <table className="w-full text-xs sm:text-sm">
                    <thead>
                      <tr className="text-[var(--color-muted)] text-xs uppercase sm:tracking-wider border-b border-white/10">
                        <th className="text-left py-2">Country</th>
                        <th className="text-right py-2 pl-1.5 sm:pl-3">Net Salary</th>
                        <th className="text-right py-2 pl-1.5 sm:pl-3">Tax Rate</th>
                        <th className="text-right py-2 pl-1.5 sm:pl-3">Monthly Net</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {allCountries
                        .filter((r) => r.country.currency === 'EUR')
                        .map((r) => {
                          const isSelected = r.country.code === inputs.countryCode;
                          return (
                            <tr
                              key={r.country.code}
                              className={isSelected ? 'bg-violet-900/30' : ''}
                            >
                              <td className="py-2 font-medium">
                                {r.country.name}
                                {r.rateYear !== year && (
                                  <span className="ml-2 text-xs font-normal text-[var(--color-muted)]">
                                    {r.rateYear} rates
                                  </span>
                                )}
                              </td>
                              <td className="text-right py-2 pl-1.5 sm:pl-3 tabular-nums text-green-400">
                                {formatCurrency(r.netSalary, r.country.currency)}
                              </td>
                              <td className="text-right py-2 pl-1.5 sm:pl-3 tabular-nums text-red-400">
                                {formatPercent(r.effectiveTaxRate)}
                              </td>
                              <td className="text-right py-2 pl-1.5 sm:pl-3 tabular-nums">
                                {formatCurrency(r.monthlyNet, r.country.currency)}
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
                <p className="text-xs text-[var(--color-muted)] mt-3">
                  * Showing Eurozone countries only. Calculations are simplified estimates and may
                  not reflect all deductions.
                </p>
              </div>
            )}

            {/* Tips */}
            <Alert variant="tip" title="Important Notes:">
              These calculations are simplified estimates for comparison purposes. Actual take-home
              pay depends on many factors including marital status, children, local taxes, specific
              deductions, and employer benefits. Always consult a local tax advisor for accurate
              calculations.
            </Alert>

            {/* Share */}
            <div className="flex justify-center pt-4">
              <ShareResults
                result={`${result.country.name}: ${formatCurrency(result.grossSalary, result.country.currency)} gross → ${formatCurrency(result.netSalary, result.country.currency)} net (${formatPercent(result.effectiveTaxRate)} tax rate)`}
                calculatorName="EU Salary Calculator"
              />
            </div>
          </div>
        </div>
      </Card>
    </ThemeProvider>
  );
}
