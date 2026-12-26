/**
 * EV vs Gas Calculator - Preact Component
 *
 * Compare the true costs of owning an electric vehicle versus a gas vehicle.
 */

import { useState } from 'preact/hooks';
import { calculateEVvsGas } from './calculations';
import { convertUnits, getDefaultInputs, type EVvsGasInputs } from './types';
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
  ResultCard,
  MetricCard,
  Alert,
  Toggle,
} from '../../ui';
import ShareResults from '../../ui/ShareResults';
import { plural } from '../../../lib/plural';
import PrintResults from '../../ui/PrintResults';
import { useCalculatorState } from '../../../hooks/useCalculatorBase';
export default function EVvsGasCalculator() {
  const { inputs, result, updateInput, setInputs } = useCalculatorState<
    EVvsGasInputs,
    ReturnType<typeof calculateEVvsGas>
  >({
    defaults: () => getDefaultInputs(getInitialCurrency()),
    compute: calculateEVvsGas,
  });

  // Collapsible sections state
  const [expandedSections, setExpandedSections] = useState({
    vehicleCosts: true,
    drivingHabits: true,
    evDetails: false,
    gasDetails: false,
  });

  const currencySymbol = getCurrencySymbol(inputs.currency);

  const handleCurrencyChange = (newCurrency: Currency) => {
    setInputs(getDefaultInputs(newCurrency));
  };

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  const fmt = (value: number) => formatCurrency(value, inputs.currency, 0);

  // Get the maximum cost for bar chart scaling
  const maxCost = Math.max(result.evCosts.total, result.gasCosts.total);

  // Unit labels based on metric preference
  const distanceUnit = inputs.useMetric ? 'km' : 'miles';
  const efficiencyLabel = inputs.useMetric ? 'km/kWh' : 'mi/kWh';
  const gallonName = inputs.currency === 'USD' ? 'US' : 'UK';
  const fuelEfficiencyLabel = inputs.useMetric ? 'km/L' : `${gallonName} MPG`;
  const fuelUnitLabel = inputs.useMetric ? 'litre' : `${gallonName} gallon`;
  const co2Unit = inputs.useMetric ? 'kg' : 'lbs';
  const co2Text = `${Math.abs(result.co2Saved).toLocaleString()} ${co2Unit}`;
  const yearsText = plural(inputs.yearsOwnership, 'year');
  const distanceText = `${Math.round(inputs.annualMiles).toLocaleString()} ${distanceUnit}`;

  return (
    <ThemeProvider defaultColor="green">
      <Card variant="elevated">
        <CalculatorHeader
          title="EV vs Gas Cost Calculator"
          subtitle="Compare the true cost of ownership between electric and gas vehicles"
          actions={<CurrencySelector value={inputs.currency} onChange={handleCurrencyChange} />}
        />

        <div className="p-6 md:p-8">
          <Grid responsive={{ sm: 1, lg: 2 }} gap="lg">
            {/* Left Column - Inputs */}
            <div className="space-y-6">
              {/* Vehicle Costs Section */}
              <div className="rounded-xl bg-[var(--color-surface)] ring-1 ring-white/10 overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggleSection('vehicleCosts')}
                  className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-white/5 transition-colors"
                >
                  <span className="text-sm font-semibold text-green-400 uppercase tracking-wider">
                    Vehicle Costs
                  </span>
                  <span className="text-[var(--color-muted)]">
                    {expandedSections.vehicleCosts ? '-' : '+'}
                  </span>
                </button>

                {expandedSections.vehicleCosts && (
                  <div className="px-4 pb-4 space-y-4">
                    <div>
                      <Label htmlFor="evPrice" required>
                        EV Purchase Price
                      </Label>
                      <Input
                        id="evPrice"
                        variant="currency"
                        currencySymbol={currencySymbol}
                        min={0}
                        step={1000}
                        value={inputs.evPrice}
                        onChange={(e) =>
                          updateInput('evPrice', Number((e.target as HTMLInputElement).value))
                        }
                      />
                    </div>

                    <div>
                      <Label htmlFor="gasPrice" required>
                        Gas Vehicle Purchase Price
                      </Label>
                      <Input
                        id="gasPrice"
                        variant="currency"
                        currencySymbol={currencySymbol}
                        min={0}
                        step={1000}
                        value={inputs.gasPrice}
                        onChange={(e) =>
                          updateInput('gasPrice', Number((e.target as HTMLInputElement).value))
                        }
                      />
                    </div>

                    <div>
                      <Label htmlFor="evTaxCredit">EV Tax Credit / Incentive</Label>
                      <Input
                        id="evTaxCredit"
                        variant="currency"
                        currencySymbol={currencySymbol}
                        min={0}
                        step={500}
                        value={inputs.evTaxCredit}
                        onChange={(e) =>
                          updateInput('evTaxCredit', Number((e.target as HTMLInputElement).value))
                        }
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Driving Habits Section */}
              <div className="rounded-xl bg-[var(--color-surface)] ring-1 ring-white/10 overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggleSection('drivingHabits')}
                  className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-white/5 transition-colors"
                >
                  <span className="text-sm font-semibold text-green-400 uppercase tracking-wider">
                    Driving Habits
                  </span>
                  <span className="text-[var(--color-muted)]">
                    {expandedSections.drivingHabits ? '-' : '+'}
                  </span>
                </button>

                {expandedSections.drivingHabits && (
                  <div className="px-4 pb-4 space-y-4">
                    <div className="py-2">
                      <Toggle
                        label="Use Metric Units"
                        checked={inputs.useMetric}
                        onChange={(checked) => setInputs((prev) => convertUnits(prev, checked))}
                      />
                    </div>

                    <Slider
                      label={`Annual ${distanceUnit.charAt(0).toUpperCase() + distanceUnit.slice(1)} Driven`}
                      value={inputs.annualMiles}
                      onChange={(value) => updateInput('annualMiles', value)}
                      min={1000}
                      max={inputs.useMetric ? 50000 : 30000}
                      step={500}
                      showValue
                      labels={{
                        min: '1K',
                        mid: inputs.useMetric ? '25K' : '15K',
                        max: inputs.useMetric ? '50K' : '30K',
                        current: `${distanceText}/yr`,
                      }}
                    />

                    <Slider
                      label="Years of Ownership"
                      value={inputs.yearsOwnership}
                      onChange={(value) => updateInput('yearsOwnership', value)}
                      min={1}
                      max={15}
                      showValue
                      labels={{
                        min: '1 yr',
                        mid: '8 yrs',
                        max: '15 yrs',
                        current: yearsText,
                      }}
                    />
                  </div>
                )}
              </div>

              {/* EV Details Section */}
              <div className="rounded-xl bg-[var(--color-surface)] ring-1 ring-white/10 overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggleSection('evDetails')}
                  className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-white/5 transition-colors"
                >
                  <span className="text-sm font-semibold text-emerald-400 uppercase tracking-wider">
                    EV Details
                  </span>
                  <span className="text-[var(--color-muted)]">
                    {expandedSections.evDetails ? '-' : '+'}
                  </span>
                </button>

                {expandedSections.evDetails && (
                  <div className="px-4 pb-4 space-y-4">
                    <Slider
                      label="EV Efficiency"
                      value={Math.round(inputs.evEfficiency * 10)}
                      onChange={(value) => updateInput('evEfficiency', value / 10)}
                      min={inputs.useMetric ? 30 : 20}
                      max={inputs.useMetric ? 100 : 60}
                      showValue
                      labels={{
                        min: inputs.useMetric ? '3.0' : '2.0',
                        mid: inputs.useMetric ? '6.5' : '4.0',
                        max: inputs.useMetric ? '10.0' : '6.0',
                        current: (v) => `${(v / 10).toFixed(1)} ${efficiencyLabel}`,
                      }}
                    />

                    <div>
                      <Label htmlFor="electricityRate">Home Electricity Rate (per kWh)</Label>
                      <Input
                        id="electricityRate"
                        type="number"
                        min={0}
                        step={0.01}
                        value={inputs.electricityRate}
                        onChange={(e) =>
                          updateInput(
                            'electricityRate',
                            parseFloat((e.target as HTMLInputElement).value) || 0
                          )
                        }
                      />
                    </div>

                    <Slider
                      label="Home Charging %"
                      value={inputs.homeChargingPercent}
                      onChange={(value) => updateInput('homeChargingPercent', value)}
                      min={0}
                      max={100}
                      step={5}
                      showValue
                      labels={{
                        min: '0%',
                        mid: '50%',
                        max: '100%',
                        current: (v) => `${v}% at home`,
                      }}
                    />

                    <div>
                      <Label htmlFor="publicChargingRate">Public Charging Rate (per kWh)</Label>
                      <Input
                        id="publicChargingRate"
                        type="number"
                        min={0}
                        step={0.01}
                        value={inputs.publicChargingRate}
                        onChange={(e) =>
                          updateInput(
                            'publicChargingRate',
                            parseFloat((e.target as HTMLInputElement).value) || 0
                          )
                        }
                      />
                    </div>

                    <div>
                      <Label htmlFor="evMaintenanceYearly">Annual Maintenance</Label>
                      <Input
                        id="evMaintenanceYearly"
                        variant="currency"
                        currencySymbol={currencySymbol}
                        min={0}
                        step={50}
                        value={inputs.evMaintenanceYearly}
                        onChange={(e) =>
                          updateInput(
                            'evMaintenanceYearly',
                            Number((e.target as HTMLInputElement).value)
                          )
                        }
                      />
                    </div>

                    <div>
                      <Label htmlFor="evInsuranceYearly">Annual Insurance</Label>
                      <Input
                        id="evInsuranceYearly"
                        variant="currency"
                        currencySymbol={currencySymbol}
                        min={0}
                        step={50}
                        value={inputs.evInsuranceYearly}
                        onChange={(e) =>
                          updateInput(
                            'evInsuranceYearly',
                            Number((e.target as HTMLInputElement).value)
                          )
                        }
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Gas Vehicle Details Section */}
              <div className="rounded-xl bg-[var(--color-surface)] ring-1 ring-white/10 overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggleSection('gasDetails')}
                  className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-white/5 transition-colors"
                >
                  <span className="text-sm font-semibold text-orange-400 uppercase tracking-wider">
                    Gas Vehicle Details
                  </span>
                  <span className="text-[var(--color-muted)]">
                    {expandedSections.gasDetails ? '-' : '+'}
                  </span>
                </button>

                {expandedSections.gasDetails && (
                  <div className="px-4 pb-4 space-y-4">
                    <Slider
                      label={`Fuel Efficiency (${fuelEfficiencyLabel})`}
                      value={inputs.gasMpg}
                      onChange={(value) => updateInput('gasMpg', value)}
                      min={inputs.useMetric ? 5 : 15}
                      max={inputs.useMetric ? 25 : 60}
                      showValue
                      labels={{
                        min: inputs.useMetric ? '5' : '15',
                        mid: inputs.useMetric ? '15' : '35',
                        max: inputs.useMetric ? '25' : '60',
                        current: (v) => `${Math.round(v * 10) / 10} ${fuelEfficiencyLabel}`,
                      }}
                    />

                    <div>
                      <Label htmlFor="gasPerGallon">Fuel Price (per {fuelUnitLabel})</Label>
                      <Input
                        id="gasPerGallon"
                        type="number"
                        min={0}
                        step={0.1}
                        value={Math.round(inputs.gasPerGallon * 1000) / 1000}
                        onChange={(e) =>
                          updateInput(
                            'gasPerGallon',
                            parseFloat((e.target as HTMLInputElement).value) || 0
                          )
                        }
                      />
                    </div>

                    <div>
                      <Label htmlFor="gasMaintenanceYearly">Annual Maintenance</Label>
                      <Input
                        id="gasMaintenanceYearly"
                        variant="currency"
                        currencySymbol={currencySymbol}
                        min={0}
                        step={50}
                        value={inputs.gasMaintenanceYearly}
                        onChange={(e) =>
                          updateInput(
                            'gasMaintenanceYearly',
                            Number((e.target as HTMLInputElement).value)
                          )
                        }
                      />
                    </div>

                    <div>
                      <Label htmlFor="gasInsuranceYearly">Annual Insurance</Label>
                      <Input
                        id="gasInsuranceYearly"
                        variant="currency"
                        currencySymbol={currencySymbol}
                        min={0}
                        step={50}
                        value={inputs.gasInsuranceYearly}
                        onChange={(e) =>
                          updateInput(
                            'gasInsuranceYearly',
                            Number((e.target as HTMLInputElement).value)
                          )
                        }
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right Column - Results */}
            <div className="space-y-6">
              {/* Winner Badge */}
              <ResultCard
                label="Better Choice"
                value={
                  result.betterChoice === 'equal'
                    ? 'About Equal'
                    : result.betterChoice === 'ev'
                      ? 'Electric Vehicle'
                      : 'Gas Vehicle'
                }
                subtitle={
                  result.betterChoice === 'equal'
                    ? `Costs are within ${currencySymbol}100 of each other`
                    : result.totalSavings > 0
                      ? `EV saves ${fmt(result.totalSavings)} over ${yearsText}`
                      : `Gas saves ${fmt(-result.totalSavings)} over ${yearsText}`
                }
              />

              {/* Side by side comparison */}
              <Grid responsive={{ sm: 2 }} gap="md">
                <div className="bg-emerald-900/20 rounded-xl p-4 border border-emerald-500/30">
                  <h3 className="text-sm font-medium text-emerald-400 mb-3">ELECTRIC VEHICLE</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-[var(--color-muted)] text-sm">Purchase</span>
                      <span className="text-[var(--color-cream)]">
                        {fmt(result.evCosts.purchase)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--color-muted)] text-sm">Incentives</span>
                      <span className="text-green-400">{fmt(result.evCosts.incentives)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--color-muted)] text-sm">Fuel</span>
                      <span className="text-[var(--color-cream)]">{fmt(result.evCosts.fuel)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--color-muted)] text-sm">Maintenance</span>
                      <span className="text-[var(--color-cream)]">
                        {fmt(result.evCosts.maintenance)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--color-muted)] text-sm">Insurance</span>
                      <span className="text-[var(--color-cream)]">
                        {fmt(result.evCosts.insurance)}
                      </span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-white/10">
                      <span className="text-[var(--color-cream)] font-medium">Total</span>
                      <span className="text-emerald-400 font-bold">
                        {fmt(result.evCosts.total)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="bg-orange-900/20 rounded-xl p-4 border border-orange-500/30">
                  <h3 className="text-sm font-medium text-orange-400 mb-3">GAS VEHICLE</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-[var(--color-muted)] text-sm">Purchase</span>
                      <span className="text-[var(--color-cream)]">
                        {fmt(result.gasCosts.purchase)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--color-muted)] text-sm">Incentives</span>
                      <span className="text-[var(--color-muted)]">{fmt(0)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--color-muted)] text-sm">Fuel</span>
                      <span className="text-[var(--color-cream)]">{fmt(result.gasCosts.fuel)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--color-muted)] text-sm">Maintenance</span>
                      <span className="text-[var(--color-cream)]">
                        {fmt(result.gasCosts.maintenance)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--color-muted)] text-sm">Insurance</span>
                      <span className="text-[var(--color-cream)]">
                        {fmt(result.gasCosts.insurance)}
                      </span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-white/10">
                      <span className="text-[var(--color-cream)] font-medium">Total</span>
                      <span className="text-orange-400 font-bold">
                        {fmt(result.gasCosts.total)}
                      </span>
                    </div>
                  </div>
                </div>
              </Grid>

              {/* Savings breakdown */}
              <Grid responsive={{ sm: 3 }} gap="md">
                <MetricCard
                  label="Monthly Savings"
                  value={`${result.savingsPerMonth >= 0 ? '+' : ''}${fmt(result.savingsPerMonth)}`}
                />
                <MetricCard
                  label="Yearly Savings"
                  value={`${result.savingsPerYear >= 0 ? '+' : ''}${fmt(result.savingsPerYear)}`}
                />
                <MetricCard
                  label="Break-even"
                  value={
                    result.gasAheadAfterYears >= 0
                      ? `Gas ahead after ${result.gasAheadAfterYears} yrs`
                      : result.breakEvenYears < 0
                        ? 'Never'
                        : result.breakEvenYears === 0
                          ? 'Immediate'
                          : `${result.breakEvenYears} yrs`
                  }
                />
              </Grid>

              {/* Cost comparison bar */}
              <div className="rounded-xl bg-[var(--color-surface)] p-4 ring-1 ring-white/10">
                <h3 className="text-sm font-medium text-[var(--color-muted)] mb-4">
                  Total Cost Comparison
                </h3>
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-emerald-400">EV</span>
                      <span className="text-[var(--color-cream)]">{fmt(result.evCosts.total)}</span>
                    </div>
                    <div className="h-4 bg-gray-700 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 rounded-full transition-all duration-500"
                        style={{ width: `${(result.evCosts.total / maxCost) * 100}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-orange-400">Gas</span>
                      <span className="text-[var(--color-cream)]">
                        {fmt(result.gasCosts.total)}
                      </span>
                    </div>
                    <div className="h-4 bg-gray-700 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-orange-600 to-orange-400 rounded-full transition-all duration-500"
                        style={{ width: `${(result.gasCosts.total / maxCost) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* CO2 Savings */}
              <Alert variant="tip" title="Environmental Impact">
                <p className="text-sm">
                  {result.co2Saved >= 0 ? (
                    <>
                      Over {yearsText}, the EV saves approximately <strong>{co2Text}</strong> of CO2
                      emissions compared to the gas vehicle.
                    </>
                  ) : (
                    <>
                      Over {yearsText}, the EV emits approximately <strong>{co2Text}</strong> more
                      CO2 than the gas vehicle.
                    </>
                  )}
                </p>
              </Alert>

              {/* Year by year breakdown */}
              <div className="rounded-xl bg-[var(--color-surface)] p-4 ring-1 ring-white/10">
                <h3 className="text-sm font-medium text-[var(--color-muted)] mb-4">
                  Cumulative Cost by Year
                </h3>
                <div
                  className="overflow-x-auto"
                  tabIndex={0}
                  role="region"
                  aria-label="Table, scrolls sideways"
                >
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-[var(--color-muted)]">
                        <th className="text-left py-2">Year</th>
                        <th className="text-right py-2">EV Total</th>
                        <th className="text-right py-2">Gas Total</th>
                        <th className="text-right py-2">Difference</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.yearlyCostComparison.map((row) => (
                        <tr key={row.year} className="border-t border-white/5">
                          <td className="py-2 text-[var(--color-cream)]">Year {row.year}</td>
                          <td className="py-2 text-right text-emerald-400">{fmt(row.evTotal)}</td>
                          <td className="py-2 text-right text-orange-400">{fmt(row.gasTotal)}</td>
                          <td
                            className={`py-2 text-right font-medium ${row.gasTotal - row.evTotal >= 0 ? 'text-green-400' : 'text-red-400'}`}
                          >
                            {row.gasTotal - row.evTotal >= 0 ? '+' : ''}
                            {fmt(row.gasTotal - row.evTotal)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Considerations */}
              <Alert variant="info" title="Things to Consider">
                <ul className="text-sm space-y-1 mt-1">
                  <li>Residual/resale value not included in this comparison</li>
                  <li>Charging infrastructure may vary by location</li>
                  <li>Electricity costs vary significantly by region and time of use</li>
                  <li>EV battery replacement costs (typically after 8+ years) not factored</li>
                </ul>
              </Alert>

              {/* Share and Print */}
              <div className="flex justify-center gap-4 pt-4">
                <ShareResults
                  result={`EV vs Gas: ${result.betterChoice === 'equal' ? 'About equal' : result.betterChoice === 'ev' ? 'EV wins' : 'Gas wins'}! EV total: ${fmt(result.evCosts.total)}, Gas total: ${fmt(result.gasCosts.total)}. Difference: ${fmt(Math.abs(result.totalSavings))} over ${yearsText}.`}
                  calculatorName="EV vs Gas Calculator"
                />
                <PrintResults
                  title="EV vs Gas Cost Comparison"
                  results={[
                    { label: 'Analysis Period', value: yearsText },
                    {
                      label: 'Annual Mileage',
                      value: distanceText,
                    },
                    { label: 'EV Total Cost', value: fmt(result.evCosts.total) },
                    { label: 'Gas Total Cost', value: fmt(result.gasCosts.total) },
                    { label: 'Cost Difference', value: fmt(Math.abs(result.totalSavings)) },
                    {
                      label: 'Better Choice',
                      value:
                        result.betterChoice === 'equal'
                          ? 'About Equal'
                          : result.betterChoice === 'ev'
                            ? 'Electric Vehicle'
                            : 'Gas Vehicle',
                    },
                    {
                      label: result.co2Saved >= 0 ? 'CO2 Saved' : 'Extra CO2 from the EV',
                      value: co2Text,
                    },
                  ]}
                />
              </div>
            </div>
          </Grid>
        </div>
      </Card>
    </ThemeProvider>
  );
}
