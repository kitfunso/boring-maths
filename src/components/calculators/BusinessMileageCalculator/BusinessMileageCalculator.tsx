/**
 * Business Mileage Calculator - React Component
 *
 * Calculates tax-deductible mileage for UK (HMRC AMAP) and US (IRS standard rate).
 */

import { useMemo } from 'preact/hooks';
import {
  calculateBusinessMileage,
  formatCurrency,
  formatPenceOrCents,
  formatNumber,
} from './calculations';
import {
  getDefaultInputs,
  VEHICLE_TYPE_OPTIONS,
  US_IRS_RATE_LABEL,
  type BusinessMileageInputs,
  type MileageRegion,
} from './types';
import { type Currency, getInitialCurrency } from '../../../lib/regions';
import {
  ThemeProvider,
  Card,
  CalculatorHeader,
  CurrencySelector,
  Label,
  Input,
  Grid,
  Divider,
  ResultCard,
  MetricCard,
  Alert,
  ButtonGroup,
  Toggle,
} from '../../ui';
import ShareResults from '../../ui/ShareResults';
import { useCalculatorState } from '../../../hooks/useCalculatorBase';

export default function BusinessMileageCalculator() {
  const { inputs, result, updateInput, setInputs } = useCalculatorState<
    BusinessMileageInputs,
    ReturnType<typeof calculateBusinessMileage>
  >({
    defaults: () => getDefaultInputs(getInitialCurrency()),
    compute: calculateBusinessMileage,
  });

  const handleCurrencyChange = (newCurrency: Currency) => {
    const region: MileageRegion = newCurrency === 'GBP' ? 'UK' : 'US';
    setInputs((prev) => ({
      ...prev,
      currency: newCurrency,
      region,
      // The IRS rate only covers cars
      vehicleType: region === 'US' ? 'car' : prev.vehicleType,
    }));
  };

  const regionLabel = inputs.region === 'UK' ? 'HMRC' : 'IRS';
  // Rates exist only in pounds and dollars, so the amounts follow the rate, not the site currency
  const currencyCode: Currency = inputs.region === 'UK' ? 'GBP' : 'USD';

  // Compare rates between UK and US for the info panel
  const comparison = useMemo(() => {
    const allMiles = { ...inputs, employerPencePerMile: 0 };
    return {
      uk: calculateBusinessMileage({ ...allMiles, region: 'UK', currency: 'GBP' }),
      us: calculateBusinessMileage({ ...allMiles, region: 'US', currency: 'USD' }),
    };
  }, [inputs]);

  return (
    <ThemeProvider defaultColor="green">
      <Card variant="elevated">
        <CalculatorHeader
          title="Business Mileage Calculator"
          subtitle={`${regionLabel} mileage deduction rates`}
          actions={<CurrencySelector value={inputs.currency} onChange={handleCurrencyChange} />}
        />

        <div className="p-6 md:p-8">
          <div className="space-y-6 mb-8">
            {/* Vehicle Type */}
            <div>
              <Label>Vehicle Type</Label>
              <ButtonGroup
                options={
                  inputs.region === 'US'
                    ? VEHICLE_TYPE_OPTIONS.filter((o) => o.value === 'car')
                    : VEHICLE_TYPE_OPTIONS
                }
                value={inputs.vehicleType}
                onChange={(v) => updateInput('vehicleType', v)}
                aria-label="Vehicle type"
              />
              {inputs.region === 'US' && (
                <p className="text-sm text-[var(--color-muted)] mt-1">
                  The IRS mileage rate is only for cars, vans and pickups.
                  {inputs.currency === 'EUR' &&
                    ' There is no euro mileage rate here, so this shows US rates in dollars. Pick GBP for UK rates.'}
                </p>
              )}
            </div>

            {/* Electric Vehicle Toggle */}
            {inputs.vehicleType === 'car' && (
              <Toggle
                checked={inputs.isElectric}
                onChange={(checked) => updateInput('isElectric', checked)}
                label="Electric or hybrid vehicle"
                description="Toggle if your vehicle is electric or plug-in hybrid"
              />
            )}

            {/* Miles Per Week */}
            <div>
              <Label htmlFor="milesPerWeek" required>
                Business Miles Per Week
              </Label>
              <Input
                id="milesPerWeek"
                type="number"
                min={0}
                max={5000}
                step={10}
                value={inputs.milesPerWeek}
                onChange={(e) => updateInput('milesPerWeek', Number(e.currentTarget.value))}
              />
              <p className="text-sm text-[var(--color-muted)] mt-1">
                Only include miles driven for business purposes, not commuting.
              </p>
            </div>

            {/* Weeks Per Year */}
            <div>
              <Label htmlFor="weeksPerYear">Working Weeks Per Year</Label>
              <Input
                id="weeksPerYear"
                type="number"
                min={1}
                max={52}
                step={1}
                value={inputs.weeksPerYear}
                onChange={(e) => updateInput('weeksPerYear', Number(e.currentTarget.value))}
              />
              <p className="text-sm text-[var(--color-muted)] mt-1">
                Typical: 48 weeks (accounting for holidays).
              </p>
            </div>

            {/* Employer payment */}
            {inputs.region === 'UK' && (
              <div>
                <Label htmlFor="employerPencePerMile">Employer Pays You (pence per mile)</Label>
                <Input
                  id="employerPencePerMile"
                  type="number"
                  min={0}
                  step={1}
                  value={inputs.employerPencePerMile ?? 0}
                  onChange={(e) =>
                    updateInput('employerPencePerMile', Number(e.currentTarget.value))
                  }
                />
                <p className="text-sm text-[var(--color-muted)] mt-1">
                  Leave at 0 if you are self-employed or your employer pays nothing.
                </p>
              </div>
            )}
          </div>

          <Divider />

          {/* Results */}
          <div className="space-y-6">
            {inputs.milesPerWeek > 0 ? (
              <>
                {/* Primary Result: Tax Deduction */}
                <ResultCard
                  label="Annual Mileage Deduction"
                  value={formatCurrency(result.taxDeduction, currencyCode)}
                  subtitle={`${formatNumber(result.annualMiles)} business miles at ${regionLabel} rates`}
                  footer={
                    <>
                      Estimated income tax saving:{' '}
                      <span className="font-semibold text-[var(--color-accent)]">
                        {formatCurrency(result.annualTaxSaving, currencyCode)}
                      </span>{' '}
                      per year (at {Math.round(result.estimatedTaxRate * 100)}% marginal rate).{' '}
                      {inputs.region === 'UK'
                        ? 'If you are self-employed, Class 4 National Insurance falls too.'
                        : 'If you are self-employed, self-employment tax falls too.'}
                    </>
                  }
                />

                {/* Key Metrics */}
                <Grid responsive={{ sm: 2, md: 4 }} gap="md">
                  <MetricCard
                    label="Annual Miles"
                    value={formatNumber(result.annualMiles)}
                    sublabel="business miles"
                  />
                  <MetricCard
                    label="Tax Deduction"
                    value={formatCurrency(result.taxDeduction, currencyCode)}
                    sublabel="claimable amount"
                    valueColor="themed"
                  />
                  <MetricCard
                    label="Tax Saving"
                    value={formatCurrency(result.annualTaxSaving, currencyCode)}
                    sublabel="estimated saving"
                    valueColor="success"
                  />
                  <MetricCard
                    label="Monthly"
                    value={formatCurrency(result.monthlyEquivalent, currencyCode)}
                    sublabel="deduction per month"
                  />
                </Grid>

                {/* Rate Breakdown Table */}
                <div className="bg-[var(--color-night)] rounded-xl p-6 border border-white/10">
                  <h3 className="text-sm font-semibold text-[var(--color-cream)] uppercase tracking-wider mb-4">
                    {inputs.region === 'UK' ? 'HMRC AMAP' : 'IRS'} Rate Breakdown
                  </h3>
                  <div className="space-y-3">
                    {result.rateBreakdown.map((line) => (
                      <div
                        key={line.label}
                        className="flex items-center justify-between py-2 border-b border-white/5 last:border-0"
                      >
                        <div>
                          <span className="text-[var(--color-cream)]">{line.label}</span>
                          <span className="text-[var(--color-muted)] text-sm ml-2">
                            {formatNumber(line.miles)} miles x{' '}
                            {formatPenceOrCents(line.rate, inputs.region)}/mile
                          </span>
                        </div>
                        <span className="font-semibold text-[var(--color-accent)]">
                          {formatCurrency(line.amount, currencyCode)}
                        </span>
                      </div>
                    ))}
                    {result.employerPayment > 0 && (
                      <div className="flex items-center justify-between py-2">
                        <span className="text-[var(--color-cream)]">Paid by your employer</span>
                        <span className="font-semibold text-[var(--color-cream)]">
                          -{formatCurrency(result.employerPayment, currencyCode)}
                        </span>
                      </div>
                    )}
                    <div className="flex items-center justify-between pt-2 border-t border-white/20">
                      <span className="font-semibold text-[var(--color-cream)]">
                        Total Deduction
                      </span>
                      <span className="font-bold text-lg text-[var(--color-accent)]">
                        {formatCurrency(result.taxDeduction, currencyCode)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* UK vs US Comparison */}
                <div className="bg-[var(--color-night)] rounded-xl p-6 border border-white/10">
                  <h3 className="text-sm font-semibold text-[var(--color-cream)] uppercase tracking-wider mb-4">
                    {inputs.region === 'UK' ? 'UK vs US' : 'US vs UK'} Rate Comparison
                  </h3>
                  <Grid responsive={{ sm: 2 }} gap="md">
                    <div
                      className={`p-4 rounded-lg ${inputs.region === 'UK' ? 'bg-[var(--color-accent)]/10 border border-[var(--color-accent)]/30' : 'bg-white/5'}`}
                    >
                      <div className="text-sm text-[var(--color-muted)] mb-1">UK (HMRC)</div>
                      <div className="text-lg font-bold text-[var(--color-cream)]">
                        {formatCurrency(comparison.uk.taxDeduction, 'GBP')}
                      </div>
                      <div className="text-xs text-[var(--color-muted)] mt-1">
                        {inputs.vehicleType === 'car'
                          ? '55p/25p per mile (car)'
                          : `${formatPenceOrCents(comparison.uk.rateBreakdown[0].rate, 'UK')} per mile (${inputs.vehicleType})`}
                      </div>
                    </div>
                    <div
                      className={`p-4 rounded-lg ${inputs.region === 'US' ? 'bg-[var(--color-accent)]/10 border border-[var(--color-accent)]/30' : 'bg-white/5'}`}
                    >
                      <div className="text-sm text-[var(--color-muted)] mb-1">US (IRS)</div>
                      <div className="text-lg font-bold text-[var(--color-cream)]">
                        {inputs.vehicleType === 'car'
                          ? formatCurrency(comparison.us.taxDeduction, 'USD')
                          : 'No rate'}
                      </div>
                      <div className="text-xs text-[var(--color-muted)] mt-1">
                        {inputs.vehicleType === 'car'
                          ? US_IRS_RATE_LABEL
                          : 'IRS rate is for cars only'}
                      </div>
                    </div>
                  </Grid>
                </div>

                {/* Electric Vehicle Note */}
                {result.electricVehicleNote && (
                  <Alert variant="info" title="Electric Vehicle Note">
                    {result.electricVehicleNote}
                  </Alert>
                )}

                {/* Tip */}
                <Alert variant="tip" title="Record keeping">
                  {inputs.region === 'UK'
                    ? 'HMRC requires you to keep a mileage log with dates, destinations, purpose of each trip, and miles driven. Keep records for at least 5 years.'
                    : 'The IRS requires contemporaneous records: date, destination, business purpose, and miles for each trip. A mileage tracking app can simplify this.'}
                </Alert>
              </>
            ) : (
              <Alert variant="info" title="Enter your miles">
                Enter your weekly business miles to calculate your mileage deduction.
              </Alert>
            )}

            {/* Share Results */}
            {inputs.milesPerWeek > 0 && (
              <div className="flex justify-center pt-4">
                <ShareResults
                  result={`${formatNumber(result.annualMiles)} business miles/year = ${formatCurrency(result.taxDeduction, currencyCode)} deduction (${regionLabel} rates). Estimated income tax saving: ${formatCurrency(result.annualTaxSaving, currencyCode)}/year.`}
                  calculatorName="Business Mileage Calculator"
                />
              </div>
            )}
          </div>
        </div>
      </Card>
    </ThemeProvider>
  );
}
