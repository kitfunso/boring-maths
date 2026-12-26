/**
 * Currency Converter - Preact Component
 */
import { convertCurrency } from './calculations';
import { getDefaultInputs, CURRENCIES, RATES_AS_OF, type CurrencyConverterInputs } from './types';
import {
  ThemeProvider,
  Card,
  CalculatorHeader,
  Label,
  Input,
  Select,
  Grid,
  Divider,
  ResultCard,
  MetricCard,
  Alert,
} from '../../ui';
import ShareResults from '../../ui/ShareResults';
import PrintResults from '../../ui/PrintResults';
import { useCalculatorBase } from '../../../hooks/useCalculatorBase';

/** Two decimals, but two significant digits below 0.01, so that ₩5 is not £0.00. */
const formatAmount = (value: number): string =>
  value.toLocaleString(
    undefined,
    value !== 0 && Math.abs(value) < 0.01
      ? { maximumSignificantDigits: 2 }
      : { minimumFractionDigits: 2, maximumFractionDigits: 2 }
  );

export default function CurrencyConverter() {
  const { inputs, result, updateInput, setInputs } = useCalculatorBase<
    CurrencyConverterInputs,
    ReturnType<typeof convertCurrency>
  >({
    slug: 'calc-currency-inputs',
    defaults: getDefaultInputs,
    compute: convertCurrency,
  });

  const swapCurrencies = () => {
    setInputs((prev) => ({
      ...prev,
      fromCurrency: prev.toCurrency,
      toCurrency: prev.fromCurrency,
    }));
  };

  const currencyOptions = CURRENCIES.map((c) => ({
    value: c.code,
    label: `${c.code} – ${c.name}`,
  }));

  const fromInfo = CURRENCIES.find((c) => c.code === inputs.fromCurrency);
  const toInfo = CURRENCIES.find((c) => c.code === inputs.toCurrency);

  const shareText = `${inputs.amount} ${inputs.fromCurrency} = ${formatAmount(result.convertedAmount)} ${inputs.toCurrency} (rates of ${RATES_AS_OF})`;

  return (
    <ThemeProvider defaultColor="blue">
      <Card variant="elevated">
        <CalculatorHeader
          title="Currency Converter"
          subtitle="Convert between 20 major world currencies"
        />

        <div class="p-6 space-y-6">
          <div>
            <Label htmlFor="amount" required>
              Amount
            </Label>
            <Input
              id="amount"
              type="number"
              value={inputs.amount}
              onChange={(e) => updateInput('amount', Number(e.currentTarget.value))}
              min={0}
              step={1}
            />
          </div>

          <Grid cols={2}>
            <div>
              <Label htmlFor="fromCurrency" required>
                From
              </Label>
              <Select
                id="fromCurrency"
                options={currencyOptions}
                value={inputs.fromCurrency}
                onChange={(v) => updateInput('fromCurrency', v)}
              />
            </div>
            <div>
              <Label htmlFor="toCurrency" required>
                To
              </Label>
              <Select
                id="toCurrency"
                options={currencyOptions}
                value={inputs.toCurrency}
                onChange={(v) => updateInput('toCurrency', v)}
              />
            </div>
          </Grid>

          <div class="flex justify-center">
            <button
              onClick={swapCurrencies}
              class="px-4 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors text-sm font-medium"
              aria-label="Swap currencies"
            >
              ⇄ Swap
            </button>
          </div>

          <Divider />

          <ResultCard
            label={`${inputs.amount.toLocaleString()} ${inputs.fromCurrency}`}
            value={`${toInfo?.symbol || ''}${formatAmount(result.convertedAmount)}`}
            subtitle={`${result.toCurrency}`}
          />

          <Grid cols={2}>
            <MetricCard
              label={`1 ${inputs.fromCurrency}`}
              value={`${result.rate}`}
              sublabel={inputs.toCurrency}
            />
            <MetricCard
              label={`1 ${inputs.toCurrency}`}
              value={`${result.inverseRate}`}
              sublabel={inputs.fromCurrency}
            />
          </Grid>

          {/* Quick conversion table */}
          <div>
            <h3 class="text-lg font-semibold text-[var(--color-cream)] mb-3">Quick Reference</h3>
            <div class="bg-gray-50 rounded-lg border border-gray-200 overflow-hidden">
              <table class="w-full text-sm">
                <thead>
                  <tr class="border-b border-gray-200 bg-gray-100">
                    <th class="text-left p-3 font-medium text-gray-600">{inputs.fromCurrency}</th>
                    <th class="text-right p-3 font-medium text-gray-600">{inputs.toCurrency}</th>
                  </tr>
                </thead>
                <tbody>
                  {[1, 5, 10, 50, 100, 500, 1000, 5000].map((amt) => (
                    <tr key={amt} class="border-b border-gray-100 last:border-0">
                      <td class="p-3 text-gray-700">
                        {(fromInfo?.symbol || '') + amt.toLocaleString()}
                      </td>
                      <td class="p-3 text-right font-medium text-gray-800">
                        {(toInfo?.symbol || '') + formatAmount(amt * result.rate)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <Alert variant="info">
            <strong>Note:</strong> These are European Central Bank reference rates of {RATES_AS_OF},
            not live rates. Actual rates from banks and services will differ and include
            fees/spreads.
          </Alert>

          <div class="flex gap-3 flex-wrap">
            <ShareResults result={shareText} calculatorName="Currency Conversion" />
            <PrintResults
              title="Currency Conversion"
              results={[
                { label: 'Conversion', value: shareText },
                { label: 'Rates of', value: RATES_AS_OF },
                { label: `1 ${inputs.fromCurrency}`, value: `${result.rate} ${inputs.toCurrency}` },
                {
                  label: `1 ${inputs.toCurrency}`,
                  value: `${result.inverseRate} ${inputs.fromCurrency}`,
                },
              ]}
            />
          </div>
        </div>
      </Card>
    </ThemeProvider>
  );
}
