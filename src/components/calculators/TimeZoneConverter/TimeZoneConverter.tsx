/**
 * Time Zone Converter - Preact Component
 */
import { convertTimeZone, formatDayShift, formatGap } from './calculations';
import { getDefaultInputs, TIME_ZONES, type TimeZoneConverterInputs } from './types';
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
  Alert,
} from '../../ui';
import ShareResults from '../../ui/ShareResults';
import PrintResults from '../../ui/PrintResults';
import { localToday, toIsoDate } from '../../../lib/calendarDate';
import { useCalculatorBase } from '../../../hooks/useCalculatorBase';
export default function TimeZoneConverter() {
  const { inputs, result, updateInput, setInputs } = useCalculatorBase<
    TimeZoneConverterInputs,
    ReturnType<typeof convertTimeZone>
  >({
    slug: 'calc-timezone-inputs',
    defaults: getDefaultInputs,
    compute: convertTimeZone,
  });

  const swapZones = () => {
    setInputs((prev) => ({
      ...prev,
      fromZone: prev.toZone,
      toZone: prev.fromZone,
    }));
  };

  const zoneOptions = TIME_ZONES.map((tz) => ({
    value: tz.id,
    label: tz.label,
  }));

  const pad = (n: number) => n.toString().padStart(2, '0');
  const inputTime = `${pad(inputs.hours)}:${pad(inputs.minutes)}`;

  const dayShift = formatDayShift(result.dayShift);
  const dayLabel = dayShift && ` (${dayShift})`;
  const gap = formatGap(result.offsetDiff);

  // Common conversions table
  const commonTimes = [0, 3, 6, 9, 12, 15, 18, 21];

  const shareText = `${inputTime} ${result.fromAbbrev} = ${result.convertedTime} ${result.toAbbrev}${dayLabel}`;

  return (
    <ThemeProvider defaultColor="blue">
      <Card variant="elevated">
        <CalculatorHeader
          title="Time Zone Converter"
          subtitle="Convert time between any two time zones"
        />

        <div class="p-6 space-y-6">
          <Grid cols={2}>
            <div>
              <Label htmlFor="hours" required>
                Hours (0-23)
              </Label>
              <Input
                id="hours"
                type="number"
                value={inputs.hours}
                onChange={(e) =>
                  updateInput(
                    'hours',
                    Math.max(0, Math.min(23, Math.floor(Number(e.currentTarget.value))))
                  )
                }
                min={0}
                max={23}
              />
            </div>
            <div>
              <Label htmlFor="minutes" required>
                Minutes (0-59)
              </Label>
              <Input
                id="minutes"
                type="number"
                value={inputs.minutes}
                onChange={(e) =>
                  updateInput(
                    'minutes',
                    Math.max(0, Math.min(59, Math.floor(Number(e.currentTarget.value))))
                  )
                }
                min={0}
                max={59}
              />
            </div>
          </Grid>

          <div>
            <Label htmlFor="date">Date (for summer time)</Label>
            <Input
              id="date"
              type="date"
              value={inputs.date || toIsoDate(localToday())}
              onChange={(e) => updateInput('date', e.currentTarget.value)}
            />
          </div>

          <Grid responsive={{ sm: 2 }}>
            <div>
              <Label htmlFor="fromZone" required>
                From Time Zone
              </Label>
              <Select
                id="fromZone"
                options={zoneOptions}
                value={inputs.fromZone}
                onChange={(v) => updateInput('fromZone', v)}
              />
            </div>
            <div>
              <Label htmlFor="toZone" required>
                To Time Zone
              </Label>
              <Select
                id="toZone"
                options={zoneOptions}
                value={inputs.toZone}
                onChange={(v) => updateInput('toZone', v)}
              />
            </div>
          </Grid>

          <div class="flex justify-center">
            <button
              onClick={swapZones}
              class="px-4 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors text-sm font-medium"
              aria-label="Swap time zones"
            >
              ⇄ Swap
            </button>
          </div>

          <Divider />

          <ResultCard
            label={`${inputTime} ${result.fromAbbrev}`}
            value={`${result.convertedTime} ${result.toAbbrev}`}
            subtitle={`${gap} difference${dayLabel}`}
          />

          {result.dayShift !== 0 && (
            <Alert variant="info">
              <strong>Different date:</strong> The converted time is not on the same calendar day (
              {dayShift}).
            </Alert>
          )}

          {/* Reference table */}
          <div>
            <h3 class="text-lg font-semibold text-[var(--color-cream)] mb-3">Quick Reference</h3>
            <div class="bg-gray-50 rounded-lg border border-gray-200 overflow-hidden">
              <table class="w-full text-sm">
                <thead>
                  <tr class="border-b border-gray-200 bg-gray-100">
                    <th class="text-left p-3 font-medium text-gray-600">{result.fromAbbrev}</th>
                    <th class="text-right p-3 font-medium text-gray-600">{result.toAbbrev}</th>
                  </tr>
                </thead>
                <tbody>
                  {commonTimes.map((h) => {
                    const r = convertTimeZone({ ...inputs, hours: h, minutes: 0 });
                    const dl = r.dayShift ? ` (${r.dayShift > 0 ? '+' : ''}${r.dayShift}d)` : '';
                    return (
                      <tr key={h} class="border-b border-gray-100 last:border-0">
                        <td class="p-3 text-gray-700">{pad(h)}:00</td>
                        <td class="p-3 text-right font-medium text-gray-800">
                          {r.convertedTime}
                          {dl}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <Alert variant="info">
            <strong>Note:</strong> Daylight Saving Time (DST) is applied for the date you choose.
            The lists show the standard time of each zone.
          </Alert>

          <div class="flex gap-3 flex-wrap">
            <ShareResults result={shareText} calculatorName="Time Zone Conversion" />
            <PrintResults
              title="Time Zone Conversion"
              results={[
                { label: 'Conversion', value: shareText },
                { label: 'Difference', value: gap },
              ]}
            />
          </div>
        </div>
      </Card>
    </ThemeProvider>
  );
}
