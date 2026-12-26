import { calculateCapitalGainsTax, formatCurrency, formatPercent } from './calculations';
import {
  getDefaultInputs,
  HOME_EXCLUSION_MIN_MONTHS,
  lossDeductionLimit,
  NIIT_THRESHOLDS,
  LTCG_BRACKETS,
  type USCapitalGainsInputs,
  type FilingStatus,
  type AssetType,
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
import { STANDARD_DEDUCTION } from '../../../lib/us-tax';
import ShareResults from '../../ui/ShareResults';
import { rateYear } from '../../../lib/rateYear';
import { useCalculatorBase } from '../../../hooks/useCalculatorBase';
const FILING_STATUS_OPTIONS = [
  { value: 'single', label: 'Single' },
  { value: 'married_jointly', label: 'Married Joint' },
  { value: 'married_separately', label: 'Married Sep.' },
  { value: 'head_of_household', label: 'Head of House' },
];

const ASSET_TYPE_OPTIONS = [
  { value: 'stocks', label: 'Stocks/ETFs' },
  { value: 'crypto', label: 'Crypto' },
  { value: 'real_estate', label: 'Real Estate' },
  { value: 'other', label: 'Other' },
];

export default function USCapitalGainsTaxCalculator() {
  const { inputs, result, updateInput } = useCalculatorBase<
    USCapitalGainsInputs,
    ReturnType<typeof calculateCapitalGainsTax>
  >({
    slug: 'calc-us-capital-gains-inputs',
    defaults: getDefaultInputs,
    compute: calculateCapitalGainsTax,
  });

  const isLoss = inputs.salePrice < inputs.purchasePrice;
  const gain = inputs.salePrice - inputs.purchasePrice;
  const lossCap = formatCurrency(lossDeductionLimit(inputs.filingStatus));
  const isRealEstate = inputs.assetType === 'real_estate';
  const isHomeLoss = isLoss && isRealEstate && inputs.isMainHome === true;
  const year = rateYear();
  const [zeroRateTop, fifteenRateTop] = LTCG_BRACKETS[year][inputs.filingStatus].map((b) => b.max);

  return (
    <ThemeProvider defaultColor="green">
      <Card variant="elevated">
        <CalculatorHeader
          title="Capital Gains Tax Calculator"
          subtitle="Calculate tax on stocks, crypto, and other investments"
        />

        <div className="p-6 md:p-8">
          {/* Input Section */}
          <div className="space-y-6 mb-8">
            {/* Filing Status */}
            <div>
              <Label required>Filing Status</Label>
              <ButtonGroup
                options={FILING_STATUS_OPTIONS}
                value={inputs.filingStatus}
                onChange={(value) => updateInput('filingStatus', value as FilingStatus)}
              />
            </div>

            {/* Asset Type */}
            <div>
              <Label>Asset Type</Label>
              <ButtonGroup
                options={ASSET_TYPE_OPTIONS}
                value={inputs.assetType}
                onChange={(value) => updateInput('assetType', value as AssetType)}
              />
              {isRealEstate && (
                <>
                  <label className="flex items-start gap-3 mt-3 text-sm text-[var(--color-subtle)] cursor-pointer">
                    <input
                      id="isMainHome"
                      type="checkbox"
                      checked={inputs.isMainHome ?? false}
                      onChange={(e) => updateInput('isMainHome', e.currentTarget.checked)}
                      className="mt-1"
                    />
                    I owned this home and lived in it for at least 2 of the last 5 years
                  </label>
                  <p className="text-xs text-[var(--color-muted)] mt-1">
                    That usually leaves out up to $250,000 of gain ($500,000 filing jointly). For a
                    rental, tax on past depreciation is not included here, so the real tax can be
                    higher.
                  </p>
                  {inputs.isMainHome &&
                    inputs.holdingPeriodMonths > 0 &&
                    inputs.holdingPeriodMonths < HOME_EXCLUSION_MIN_MONTHS && (
                      <p className="text-xs text-amber-400 mt-1">
                        The exclusion needs at least {HOME_EXCLUSION_MIN_MONTHS} months of
                        ownership. Your holding period is{' '}
                        {plural(inputs.holdingPeriodMonths, 'month')}, so it is not used.
                      </p>
                    )}
                </>
              )}
              {inputs.assetType === 'other' && (
                <p className="text-xs text-[var(--color-muted)] mt-3">
                  Collectibles such as coins, art and precious metals held more than 12 months are
                  taxed at up to 28%, not 15% or 20%, so the real tax can be higher than shown here.
                </p>
              )}
            </div>

            {/* Purchase Price */}
            <div>
              <Label htmlFor="purchasePrice" required>
                Purchase Price (Cost Basis)
              </Label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 z-10 text-[var(--color-muted)]">
                  $
                </span>
                <Input
                  id="purchasePrice"
                  type="number"
                  value={inputs.purchasePrice}
                  onChange={(e) => updateInput('purchasePrice', Number(e.currentTarget.value))}
                  min={0}
                  step={100}
                  className="pl-8"
                />
              </div>
              <p className="text-xs text-[var(--color-muted)] mt-1">
                Original purchase price including fees
              </p>
            </div>

            {/* Sale Price */}
            <div>
              <Label htmlFor="salePrice" required>
                Sale Price
              </Label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 z-10 text-[var(--color-muted)]">
                  $
                </span>
                <Input
                  id="salePrice"
                  type="number"
                  value={inputs.salePrice}
                  onChange={(e) => updateInput('salePrice', Number(e.currentTarget.value))}
                  min={0}
                  step={100}
                  className="pl-8"
                />
              </div>
              <p className="text-xs text-[var(--color-muted)] mt-1">
                Amount received from sale (after fees)
              </p>
            </div>

            {/* Holding Period */}
            <div>
              <Label htmlFor="holdingPeriodMonths" required>
                Holding Period (Months)
              </Label>
              <Input
                id="holdingPeriodMonths"
                type="number"
                value={inputs.holdingPeriodMonths}
                onChange={(e) => updateInput('holdingPeriodMonths', Number(e.currentTarget.value))}
                min={1}
                max={600}
                step={1}
              />
              <p className="text-xs text-[var(--color-muted)] mt-1">
                Months held (more than 12 months = long-term)
              </p>
            </div>

            {/* Other Income */}
            <div>
              <Label htmlFor="otherIncome" required>
                Other Annual Income
              </Label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 z-10 text-[var(--color-muted)]">
                  $
                </span>
                <Input
                  id="otherIncome"
                  type="number"
                  value={inputs.otherIncome}
                  onChange={(e) => updateInput('otherIncome', Number(e.currentTarget.value))}
                  min={0}
                  step={1000}
                  className="pl-8"
                />
              </div>
              <p className="text-xs text-[var(--color-muted)] mt-1">
                Salary, wages, and other income (affects tax bracket)
              </p>
            </div>
          </div>

          {/* Results Section */}
          {!(inputs.salePrice > 0) ? (
            <Alert variant="info" title="Enter the sale price">
              If the asset is now worthless, enter 0.01 to see the full loss.
            </Alert>
          ) : !(inputs.holdingPeriodMonths > 0) ? (
            <Alert variant="info" title="Enter the holding period">
              The number of months you held the asset sets the tax rate.
            </Alert>
          ) : (
            <div className="space-y-6">
              {/* Main Result */}
              {isLoss ? (
                <div className="rounded-2xl p-6 bg-blue-950/50 border-2 border-blue-500/30">
                  <div role="status" className="text-center">
                    <p className="text-sm text-[var(--color-muted)] mb-1">Capital Loss</p>
                    <p className="text-4xl md:text-5xl font-display font-bold text-blue-400">
                      {formatCurrency(Math.abs(gain))}
                    </p>
                    <p className="text-sm text-[var(--color-muted)] mt-2">
                      {isHomeLoss
                        ? 'A loss on your own home cannot be deducted'
                        : `Can offset gains or up to ${lossCap} of income per year`}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl p-6 bg-emerald-950/50 border-2 border-emerald-500/30">
                  <div role="status" className="text-center">
                    <p className="text-sm text-[var(--color-muted)] mb-1">Capital Gains Tax</p>
                    <p className="text-4xl md:text-5xl font-display font-bold text-rose-400">
                      {formatCurrency(result.totalTax)}
                    </p>
                    <div className="flex items-center justify-center gap-4 mt-3">
                      <div>
                        <p className="text-xs text-[var(--color-muted)]">Gain</p>
                        <p className="text-lg font-semibold text-emerald-400">
                          {formatCurrency(result.capitalGain)}
                        </p>
                      </div>
                      <div className="w-px h-8 bg-white/10"></div>
                      <div>
                        <p className="text-xs text-[var(--color-muted)]">Effective Rate</p>
                        <p className="text-lg font-semibold text-emerald-300">
                          {formatPercent(result.effectiveRate)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Holding Period Status */}
              {!isLoss && (
                <div
                  className={`rounded-xl p-4 border ${
                    result.isLongTerm
                      ? 'bg-emerald-950/30 border-emerald-500/30'
                      : 'bg-amber-950/30 border-amber-500/30'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <svg
                      className={`w-5 h-5 mt-0.5 flex-shrink-0 ${
                        result.isLongTerm ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                    <div>
                      <p
                        className={`font-medium ${
                          result.isLongTerm ? 'text-emerald-400' : 'text-amber-400'
                        }`}
                      >
                        {result.holdingPeriodLabel}
                      </p>
                      <p className="text-sm text-[var(--color-subtle)] mt-1">
                        {result.isLongTerm
                          ? `Long-term gains taxed at preferential rates (0%, 15%, or 20%).`
                          : `Short-term gains taxed as ordinary income (up to 37%).`}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Long-Term Comparison (if short-term) */}
              {result.longTermComparison && (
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
                        d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"
                      />
                    </svg>
                    <div>
                      <p className="text-emerald-400 font-medium">Wait to Save on Taxes</p>
                      <p className="text-sm text-[var(--color-subtle)] mt-1">
                        If you sell no earlier than the day after the one-year anniversary of your
                        purchase
                        {result.longTermComparison.monthsUntilLongTerm > 0 &&
                          ` (about ${result.longTermComparison.monthsUntilLongTerm} more month${
                            result.longTermComparison.monthsUntilLongTerm === 1 ? '' : 's'
                          })`}
                        , your tax would be{' '}
                        <span className="text-emerald-400 font-semibold">
                          {formatCurrency(result.longTermComparison.wouldBeLongTermTax)}
                        </span>{' '}
                        instead of {formatCurrency(result.totalTax)}.
                      </p>
                      <p className="text-lg font-bold text-emerald-400 mt-2">
                        Potential savings: {formatCurrency(result.longTermComparison.savings)}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Tax Breakdown */}
              {!isLoss && (
                <div className="bg-white/5 rounded-xl p-4">
                  <h3 className="text-sm font-medium text-[var(--color-muted)] mb-3">
                    Tax Breakdown
                  </h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between text-[var(--color-subtle)]">
                      <span>Capital gain</span>
                      <span className="text-emerald-400">{formatCurrency(result.capitalGain)}</span>
                    </div>
                    {result.homeExclusion > 0 && (
                      <div className="flex justify-between text-[var(--color-subtle)]">
                        <span>Main home exclusion</span>
                        <span className="text-emerald-400">
                          -{formatCurrency(result.homeExclusion)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between text-[var(--color-subtle)]">
                      <span>{result.isLongTerm ? 'Long-term rate' : 'Top short-term rate'}</span>
                      <span className="text-[var(--color-cream)]">
                        {formatPercent(result.taxRate)}
                      </span>
                    </div>
                    <div className="flex justify-between text-[var(--color-subtle)]">
                      <span>Capital gains tax</span>
                      <span className="text-rose-400">
                        {formatCurrency(result.capitalGainsTax)}
                      </span>
                    </div>
                    {result.niitApplies && (
                      <div className="flex justify-between text-[var(--color-subtle)]">
                        <span>NIIT (3.8%)</span>
                        <span className="text-rose-400">{formatCurrency(result.niitAmount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between border-t border-white/10 pt-2 mt-2">
                      <span className="text-[var(--color-cream)] font-medium">Total tax</span>
                      <span className="text-rose-400 font-semibold">
                        {formatCurrency(result.totalTax)}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Net Proceeds */}
              {!isLoss && (
                <Grid responsive={{ sm: 2 }} gap="md">
                  <div className="bg-white/5 rounded-xl p-4">
                    <p className="text-xs text-[var(--color-muted)]">Sale Proceeds</p>
                    <p className="text-2xl font-semibold text-[var(--color-cream)]">
                      {formatCurrency(inputs.salePrice)}
                    </p>
                  </div>
                  <div className="bg-emerald-950/30 rounded-xl p-4 border border-emerald-500/30">
                    <p className="text-xs text-[var(--color-muted)]">After Tax</p>
                    <p className="text-2xl font-semibold text-emerald-400">
                      {formatCurrency(result.netProceeds)}
                    </p>
                  </div>
                </Grid>
              )}

              {/* NIIT Warning */}
              {result.niitApplies && (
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
                      <p className="text-amber-400 font-medium">Net Investment Income Tax (NIIT)</p>
                      <p className="text-sm text-[var(--color-subtle)] mt-1">
                        Your income exceeds {formatCurrency(NIIT_THRESHOLDS[inputs.filingStatus])},
                        triggering an additional 3.8% tax on investment income.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Tax Loss Info */}
              {isLoss && !isHomeLoss && (
                <div className="bg-blue-950/30 rounded-xl p-4 border border-blue-500/30">
                  <h3 className="text-sm font-medium text-blue-400 mb-3">
                    Using Your Capital Loss
                  </h3>
                  <div className="space-y-2 text-sm text-[var(--color-subtle)]">
                    <p>
                      • <strong>Offset gains:</strong> Use this loss to offset any capital gains
                      from other sales
                    </p>
                    <p>
                      • <strong>Deduct from income:</strong> Deduct up to {lossCap} per year from
                      ordinary income
                    </p>
                    <p>
                      • <strong>Carry forward:</strong> Unused losses carry forward to future tax
                      years indefinitely
                    </p>
                  </div>
                </div>
              )}

              {/* Rates Reference */}
              <div className="bg-white/5 rounded-xl p-4">
                <h3 className="text-sm font-medium text-[var(--color-muted)] mb-1">
                  {year} Long-Term Capital Gains Rates
                </h3>
                <p className="text-xs text-[var(--color-muted)] mb-3">
                  Taxable income, after the standard deduction (
                  {formatCurrency(STANDARD_DEDUCTION[year][inputs.filingStatus])})
                </p>
                <div className="space-y-2 text-sm text-[var(--color-subtle)]">
                  <div className="flex justify-between">
                    <span>0%</span>
                    <span>Up to {formatCurrency(zeroRateTop)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>15%</span>
                    <span>
                      {formatCurrency(zeroRateTop + 1)} - {formatCurrency(fifteenRateTop)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>20%</span>
                    <span>Over {formatCurrency(fifteenRateTop)}</span>
                  </div>
                  <p className="text-xs text-[var(--color-muted)] mt-2">
                    Short-term gains are taxed at ordinary income rates (10-37%). NIIT adds 3.8% for
                    high earners.
                  </p>
                </div>
              </div>

              <div className="flex justify-center pt-4">
                <ShareResults
                  result={
                    isLoss
                      ? `Capital loss: ${formatCurrency(Math.abs(gain))}. ${
                          isHomeLoss
                            ? 'A loss on your own home cannot be deducted.'
                            : `Can offset gains or deduct up to ${lossCap}/year from income.`
                        }`
                      : `Capital gains tax: ${formatCurrency(result.totalTax)} on ${formatCurrency(result.capitalGain)} gain (${result.isLongTerm ? 'long-term' : 'short-term'}). Effective rate: ${formatPercent(result.effectiveRate)}. Net proceeds: ${formatCurrency(result.netProceeds)}.`
                  }
                  calculatorName="Capital Gains Tax Calculator"
                />
              </div>
            </div>
          )}
        </div>
      </Card>
    </ThemeProvider>
  );
}
