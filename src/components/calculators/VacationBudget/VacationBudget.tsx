/**
 * Vacation Budget Planner - React Component
 *
 * Plan and estimate vacation expenses.
 */
import { calculateVacationBudget } from './calculations';
import {
  getDefaultInputs,
  getTypicalPrices,
  ASSUMED_MONTHLY_INCOME,
  type VacationBudgetInputs,
  type TravelStyle,
  type DestinationType,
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
import { useCalculatorState } from '../../../hooks/useCalculatorBase';
import { plural } from '../../../lib/plural';
const DESTINATION_OPTIONS = [
  { value: 'domestic', label: 'Domestic' },
  { value: 'international_cheap', label: 'International (Budget)' },
  { value: 'international_moderate', label: 'International (Moderate)' },
  { value: 'international_expensive', label: 'International (Expensive)' },
];

const TRAVEL_STYLE_OPTIONS = [
  { value: 'budget', label: 'Budget' },
  { value: 'moderate', label: 'Moderate' },
  { value: 'luxury', label: 'Luxury' },
];

export default function VacationBudget() {
  const { inputs, result, updateInput, setInputs } = useCalculatorState<
    VacationBudgetInputs,
    ReturnType<typeof calculateVacationBudget>
  >({
    defaults: () => getDefaultInputs(getInitialCurrency()),
    compute: calculateVacationBudget,
  });

  const currencySymbol = getCurrencySymbol(inputs.currency);

  const handleCurrencyChange = (newCurrency: Currency) => {
    setInputs(getDefaultInputs(newCurrency));
  };

  const handleDestinationChange = (dest: DestinationType) => {
    setInputs((prev) => ({
      ...prev,
      destinationType: dest,
      ...getTypicalPrices(prev.currency, dest, prev.travelStyle),
    }));
  };

  const handleStyleChange = (style: TravelStyle) => {
    setInputs((prev) => ({
      ...prev,
      travelStyle: style,
      ...getTypicalPrices(prev.currency, prev.destinationType, style),
    }));
  };

  const fmt = (value: number) => formatCurrency(value, inputs.currency, 0);

  return (
    <ThemeProvider defaultColor="blue">
      <Card variant="elevated">
        <CalculatorHeader
          title="Vacation Budget Planner"
          subtitle="Plan your trip without financial stress"
          actions={<CurrencySelector value={inputs.currency} onChange={handleCurrencyChange} />}
        />

        <div className="p-6 md:p-8">
          <Grid responsive={{ sm: 1, lg: 2 }} gap="lg">
            {/* Left Column - Inputs */}
            <div className="space-y-6">
              <div className="text-sm font-semibold text-cyan-400 uppercase tracking-wider">
                Trip Details
              </div>

              <Grid responsive={{ sm: 2 }} gap="md">
                <Slider
                  label="Travelers"
                  value={inputs.travelers}
                  onChange={(value) => updateInput('travelers', value)}
                  min={1}
                  max={10}
                  showValue
                  labels={{
                    min: '1',
                    max: '10',
                    current: (v) => `${v} ${v === 1 ? 'person' : 'people'}`,
                  }}
                />
                <Slider
                  label="Nights"
                  value={inputs.nights}
                  onChange={(value) => updateInput('nights', value)}
                  min={1}
                  max={21}
                  showValue
                  labels={{
                    min: '1',
                    max: '21',
                    current: (v) => plural(v, 'night'),
                  }}
                />
              </Grid>

              {/* Destination Type */}
              <div>
                <Label>Destination</Label>
                <ButtonGroup
                  options={DESTINATION_OPTIONS}
                  value={inputs.destinationType}
                  onChange={(value) => handleDestinationChange(value as DestinationType)}
                />
              </div>

              {/* Travel Style */}
              <div>
                <Label>Travel Style</Label>
                <ButtonGroup
                  options={TRAVEL_STYLE_OPTIONS}
                  value={inputs.travelStyle}
                  onChange={(value) => handleStyleChange(value as TravelStyle)}
                />
              </div>

              {/* Flights */}
              <div>
                <Label htmlFor="flightCost">Flight Cost (per person, round-trip)</Label>
                <Input
                  id="flightCost"
                  variant="currency"
                  currencySymbol={currencySymbol}
                  min={0}
                  step={50}
                  value={inputs.flightCost}
                  onChange={(e) =>
                    updateInput('flightCost', Number((e.target as HTMLInputElement).value))
                  }
                />
                <p className="text-xs text-[var(--color-muted)] mt-1">
                  A new destination does not change this price. Enter the fare you found.
                </p>
              </div>

              <Divider />

              <div className="text-sm font-semibold text-cyan-400 uppercase tracking-wider">
                Daily Expenses
              </div>

              <div>
                <Label htmlFor="accommodationPerNight">Accommodation per Night (all rooms)</Label>
                <Input
                  id="accommodationPerNight"
                  variant="currency"
                  currencySymbol={currencySymbol}
                  min={0}
                  step={25}
                  value={inputs.accommodationPerNight}
                  onChange={(e) =>
                    updateInput(
                      'accommodationPerNight',
                      Number((e.target as HTMLInputElement).value)
                    )
                  }
                />
              </div>

              <div>
                <Label htmlFor="mealsPerDay">Meals per Day (per person)</Label>
                <Input
                  id="mealsPerDay"
                  variant="currency"
                  currencySymbol={currencySymbol}
                  min={0}
                  step={10}
                  value={inputs.mealsPerDay}
                  onChange={(e) =>
                    updateInput('mealsPerDay', Number((e.target as HTMLInputElement).value))
                  }
                />
              </div>

              <div>
                <Label htmlFor="activitiesPerDay">Activities per Day (per person)</Label>
                <Input
                  id="activitiesPerDay"
                  variant="currency"
                  currencySymbol={currencySymbol}
                  min={0}
                  step={10}
                  value={inputs.activitiesPerDay}
                  onChange={(e) =>
                    updateInput('activitiesPerDay', Number((e.target as HTMLInputElement).value))
                  }
                />
              </div>

              {/* Car Rental */}
              <Toggle
                checked={inputs.needsCarRental}
                onChange={(checked) => updateInput('needsCarRental', checked)}
                label="Need Car Rental"
                size="md"
              />
              {inputs.needsCarRental && (
                <div>
                  <Label htmlFor="carRentalPerDay">Car Rental per Day</Label>
                  <Input
                    id="carRentalPerDay"
                    variant="currency"
                    currencySymbol={currencySymbol}
                    min={0}
                    step={10}
                    value={inputs.carRentalPerDay}
                    onChange={(e) =>
                      updateInput('carRentalPerDay', Number((e.target as HTMLInputElement).value))
                    }
                  />
                </div>
              )}

              {!inputs.needsCarRental && (
                <div>
                  <Label htmlFor="localTransportPerDay">Local Transport per Day (per person)</Label>
                  <Input
                    id="localTransportPerDay"
                    variant="currency"
                    currencySymbol={currencySymbol}
                    min={0}
                    step={5}
                    value={inputs.localTransportPerDay}
                    onChange={(e) =>
                      updateInput(
                        'localTransportPerDay',
                        Number((e.target as HTMLInputElement).value)
                      )
                    }
                  />
                </div>
              )}

              {/* Travel Insurance */}
              <Toggle
                checked={inputs.travelInsurance}
                onChange={(checked) => updateInput('travelInsurance', checked)}
                label="Include Travel Insurance"
                size="md"
              />

              <div>
                <Label htmlFor="souvenirBudget">Souvenir & Shopping Budget</Label>
                <Input
                  id="souvenirBudget"
                  variant="currency"
                  currencySymbol={currencySymbol}
                  min={0}
                  step={25}
                  value={inputs.souvenirBudget}
                  onChange={(e) =>
                    updateInput('souvenirBudget', Number((e.target as HTMLInputElement).value))
                  }
                />
              </div>
            </div>

            {/* Right Column - Results */}
            <div className="space-y-6">
              <ResultCard
                label="Total Trip Budget"
                value={fmt(result.totalBudget)}
                subtitle={`${plural(inputs.travelers, 'traveler')}, ${plural(inputs.nights, 'night')}`}
              />

              <Grid responsive={{ sm: 3 }} gap="md">
                <MetricCard label="Per Person" value={fmt(result.perPerson)} />
                <MetricCard
                  label={`Per Day (${plural(inputs.nights + 1, 'day')})`}
                  value={fmt(result.perDay)}
                />
                <MetricCard label="Per Person/Day" value={fmt(result.perPersonPerDay)} />
              </Grid>

              {/* Budget Breakdown */}
              <div className="bg-[var(--color-night)] rounded-xl p-6">
                <h3 className="text-sm font-semibold text-[var(--color-cream)] uppercase tracking-wider mb-4">
                  Budget Breakdown
                </h3>
                <div className="space-y-3">
                  {result.categories.map((cat, index) => {
                    const percent = (cat.amount / result.totalBudget) * 100;
                    return (
                      <div key={index}>
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-[var(--color-cream)] text-sm">{cat.category}</span>
                          <span className="text-cyan-400 font-medium">{fmt(cat.amount)}</span>
                        </div>
                        <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-cyan-500 rounded-full transition-all duration-500"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                        <p className="text-xs text-[var(--color-muted)] mt-0.5">{cat.notes}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Savings Plan */}
              <div className="bg-[var(--color-night)] rounded-xl p-6">
                <h3 className="text-sm font-semibold text-[var(--color-cream)] uppercase tracking-wider mb-4">
                  Savings Plan
                </h3>
                <div className="flex justify-between items-center mb-4">
                  <span className="text-[var(--color-muted)]">Weeks to save at this rate</span>
                  <span className="text-[var(--color-cream)] font-semibold">
                    {plural(result.weeksToSave, 'week')}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[var(--color-muted)]">
                    Set aside (10% of an assumed {fmt(ASSUMED_MONTHLY_INCOME[inputs.currency])}{' '}
                    monthly income)
                  </span>
                  <span className="text-cyan-400 font-semibold">
                    {fmt(result.monthlyTarget)}/mo
                  </span>
                </div>
              </div>

              {/* Tips */}
              <Alert variant="tip" title="Money-Saving Tips">
                <ul className="space-y-2 mt-2">
                  {result.savingsTips.map((tip, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm">
                      <span className="text-cyan-400">✈️</span>
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </Alert>

              {/* Share Results */}
              <div className="flex justify-center pt-4">
                <ShareResults
                  result={`Vacation Budget: ${fmt(result.totalBudget)} total for ${plural(inputs.travelers, 'traveler')}, ${plural(inputs.nights, 'night')}. Per person per day: ${fmt(result.perPersonPerDay)}`}
                  calculatorName="Vacation Budget Planner"
                />
              </div>
            </div>
          </Grid>
        </div>
      </Card>
    </ThemeProvider>
  );
}
