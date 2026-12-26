/** On every calculator page, a screen reader can name each control, hears the new result and gets headings in order. */

import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/preact';
import type { ComponentType } from 'preact';

const PAGES = 'src/pages/calculators';

/** The component that a page starts in the browser, and the file it comes from. */
function island(page: string): { name: string; path: string } {
  const source = readFileSync(`${PAGES}/${page}`, 'utf8');
  const name = source.match(/<(\w+)\s+client:/)?.[1] ?? '';
  const path =
    source.match(
      new RegExp(`import (?:${name}|\\{[^}]*\\b${name}\\b[^}]*\\}) from '([^']+)'`)
    )?.[1] ?? '';
  return { name, path };
}

const islands = readdirSync(PAGES)
  .filter((page) => page.endsWith('.astro') && page !== 'index.astro')
  .map((page) => ({ page: page.replace('.astro', ''), ...island(page) }));

async function renderIsland({ name, path }: { name: string; path: string }) {
  const loaded: Record<string, ComponentType> = await import(
    /* @vite-ignore */ resolve(PAGES, path)
  );
  const Calculator = loaded[name] ?? loaded.default;
  return render(<Calculator />).container;
}

function hasName(control: Element): boolean {
  const labels = 'labels' in control ? [...((control.labels as Iterable<Element>) ?? [])] : [];
  const names = [
    control.getAttribute('aria-label'),
    control.getAttribute('title'),
    control.tagName === 'BUTTON' ? control.textContent : '',
    ...labels.map((label) => label.textContent),
  ];
  return (
    names.some((n) => /[\p{L}\p{N}]/u.test(n ?? '')) || control.hasAttribute('aria-labelledby')
  );
}

// These two show a ResultCard, which is a live region, once an appliance or a service is chosen.
const NO_RESULT_YET = ['electricity-cost-calculator', 'streaming-value-calculator'];

describe.each(islands)('$page', (entry) => {
  it('names every input, menu and button', async () => {
    const container = await renderIsland(entry);
    const controls = [...container.querySelectorAll('input, select, textarea, button')];
    expect(controls.length).toBeGreaterThan(0);
    expect(controls.filter((c) => !hasName(c)).map((c) => c.outerHTML.slice(0, 200))).toEqual([]);
  });
});

it.each(islands.filter(({ page }) => !NO_RESULT_YET.includes(page)))(
  '$page reads out the result when it changes',
  async (entry) => {
    const container = await renderIsland(entry);
    const live = [...container.querySelectorAll('[role="status"], [aria-live="polite"]')];
    expect(live.some((region) => /\d|[A-Z]/.test(region.textContent ?? ''))).toBe(true);
  }
);

/** Each heading that is more than one level below the heading before it. */
function jumps(levels: number[], start: number): string[] {
  return levels.flatMap((level, i) => {
    const before = i ? levels[i - 1] : start;
    return level > before + 1 ? [`h${before} then h${level}`] : [];
  });
}

it.each(islands)('$page skips no heading level', async (entry) => {
  const container = await renderIsland(entry);
  const inTool = [...container.querySelectorAll('h1, h2, h3, h4, h5')].map((h) => +h.tagName[1]);
  expect(jumps(inTool, 1)).toEqual([]);

  const source = readFileSync(`${PAGES}/${entry.page}.astro`, 'utf8');
  for (const section of source.split('<ContentSection').slice(1)) {
    const levels = [...section.matchAll(/<h([1-5])/g)].map((m) => +m[1]);
    expect(jumps(levels, 2)).toEqual([]);
  }
});

it.each(islands)('$page puts the middle slider label at the middle value', async (entry) => {
  const container = await renderIsland(entry);
  for (const slider of container.querySelectorAll('input[type="range"]')) {
    const labels = [...(slider.nextElementSibling?.querySelectorAll('span') ?? [])];
    // "60-65% ideal" on the pizza page names a range, not a place on the line.
    if (labels.length !== 3 || labels[1].textContent?.includes('ideal')) continue;
    const [low, middle, high] = labels.map((label) => parseFloat(label.textContent ?? ''));
    if (Number.isNaN(low)) continue;
    const place = (middle - low) / (high - low);
    expect(Math.abs(place - 0.5), `${low} ${middle} ${high}`).toBeLessThan(0.08);
  }
});
