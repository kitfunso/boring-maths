/** Text outside a calculator's own page must state what the calculators and the registry state. */

import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LOAN_PLANS } from '../../src/components/calculators/UKStudentLoanCalculator/types';

const read = (file: string): string => readFileSync(file, 'utf8').replace(/\s+/g, ' ');
const pounds = (value: number): string => `£${Math.round(value).toLocaleString('en-GB')}`;

describe('salary sacrifice guide', () => {
  const guide = read('src/pages/guides/salary-sacrifice-uk-guide.astro');

  it('gives the right saving for £20,000 from £120,000', () => {
    const box = guide.slice(guide.indexOf('£120,000 salary: £20,000 sacrifice'));
    // GOV.UK: "Your personal allowance goes down by £1 for every £2 that your adjusted net income is above £100,000."
    const tax = 20000 * 0.4 + (20000 / 2) * 0.4;
    const ni = 20000 * 0.02;

    expect(box).toContain(`Income tax saving: ${pounds(tax)}`);
    expect(box).toContain(`Employee NIC saving: ${pounds(ni)}`);
    expect(box).toContain(`Total saving: ${pounds(tax + ni)}`);
    expect(box).toContain(`Take-home reduction: ${pounds(20000 - tax - ni)}`);
  });

  it('counts only the 2% NI as extra over a personal contribution', () => {
    expect(guide).toContain('saves £20 per £1,000 more than a personal contribution');
  });
});

describe('pages that advise a pension salary sacrifice', () => {
  // GOV.UK, changes from April 2029: "only the first £2,000 of employee pension contributions
  // through salary sacrifice each year will be exempt from NICs"
  it.each([
    'src/pages/calculators/uk-100k-tax-trap-calculator.astro',
    'src/pages/calculators/uk-salary-sacrifice-calculator.astro',
    'src/pages/guides/uk-100k-tax-trap-explained.astro',
    'src/pages/guides/salary-sacrifice-uk-guide.astro',
  ])('%s names the £2,000 limit of April 2029', (file) => {
    expect(read(file)).toContain('From April 2029 only the first £2,000 a year');
  });
});

describe('£100k trap pages', () => {
  // GOV.UK, Free Childcare for Working Parents: not eligible "over £100,000 for the current tax year"
  it.each([
    'src/pages/calculators/uk-100k-tax-trap-calculator.astro',
    'src/pages/guides/uk-100k-tax-trap-explained.astro',
  ])('%s says that childcare help stops above £100,000', (file) => {
    expect(read(file)).toMatch(
      /Tax-Free Childcare[^.]*free (?:childcare )?hours for working parents/
    );
  });
});

describe('llms-full.txt', () => {
  const text = read('public/llms-full.txt');

  it('gives the student loan write-off years the calculator uses', () => {
    const { plan1, plan2, plan4, plan5 } = LOAN_PLANS;
    expect(text).toContain(
      `Plan 1 after ${plan1.writeOffYears} years, Plan 2 after ${plan2.writeOffYears} years, Plan 4 after ${plan4.writeOffYears} years, Plan 5 after ${plan5.writeOffYears} years`
    );
  });

  it('does not say that the EU salary tool counts the cost of living', () => {
    expect(text).not.toMatch(/accounting for tax and cost of living/i);
  });
});

