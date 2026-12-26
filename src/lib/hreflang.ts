import { withTrailingSlash } from './url';
import { getBySlug, type CountryCode } from './calculators';

// UK and EU are reserved codes Google ignores; GB is the UK's real region code.
export const LOCALE_BY_COUNTRY: Record<CountryCode, string | null> = {
  UK: 'en-GB',
  US: 'en-US',
  SG: 'en-SG',
  EU: null,
};

export interface FamilyMember {
  href: string;
  country: CountryCode;
}

// Only the same tool for two countries: a pair tells Google that one page can stand in for the other.
export const FAMILIES: FamilyMember[][] = [
  [
    { href: '/calculators/uk-employer-cost-calculator/', country: 'UK' },
    { href: '/calculators/singapore-employer-cost-calculator/', country: 'SG' },
  ],
  [
    { href: '/calculators/uk-stamp-duty-calculator/', country: 'UK' },
    { href: '/calculators/singapore-stamp-duty-calculator/', country: 'SG' },
  ],
];

/** The language a calculator page is written in; pages for no single country are in American English. */
export function languageOf(url: string): string {
  const { pathname } = new URL(url, 'https://boring-math.com');
  const country = pathname.startsWith('/calculators/uk-tax/') ? 'UK' : getBySlug(pathname)?.country;
  return (country && LOCALE_BY_COUNTRY[country]) ?? 'en-US';
}

export function getAlternates(
  pathname: string | undefined | null
): { hreflang: string; href: string }[] {
  if (!pathname) return [];
  const path = withTrailingSlash(pathname);
  // hreflang to a noindexed page is an error in Search Console, so those members drop out.
  const family = FAMILIES.find((f) => f.some((m) => m.href === path))?.filter(
    (m) => !getBySlug(m.href)?.noindex
  );
  if (!family || family.length < 2 || !family.some((m) => m.href === path)) return [];
  return family
    .map((m) => ({ hreflang: LOCALE_BY_COUNTRY[m.country], href: m.href }))
    .filter((a): a is { hreflang: string; href: string } => a.hreflang !== null);
}
