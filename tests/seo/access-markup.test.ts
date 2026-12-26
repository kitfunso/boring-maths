/** Page source that a keyboard or screen reader user depends on. */

import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const sources = (readdirSync('src', { recursive: true }) as string[]).map((file) => `src/${file}`);
const pages = sources
  .filter((file) => file.endsWith('.astro'))
  .map((file) => ({
    file,
    source: readFileSync(file, 'utf8'),
  }));
const articles = pages.filter(({ source }) => /class="(guide|brand-facts)-page"/.test(source));

describe('links inside text', () => {
  it('are underlined before the mouse is on them', () => {
    const hoverOnly = pages.filter(({ source }) =>
      /<a\s[^>]*text-\[var\(--color-accent\)\] hover:underline/.test(source)
    );
    expect(hoverOnly.map(({ file }) => file)).toEqual([]);
  });

  it.each(articles)('$file underlines its own text links', ({ source }) => {
    const rules = [
      ...source.matchAll(/\n {2}(a|\.(?:breadcrumb|how-to-choose|browse-more) a) \{([^}]*)\}/g),
    ];
    expect(rules.length).toBeGreaterThan(0);
    expect(rules.filter(([, , css]) => css.includes('text-decoration: none'))).toEqual([]);
  });
});

describe('page parts', () => {
  it('has one main part, which the layout gives', () => {
    const extra = pages.filter(
      ({ file, source }) => !file.includes('layouts') && /<main\b/.test(source)
    );
    expect(extra.map(({ file }) => file)).toEqual([]);
  });

  it('lets a keyboard user reach every box that scrolls', () => {
    // These two scroll rows of buttons, which take the focus themselves.
    const buttons = ['src/pages/index.astro', 'src/components/embed/SnippetGenerator.tsx'];
    const files = sources.filter((file) => /\.(astro|tsx)$/.test(file) && !buttons.includes(file));
    const stuck = files.filter((file) => {
      const boxes = readFileSync(file, 'utf8').match(
        /<(div|pre)\s[^>]*(overflow-x-auto|overflow-y-auto|"table-wrapper")(=>|[^>])*>/g
      );
      return boxes?.some((box) => !/tabindex/i.test(box));
    });
    expect(stuck).toEqual([]);
  });

  it('keeps every money sign in front of its number box, not behind it', () => {
    const signs = sources
      .filter((file) => /^src\/components\/calculators\/.*\.tsx$/.test(file))
      .flatMap(
        (file) =>
          readFileSync(file, 'utf8').match(/className="absolute left-[\d.]+ top-1\/2[^"]*"/g) ?? []
      );
    expect(signs.length).toBeGreaterThan(50);
    expect(signs.filter((sign) => !sign.includes('z-10'))).toEqual([]);
  });

  it('gives the mail address and an honest search answer', () => {
    const contact = readFileSync('src/pages/contact.astro', 'utf8');
    const home = readFileSync('src/pages/index.astro', 'utf8');
    expect(contact).toMatch(/<noscript>[^]*hello \(at\) boring-math\.com[^]*<\/noscript>/);
    expect(home).toContain('Nothing found for "${currentSearch}"');
    expect(home).not.toContain('found in this category');
  });

  it('names the logo by the words it shows, and both search boxes', () => {
    const layout = readFileSync('src/layouts/BaseLayout.astro', 'utf8');
    const home = readFileSync('src/pages/index.astro', 'utf8');
    expect(layout).not.toContain('aria-label="Boring Math"');
    expect(layout).toMatch(/id="header-search-input"[^>]*aria-label="Search calculators"/);
    expect(home).toMatch(/id="search-input"[^>]*aria-label="Search calculators"/);
    expect(home).toMatch(/id="clear-search"[^>]*aria-label="Clear search"/);
  });
});