describe('health and safety lines', () => {
  it.each([
    // CDC/ATSDR, sodium hydroxide: "flush exposed areas with water for at least 15 minutes"
    // and "Neutralizing substances should not be used." The page gives the longer 30, as the tool does.
    [
      'src/pages/calculators/lye-calculator.astro',
      'rinse at once with plenty of water for at least 30 minutes',
    ],
    ['src/pages/calculators/lye-calculator.astro', 'Do not put vinegar on a burn'],
    [
      'src/pages/calculators/cooking-time-calculator.astro',
      '140°F (60°C) in its original packing, or to 165°F (74°C) for any other cooked ham',
    ],
    [
      'src/pages/calculators/calorie-calculator.astro',
      'If you are under 18, talk to a doctor before you cut calories.',
    ],
    [
      'src/pages/calculators/tdee-calculator.astro',
      'If you are under 18, talk to a doctor before you cut calories.',
    ],
    [
      'src/pages/guides/best-health-fitness-calculators.astro',
      'Never go below 1,200 calories (women) or 1,500 calories (men) without medical supervision.',
    ],
    [
      'src/pages/calculators/macro-calculator.astro',
      'If you are under 18, talk to a doctor before you cut calories.',
    ],
    [
      'src/pages/calculators/water-intake-calculator.astro',
      'Do not drink more than about 1 liter an hour.',
    ],
    [
      'src/components/calculators/WaterIntakeCalculator/WaterIntakeCalculator.tsx',
      'Do not drink more than about 1 liter an hour. Adults only.',
    ],
    [
      'src/components/calculators/BMICalculator/BMICalculator.tsx',
      'overweight starts at 23 and obesity at 27.5',
    ],
    [
      'src/pages/guides/best-health-fitness-calculators.astro',
      'overweight starts at 23 and obesity at 27.5',
    ],
    [
      'src/pages/calculators/ovulation-calculator.astro',
      'Do not use this as birth control: the dates are only an estimate.',
    ],
    [
      'src/components/calculators/OvulationCalculator/OvulationCalculator.tsx',
      'Do not use this as birth control: the dates are only an estimate.',
    ],
  ])('%s says "%s"', (file, line) => {
    expect(read(file)).toContain(line);
  });

  it.each([
    'src/pages/calculators/ovulation-calculator.astro',
    'src/pages/guides/best-baby-family-calculators.astro',
    'src/lib/calculators.ts',
    'src/lib/guides.ts',
    'public/llms-full.txt',
    'public/llms.txt',
  ])('%s does not offer a way to prevent pregnancy', (file) => {
    expect(read(file)).not.toMatch(/(prevent|avoid)(ing)? (a )?pregnancy/i);
  });
});

describe('privacy words', () => {
  // BaseLayout loads Google Analytics and AdSense on every page, and two tools write inputs to the address.
  it.each([
    'src/pages/about.astro',
    'src/pages/contact.astro',
    'src/pages/index.astro',
    'src/pages/privacy-policy.astro',
    'src/pages/calculators/finance/index.astro',
    'src/pages/calculators/everyday/index.astro',
    'public/llms-full.txt',
  ])('%s does not promise that no data is taken', (file) => {
    expect(read(file)).not.toMatch(
      /never see|don.t collect|no data (?:collection|is sent)|100% private|fast, private|never sent|track your every move|no distractions/i
    );
  });

  it('the policy names the host and the tools that put choices in the address', () => {
    const policy = read('src/pages/privacy-policy.astro');
    expect(policy).toContain('Cloudflare:');
    expect(policy).not.toContain('Vercel');
    expect(policy).toContain('/calculators/card-rewards-calculator/');
    expect(policy).toContain('/calculators/avios-destination-finder/');
  });
});

describe('promises that two pages share', () => {
  it('the contact and business pages give the same reply time', () => {
    const time = 'within 1-2 business days';
    expect(read('src/pages/contact.astro')).toContain(time);
    expect(read('src/pages/for-business.astro')).toContain(time);
  });

  it('the checked date covers the rates, and says what it does not cover', () => {
    const box = read('src/components/calculators/shared/SourcesSection.astro');
    expect(box).toMatch(/Other figures on this page, .*were not part of that check/);
  });
});

describe('pages that sell or list the calculators', () => {
  it.each([
    ['src/pages/for-business.astro', /any (?:of our )?calculators?\b/i],
    ['src/pages/for-business.astro', /no competing ads/i],
    ['src/pages/calculators/index.astro', /count: \d+/],
    ['src/pages/calculators/automotive/index.astro', /carbon footprint|co2-calculator/i],
    ['src/pages/calculators/automotive/index.astro', /credits up to \$7,500/i],
    ['public/llms-full.txt', /carbon footprint|CPC, CPM|current exchange rates/i],
    ['src/pages/calculators/raise-calculator.astro', /studies show/i], // no study was named
    ['src/lib/calculators.ts', /live exchange rates|daylight saving support|local authority/i],
    // BLS has published the 2025 yearly average, 321.943
    ['src/lib/calculators.ts', /2025 is an estimate/i],
    // Deloitte Digital Media Trends, March 2026: "holds at $69 per month"
    ['src/pages/calculators/streaming-value-calculator.astro', /As of 2025|\$60-80 per month/],
  ])('%s does not say %s', (file, claim) => {
    expect(read(file)).not.toMatch(claim);
  });
});

describe('how many calculators there are', () => {
  it('is counted in the code on every page, never typed', () => {
    const files = readdirSync('src', { recursive: true }) as string[];
    const typed = files.filter(
      (file) =>
        /\.(astro|tsx?)$/.test(file) &&
        /\b\d{2,}\+? free (online )?calculators/i.test(read(`src/${file}`))
    );
    expect(typed).toEqual([]);
  });
});
