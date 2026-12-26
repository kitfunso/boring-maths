import { calculateCouncilTax, COUNCIL_TAX_RATES, formatCurrency } from './calculations';
import {
  getDefaultInputs,
  PROPERTY_BAND_LABELS,
  REGION_LABELS,
  nationOf,
  type CouncilTaxInputs,
  type PropertyBand,
  type CouncilRegion,
} from './types';
import { ThemeProvider, Card, CalculatorHeader, Label, Select, Grid, Toggle } from '../../ui';
import ShareResults from '../../ui/ShareResults';
import { useCalculatorBase } from '../../../hooks/useCalculatorBase';
import { rateYear, ukTaxYearLabel } from '../../../lib/rateYear';
export default function CouncilTaxCalculator() {
  const year = rateYear('04-01');
  const ratesYear = COUNCIL_TAX_RATES[year].year;
  const { inputs, result, updateInput, setInputs } = useCalculatorBase<
    CouncilTaxInputs,
    ReturnType<typeof calculateCouncilTax>
  >({
    slug: 'calc-council-tax-inputs',
    defaults: getDefaultInputs,
    compute: calculateCouncilTax,
  });

  const bandLabels = PROPERTY_BAND_LABELS[nationOf(inputs.region)];
  const bandOptions = Object.entries(bandLabels).map(([value, label]) => ({
    value,
    label,
  }));

  const regionOptions = Object.entries(REGION_LABELS).map(([value, label]) => ({
    value,
    label,
  }));

  return (
    <ThemeProvider defaultColor="blue">
      <Card variant="elevated">
        <CalculatorHeader
          title="Council Tax Calculator"
          subtitle="Estimate your annual council tax based on property band and region"
        />

        <div className="p-6 md:p-8">
          <div className="space-y-6 mb-8">
            {/* Region */}
            <div>
              <Label htmlFor="region" required>
                Council Region
              </Label>
              <Select
                id="region"
                value={inputs.region}
                onChange={(value) => {
                  const region = value as CouncilRegion;
                  setInputs((prev) => ({
                    ...prev,
                    region,
                    propertyBand: PROPERTY_BAND_LABELS[nationOf(region)][prev.propertyBand]
                      ? prev.propertyBand
                      : 'H',
                  }));
                }}
                options={regionOptions}
              />
            </div>

            {/* Property Band */}
            <div>
              <Label htmlFor="propertyBand" required>
                Property Band
              </Label>
              <Select
                id="propertyBand"
                value={inputs.propertyBand}
                onChange={(value) => updateInput('propertyBand', value as PropertyBand)}
                options={bandOptions}
              />
            </div>

            {/* Single Person Discount */}
            <Toggle
              checked={inputs.singlePersonDiscount}
              onChange={(val) => updateInput('singlePersonDiscount', val)}
              label="Single person discount (25% off)"
            />

            {/* Second Home */}
            <Toggle
              checked={inputs.isSecondHome}
              onChange={(val) => updateInput('isSecondHome', val)}
              label="Second home (100% premium; Scottish and Welsh councils can charge more)"
            />
            {inputs.singlePersonDiscount && inputs.isSecondHome && (
              <p className="text-sm text-[var(--color-muted)]">
                The single person discount does not apply to a second home.
              </p>
            )}
          </div>

          {/* Results */}
          <div className="space-y-6">
            <div className="rounded-2xl p-6 border-2 bg-blue-950/50 border-blue-500/30">
              <div role="status" className="text-center">
                <p className="text-sm text-[var(--color-muted)] mb-1">
                  Estimated Annual Council Tax
                </p>
                <p className="text-4xl md:text-5xl font-display font-bold text-blue-400">
                  {formatCurrency(result.annualTax)}
                </p>
                <p className="text-sm text-[var(--color-muted)] mt-2">
                  {formatCurrency(result.monthlyTax)} a month over 12 months, or 10 payments of{' '}
                  {formatCurrency(Math.round(result.annualTax / 10))}
                </p>
              </div>
            </div>

            {result.discountReason && (
              <div
                className={`rounded-xl p-4 border ${
                  inputs.isSecondHome
                    ? 'bg-amber-950/30 border-amber-500/30'
                    : 'bg-emerald-950/30 border-emerald-500/30'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className={inputs.isSecondHome ? 'text-amber-400' : 'text-emerald-400'}>
                    {result.discountReason} ({formatCurrency(result.discount)})
                  </span>
                </div>
              </div>
            )}

            {/* Reference Info */}
            <div className="bg-white/5 rounded-xl p-4">
              <h3 className="text-sm font-medium text-[var(--color-muted)] mb-3">Reference</h3>
              <Grid responsive={{ sm: 2, md: 3 }} gap="sm">
                <div>
                  <p className="text-xs text-[var(--color-muted)]">
                    Band D Rate {ukTaxYearLabel(ratesYear)}
                  </p>
                  <p className="text-lg font-semibold text-[var(--color-cream)]">
                    {formatCurrency(result.bandDRate)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[var(--color-muted)]">Band Multiplier</p>
                  <p className="text-lg font-semibold text-[var(--color-cream)]">
                    {result.bandMultiplier.toFixed(3)}×
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[var(--color-muted)]">Weekly Cost</p>
                  <p className="text-lg font-semibold text-blue-400">
                    {formatCurrency(Math.round(result.annualTax / 52))}
                  </p>
                </div>
              </Grid>
              {ratesYear !== year && (
                <p className="text-sm text-amber-400 mt-3">
                  The average rates for {ukTaxYearLabel(year)} are not in this calculator yet. Your
                  new bill is probably higher.
                </p>
              )}
            </div>

            <div className="flex justify-center pt-4">
              <ShareResults
                result={`Council Tax estimate: ${formatCurrency(result.annualTax)}/year (${formatCurrency(result.monthlyTax)}/month) for Band ${inputs.propertyBand} in ${REGION_LABELS[inputs.region]}.${result.discountReason && ` ${result.discountReason}.`}`}
                calculatorName="Council Tax Calculator"
              />
            </div>
          </div>
        </div>
      </Card>
    </ThemeProvider>
  );
}
