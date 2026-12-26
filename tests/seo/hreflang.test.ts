import { describe, it, expect } from 'vitest';
import { getAlternates, languageOf, LOCALE_BY_COUNTRY, FAMILIES } from '@/lib/hreflang';
import { calculators } from '@/lib/calculators';
import { crumbName } from '@/lib/breadcrumbs';

const FAMILY_HREFS = FAMILIES.map((f) => f.map((m) => m.href));

const ALLOWED_LOCALES = new Set(['en-GB', 'en-US', 'en-SG']);
const registryByHref = new Map(calculators.map((c) => [c.href, c]));

describe('getAlternates', () => {
  it('is reciprocal and self-referencing across the indexable members of each family', () => {
    for (const family of FAMILY_HREFS) {
      const indexable = family.filter((href) => !registryByHref.get(href)?.noindex);
      for (const href of family) {
        const alternates = getAlternates(href).map((a) => a.href);
        const expected = indexable.length >= 2 && indexable.includes(href) ? indexable : [];
        expect(new Set(alternates)).toEqual(new Set(expected));
      }
    }
  });

  it('never points hreflang at a noindexed page', () => {
    for (const family of FAMILY_HREFS) {
      for (const href of family) {
        for (const alt of getAlternates(href)) {
          expect(registryByHref.get(alt.href)?.noindex).toBeUndefined();
        }
      }
    }
  });

  it('never emits an invalid region code', () => {
    for (const family of FAMILY_HREFS) {
      for (const href of family) {
        for (const alt of getAlternates(href)) {
          expect(ALLOWED_LOCALES.has(alt.hreflang)).toBe(true);
          expect(alt.hreflang).not.toBe('en-UK');
          expect(alt.hreflang).not.toBe('en-EU');
        }
      }
    }
  });

  it('every family href resolves to a live registry entry', () => {
    for (const family of FAMILY_HREFS) {
      for (const href of family) {
        expect(registryByHref.has(href), `missing registry entry: ${href}`).toBe(true);
      }
    }
  });

  it('each declared locale matches the registry country', () => {
    for (const family of FAMILIES) {
      for (const member of family) {
        expect(registryByHref.get(member.href)?.country).toBe(member.country);
      }
    }
  });

  it('never lists the same page in two families', () => {
    const seen = new Set<string>();
    for (const href of FAMILY_HREFS.flat()) {
      expect(seen.has(href), `${href} is in more than one family`).toBe(false);
      seen.add(href);
    }
  });

  it.each([
    '/calculators/uk-tax-calculator/',
    '/calculators/us-paycheck-calculator/',
    '/calculators/singapore-take-home-pay-calculator/',
    '/calculators/us-sales-tax-calculator/',
    '/calculators/singapore-gst-calculator/',
  ])('%s has no twin: the other countries have another tax, not another version', (href) => {
    expect(getAlternates(href)).toEqual([]);
  });

  it('returns [] for non-family paths, including undefined and empty string', () => {
    expect(getAlternates('/calculators/tip-calculator/')).toEqual([]);
    expect(getAlternates('/guides/best-baby-family-calculators/')).toEqual([]);
    expect(getAlternates('')).toEqual([]);
    expect(getAlternates(undefined)).toEqual([]);
  });

  it('every non-null LOCALE_BY_COUNTRY value is a valid, non-reserved locale', () => {
    const RESERVED_REGIONS = new Set(['UK', 'EU', 'UN']);
    for (const locale of Object.values(LOCALE_BY_COUNTRY)) {
      if (locale === null) continue;
      expect(locale).toMatch(/^[a-z]{2}-[A-Z]{2}$/);
      const region = locale.split('-')[1];
      expect(RESERVED_REGIONS.has(region)).toBe(false);
    }
  });
});

describe('languageOf', () => {
  it.each([
    ['https://boring-math.com/calculators/uk-tax-calculator/', 'en-GB'],
    ['https://boring-math.com/calculators/uk-tax/stamp-duty/', 'en-GB'],
    ['https://boring-math.com/calculators/singapore-gst-calculator/', 'en-SG'],
    ['https://boring-math.com/calculators/us-paycheck-calculator/', 'en-US'],
    ['https://boring-math.com/calculators/tip-calculator/', 'en-US'],
  ])('%s is in %s', (url, language) => {
    expect(languageOf(url)).toBe(language);
  });
});

describe('crumbName', () => {
  it.each([
    ['/calculators/uk-tax-calculator/', 'UK Tax Calculator'],
    ['/calculators/eu-vat-calculator/', 'EU VAT Calculator'],
    ['/calculators/hsa-calculator/', 'HSA Calculator'],
    ['/calculators/roth-ira-calculator/', 'Roth IRA Calculator'],
    ['/calculators/roi-calculator/', 'ROI Calculator'],
    ['/calculators/singapore-cpf-retirement-sum-calculator/', 'Singapore CPF Retirement Sum'],
  ])('%s starts with %s', (path, name) => {
    expect(crumbName(`https://boring-math.com${path}`, 'Page title | Boring Math')).toContain(name);
  });

  it('takes a page outside the registry from its title', () => {
    const url = 'https://boring-math.com/calculators/uk-tax/stamp-duty/';
    expect(crumbName(url, 'UK Stamp Duty Guide 2026/27: SDLT')).toBe('UK Stamp Duty Guide 2026/27');
  });
});
