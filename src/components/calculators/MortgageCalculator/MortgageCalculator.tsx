/**
 * Mortgage Calculator - React Component
 *
 * Calculate monthly mortgage payments with principal, interest, taxes, and insurance.
 */

import { useMemo, useEffect, useRef } from 'preact/hooks';
import { useLocalStorage } from '../../../hooks/useLocalStorage';
import { calculateMortgage, formatCurrency } from './calculations';
import { loanToValue } from '../USMortgageCalculator/calculations';
import { getDefaultInputs, type MortgageInputs, type MortgageResult } from './types';
import { type Currency, getCurrencySymbol, getInitialCurrency } from '../../../lib/regions';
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
import PrintResults from '../../ui/PrintResults';

export default function MortgageCalculator() {
  const [inputs, setInputs] = useLocalStorage<MortgageInputs>('calc-mortgage-inputs', () =>
    getDefaultInputs(getInitialCurrency())
  );

  // Load inputs from URL parameters on mount (for shared links)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const urlInputs: Partial<MortgageInputs> = {};

    if (params.has('homePrice')) urlInputs.homePrice = Number(params.get('homePrice'));
    if (params.has('downPayment')) urlInputs.downPayment = Number(params.get('downPayment'));
    if (params.has('interestRate')) urlInputs.interestRate = Number(params.get('interestRate'));
    if (params.has('loanTermYears')) urlInputs.loanTermYears = Number(params.get('loanTermYears'));
    if (params.has('propertyTax')) urlInputs.propertyTax = Number(params.get('propertyTax'));
    if (params.has('homeInsurance')) urlInputs.homeInsurance = Number(params.get('homeInsurance'));
    if (params.has('hoaFees')) urlInputs.hoaFees = Number(params.get('hoaFees'));
    if (params.has('currency')) urlInputs.currency = params.get('currency') as Currency;

    if (Object.keys(urlInputs).length > 0) {
      setInputs((prev) => ({ ...prev, ...urlInputs }));
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  const currencySymbol = getCurrencySymbol(inputs.currency);

  // Validation: ensure down payment doesn't exceed home price
  const validationError = useMemo(() => {
    if (inputs.downPayment > inputs.homePrice) {
      return 'Down payment cannot exceed home price';
    }
    if (inputs.homePrice <= 0) {
      return 'Please enter a valid home price';
    }
    if (inputs.interestRate <= 0) {
      return 'Please enter your interest rate';
    }
    return null;
  }, [inputs.downPayment, inputs.homePrice, inputs.interestRate]);

  const result: MortgageResult = useMemo(() => {
    // Return safe defaults if validation fails
    if (validationError) {
      return {
        currency: inputs.currency,
        loanAmount: 0,
        monthlyPI: 0,
        monthlyTax: 0,
        monthlyInsurance: 0,
        monthlyHOA: 0,
        monthlyTotal: 0,
        totalPayments: 0,
        totalInterest: 0,
        downPaymentPercent: 0,
        ltvRatio: 0,
      };
    }
    return calculateMortgage(inputs);
  }, [inputs, validationError]);

  const updateInput = <K extends keyof MortgageInputs>(field: K, value: MortgageInputs[K]) => {
    setInputs((prev) => ({ ...prev, [field]: value }));
  };

  const handleCurrencyChange = (newCurrency: Currency) => {
    depositShare.current = null;
    setInputs(getDefaultInputs(newCurrency));
  };

  // The handler runs on each key, so the share cannot be read back from the rounded deposit.
  const depositShare = useRef<number | null>(null);

  const handleHomePriceChange = (newPrice: number) => {
    const { homePrice, downPayment } = inputs;
    if (depositShare.current === null && homePrice > 0 && downPayment <= homePrice) {
      depositShare.current = downPayment / homePrice;
    }
    const share = depositShare.current;
    setInputs((prev) => ({
      ...prev,
      homePrice: newPrice,
      downPayment: share === null ? prev.downPayment : Math.round(newPrice * share),
    }));
  };

  const handleDownPaymentChange = (newDownPayment: number) => {
    depositShare.current = null;
    updateInput('downPayment', newDownPayment);
  };

  return (
    <ThemeProvider defaultColor="green">
      <Card variant="elevated">
        <CalculatorHeader
          title="Calculate Your Mortgage"
          subtitle="Estimate your monthly payment and total cost"
          actions={<CurrencySelector value={inputs.currency} onChange={handleCurrencyChange} />}
        />

        <div className="p-6 md:p-8">
          <div className="space-y-6 mb-8">
            {/* Home Price & Down Payment */}
            <Grid responsive={{ sm: 1, md: 2 }} gap="lg">
              <div>
                <Label htmlFor="homePrice" required>
                  Home Price
                </Label>
                <Input
                  id="homePrice"
                  variant="currency"
                  currencySymbol={currencySymbol}
                  min={0}
                  step={10000}
                  value={inputs.homePrice}
                  onChange={(e) => handleHomePriceChange(Number(e.currentTarget.value))}
                />
              </div>

              <div>
                <Label htmlFor="downPayment" required>
                  Down Payment ({result.downPaymentPercent}%)
                </Label>
                <Input
                  id="downPayment"
                  variant="currency"
                  currencySymbol={currencySymbol}
                  min={0}
                  step={1000}
                  value={inputs.downPayment}
                  onChange={(e) => handleDownPaymentChange(Number(e.currentTarget.value))}
                />
              </div>
            </Grid>

            {/* Interest Rate: the box takes any quoted rate, the slider moves in eighths */}
            <div>
              <Label htmlFor="interestRate" required>
                Interest Rate
              </Label>
              <Input
                id="interestRate"
                variant="percentage"
                min={0}
                max={15}
                step={0.125}
                value={Math.round(inputs.interestRate * 100000) / 1000}
                onChange={(e) => updateInput('interestRate', Number(e.currentTarget.value) / 100)}
              />
              <Slider
                aria-label="Interest rate slider"
                className="mt-3"
                value={Math.round(inputs.interestRate * 100000) / 1000}
                onChange={(value) => updateInput('interestRate', value / 100)}
                min={1}
                max={15}
                step={0.125}
                labels={{
                  min: '1%',
                  mid: '8%',
                  max: '15%',
                  current: (v) => `${v.toFixed(3)}%`,
                }}
              />
            </div>

            {/* Loan Term Slider */}
            <Slider
              label="Loan Term"
              value={inputs.loanTermYears}
              onChange={(value) => updateInput('loanTermYears', value)}
              min={5}
              max={30}
              step={5}
              showValue
              labels={{
                min: '5 yrs',
                mid: '17.5 yrs',
                max: '30 yrs',
                current: (v) => `${v} years`,
              }}
            />

            {/* Optional Costs */}
            <div>
              <h3 className="text-sm font-semibold text-[var(--color-cream)] uppercase tracking-wider mb-3">
                Additional Costs (Optional)
              </h3>
              <Grid responsive={{ sm: 1, md: 3 }} gap="md">
                <div>
                  <Label htmlFor="propertyTax">Annual Property Tax</Label>
                  <Input
                    id="propertyTax"
                    variant="currency"
                    currencySymbol={currencySymbol}
                    min={0}
                    step={100}
                    value={inputs.propertyTax}
                    onChange={(e) => updateInput('propertyTax', Number(e.currentTarget.value))}
                  />
                </div>

                <div>
                  <Label htmlFor="homeInsurance">Annual Insurance</Label>
                  <Input
                    id="homeInsurance"
                    variant="currency"
                    currencySymbol={currencySymbol}
                    min={0}
                    step={100}
                    value={inputs.homeInsurance}
                    onChange={(e) => updateInput('homeInsurance', Number(e.currentTarget.value))}
                  />
                </div>

                <div>
                  <Label htmlFor="hoaFees">Monthly HOA Fees</Label>
                  <Input
                    id="hoaFees"
                    variant="currency"
                    currencySymbol={currencySymbol}
                    min={0}
                    step={25}
                    value={inputs.hoaFees}
                    onChange={(e) => updateInput('hoaFees', Number(e.currentTarget.value))}
                  />
                </div>
              </Grid>
            </div>
          </div>

          <Divider />

          {/* Results */}
          <div className="space-y-6">
            {/* Validation Error */}
            {validationError && (
              <Alert variant="error" title="Invalid Input">
                {validationError}
              </Alert>
            )}

            {/* Results - only show when inputs are valid */}
            {!validationError && (
              <>
                {/* Primary Result */}
                <ResultCard
                  label="Your Monthly Payment"
                  value={formatCurrency(result.monthlyTotal, result.currency)}
                  subtitle={`${inputs.loanTermYears}-year fixed at ${(inputs.interestRate * 100).toFixed(3)}%`}
                  footer={
                    <>
                      Principal & Interest only:{' '}
                      <span className="font-semibold tabular-nums">
                        {formatCurrency(result.monthlyPI, result.currency)}
                      </span>
                    </>
                  }
                />

                {/* Payment Breakdown */}
                <Grid responsive={{ sm: 2, md: 4 }} gap="md">
                  <MetricCard
                    label="Principal & Interest"
                    value={formatCurrency(result.monthlyPI, result.currency)}
                    sublabel="per month"
                  />
                  <MetricCard
                    label="Property Tax"
                    value={formatCurrency(result.monthlyTax, result.currency)}
                    sublabel="per month"
                  />
                  <MetricCard
                    label="Insurance"
                    value={formatCurrency(result.monthlyInsurance, result.currency)}
                    sublabel="per month"
                  />
                  <MetricCard
                    label="HOA Fees"
                    value={formatCurrency(result.monthlyHOA, result.currency)}
                    sublabel="per month"
                  />
                </Grid>

                {/* Loan Summary */}
                <div className="bg-[var(--color-night)] rounded-xl p-6 border border-white/10">
                  <h3 className="text-sm font-semibold text-[var(--color-cream)] uppercase tracking-wider mb-4">
                    Loan Summary
                  </h3>
                  <Grid responsive={{ sm: 2, md: 4 }} gap="md" className="text-center">
                    <div>
                      <p className="text-2xl font-bold text-[var(--color-cream)] tabular-nums">
                        {formatCurrency(result.loanAmount, result.currency)}
                      </p>
                      <p className="text-sm text-[var(--color-muted)]">Loan Amount</p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-[var(--color-cream)] tabular-nums">
                        {formatCurrency(result.totalPayments, result.currency)}
                      </p>
                      <p className="text-sm text-[var(--color-muted)]">
                        Total Principal & Interest
                      </p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-red-400 tabular-nums">
                        {formatCurrency(result.totalInterest, result.currency)}
                      </p>
                      <p className="text-sm text-[var(--color-muted)]">Total Interest</p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-[var(--color-cream)] tabular-nums">
                        {result.ltvRatio}%
                      </p>
                      <p className="text-sm text-[var(--color-muted)]">Loan-to-Value</p>
                    </div>
                  </Grid>
                </div>

                {/* PMI Warning */}
                {inputs.currency === 'USD' &&
                  loanToValue(result.loanAmount, inputs.homePrice) > 80 && (
                    <Alert variant="warning" title="PMI Required">
                      With less than 20% down, you'll likely need Private Mortgage Insurance (PMI),
                      which costs 0.5-1% of the loan amount a year until you reach 20% equity. This
                      is not in the payment above. It adds about{' '}
                      {formatCurrency((result.loanAmount * 0.005) / 12, result.currency)} to{' '}
                      {formatCurrency((result.loanAmount * 0.01) / 12, result.currency)} a month
                      here.
                    </Alert>
                  )}

                <Alert variant="tip" title="Pro tip:">
                  Making one extra payment per year can clear a 30-year mortgage 4 to 7 years early
                  at rates of 4.5% to 8%, and save tens of thousands in interest.
                </Alert>

                {/* Share & Print Results */}
                <div className="flex justify-center gap-3 pt-4">
                  <ShareResults
                    result={`Monthly mortgage payment: ${formatCurrency(result.monthlyTotal, result.currency)} for a ${formatCurrency(inputs.homePrice, inputs.currency)} home (${inputs.loanTermYears} years at ${(inputs.interestRate * 100).toFixed(3)}%)`}
                    calculatorName="Mortgage Calculator"
                    inputs={{
                      homePrice: inputs.homePrice,
                      downPayment: inputs.downPayment,
                      interestRate: inputs.interestRate,
                      loanTermYears: inputs.loanTermYears,
                      propertyTax: inputs.propertyTax,
                      homeInsurance: inputs.homeInsurance,
                      hoaFees: inputs.hoaFees,
                      currency: inputs.currency,
                    }}
                  />
                  <PrintResults
                    title="Mortgage Calculator Results"
                    results={[
                      {
                        label: 'Home Price',
                        value: formatCurrency(inputs.homePrice, inputs.currency),
                      },
                      {
                        label: 'Down Payment',
                        value: formatCurrency(inputs.downPayment, inputs.currency),
                      },
                      {
                        label: 'Loan Amount',
                        value: formatCurrency(result.loanAmount, result.currency),
                      },
                      {
                        label: 'Interest Rate',
                        value: `${(inputs.interestRate * 100).toFixed(3)}%`,
                      },
                      { label: 'Loan Term', value: `${inputs.loanTermYears} years` },
                      {
                        label: 'Monthly Payment',
                        value: formatCurrency(result.monthlyTotal, result.currency),
                      },
                      {
                        label: 'Total Interest',
                        value: formatCurrency(result.totalInterest, result.currency),
                      },
                    ]}
                  />
                </div>
              </>
            )}
          </div>
        </div>
      </Card>
    </ThemeProvider>
  );
}
