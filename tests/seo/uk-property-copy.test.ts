/** Page text that once told property buyers the wrong rule. Each row: file, the wrong words, the right words. */

import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const PAGES = 'src/pages/calculators';
const IHT_TOOL = 'src/components/calculators/InheritanceTaxCalculator/InheritanceTaxCalculator.tsx';

const rows: [string, RegExp, RegExp][] = [
  // ADS repayment window is 36 months since 1 April 2024: LBTT(S)A 2013 sch 2A para 8(1)(a).
  // revenue.scot, ADS: "For transactions up to and including 31 March 2024 ... 18-month period"
  [
    `${PAGES}/ads-calculator.astro`,
    /within 18 months|3 years from|within 3 years of|within 36 months,/,
    /18 months if you bought before 1 April 2024/,
  ],
  [
    `${PAGES}/uk-tax/additional-dwelling-supplement-explained.astro`,
    /within 18 months/,
    /18 months if you bought before 1 April 2024/,
  ],
  [
    `${PAGES}/uk-tax/stamp-duty.astro`,
    /within 18 months|36 months\. /,
    /18 months if you bought before 1 April 2024/,
  ],
  [
    'src/pages/guides/best-uk-property-calculators-2026.astro',
    /within 18 months/,
    /18 months if you bought before 1 April 2024/,
  ],
  // SDLT refund: sell within 3 years, claim within 12 months (GOV.UK, higher rates guidance)
  [`${PAGES}/sdlt-calculator.astro`, /claim a refund within 3 years/, /within 12 months/],
  [`${PAGES}/uk-tax/stamp-duty.astro`, /claim a refund within 3 years/, /within 12 months/],
  [`${PAGES}/sdlt-calculator.astro`, /introduced during the pandemic/, /September 2022/],
  // England's nil-rate band is £125,000, so tax starts later in Scotland and Wales
  [
    `${PAGES}/stamp-duty-calculator-scotland.astro`,
    /£250,000 in England|lower starting thresholds/,
    /£125,000 in England/,
  ],
  [`${PAGES}/stamp-duty-calculator-wales.astro`, /£250,000 for England/, /£125,000 for England/],
  // LBTT(S)A 2013 s29(3) and s40, and GOV.WALES: 30 days, not the 14 days of SDLT
  [
    `${PAGES}/uk-stamp-duty-calculator.astro`,
    /pay stamp duty within 14 days of completing/,
    /30 days in Scotland and Wales/,
  ],
  [
    `${PAGES}/uk-tax/stamp-duty.astro`,
    /pay it within 14 days of completing/,
    /30 days in Scotland and Wales/,
  ],
  // The calculator shows one nation at a time
  [`${PAGES}/sdlt-calculator.astro`, /side by side/, /one nation at a time/],
  [`${PAGES}/uk-tax/stamp-duty.astro`, /side by side/, /one nation at a time/],
  [
    'src/pages/guides/best-uk-property-calculators-2026.astro',
    /Scotland and Wales have their own separate relief/,
    /Wales has no first-time buyer relief/,
  ],
  // One set of CGT rates for all assets since 30 October 2024 (GOV.UK CGT rates)
  [
    `${PAGES}/uk-capital-gains-tax-calculator.astro`,
    /different rates for residential property|higher CGT rates than shares/,
    /same CGT rates/,
  ],
  // S.S.I. 2026/169: "there is now no limit" on the Scottish second home premium
  [
    `${PAGES}/council-tax-calculator.astro`,
    /Scottish councils can also charge up to 100%|April 2025\) and Scotland/,
    /1 April 2026/,
  ],
  // GOV.UK names only "10 monthly payments"; no source for a discount on paying up front
  [`${PAGES}/council-tax-calculator.astro`, /Most councils offer a discount/, /10 monthly/],
  [
    `${PAGES}/uk-mortgage-affordability-calculator.astro`,
    /None of them rely on a hidden assumption/,
    /Stamp duty, legal fees and other buying costs are not included/,
  ],
  [
    'src/components/calculators/UKMortgageAffordabilityCalculator/UKMortgageAffordabilityCalculator.tsx',
    /Borrowing plus your deposit</,
    /Borrowing plus your deposit, before stamp duty and fees/,
  ],
  // GOV.UK, valuing the home for the residence band: "less any debts such as a mortgage"
  [
    `${PAGES}/inheritance-tax-calculator.astro`,
    /and possessions\. For deaths/,
    /take off mortgages and other debts/,
  ],
  [
    IHT_TOOL,
    /Total Estate Value <|within estate\)/,
    /after mortgages and other debts.*after any mortgage/,
  ],
  // Replacing a main home already sold: no extra charge, even for a landlord.
  // LBTT(S)A 2013 sch 2A para 2(1)(d) and 2(2); GOV.UK SDLT residential rates
  [
    `${PAGES}/ads-calculator.astro`,
    /buy-to-let, or you own property elsewhere/,
    /this home replaces it, even if you own other property/,
  ],
  [
    `${PAGES}/uk-tax/additional-dwelling-supplement-explained.astro`,
    /buy another in Scotland\. </,
    /36 months before, ADS does not apply/,
  ],
  [
    `${PAGES}/sdlt-calculator.astro`,
    /not just portions above certain thresholds\."/,
    /replaces your main home and you sold the old one/,
  ],
  // Revenue Scotland and Tax Powers Act 2014 s83 (amend), s113(4) (refusal), s115(1) (5 years)
  [
    `${PAGES}/ads-calculator.astro`,
    /check its guidance for the last date/,
    /within 5 years of the date the return was due/,
  ],
  // The switch always adds the whole £325,000 and £175,000
  [IHT_TOOL, /spouse's unused allowance/, /full allowance \(none of it used\)/],
  // GOV.UK: only "households where everyone's a full-time student" pay nothing
  [
    `${PAGES}/council-tax-calculator.astro`,
    /Full-time students get 100% exemption/,
    /everyone is a full-time student pays no council tax/,
  ],
  [
    `${PAGES}/uk-capital-gains-tax-calculator.astro`,
    /tax year to carry them forward\.'/,
    /add the losses you use to the allowable costs/,
  ],
];

describe('UK property page text', () => {
  it.each(rows)('%s does not say %s', (file, wrong, right) => {
    const text = readFileSync(file, 'utf8').replace(/\s+/g, ' ');
    expect(wrong.exec(text)?.[0]).toBeUndefined();
    expect(right.exec(text)?.[0]).toBeDefined();
  });
});
