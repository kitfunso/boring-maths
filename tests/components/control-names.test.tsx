/** A control with no name is read out as "edit, 25" and nobody can tell which box it is. */
import { cleanup, render } from '@testing-library/preact';
import type { ComponentType } from 'preact';
import { afterEach, describe, expect, it } from 'vitest';

const pages = import.meta.glob<Record<string, ComponentType>>([
  '../../src/components/calculators/*/*.tsx',
  '!**/DateRangePicker.tsx',
]);

function hasName(control: HTMLInputElement | HTMLSelectElement | HTMLButtonElement): boolean {
  const ids = control.getAttribute('aria-labelledby')?.split(' ') ?? [];
  const parts = [
    control.getAttribute('aria-label'),
    ...ids.map((id) => document.getElementById(id)?.textContent),
    ...Array.from(control.labels ?? [], (label) => label.textContent),
    control instanceof HTMLButtonElement ? control.textContent : '',
  ];
  return parts.some((part) => part?.trim());
}

describe('every control on a calculator has a name', () => {
  afterEach(cleanup);

  it.each(Object.keys(pages))('%s', async (path) => {
    const page = await pages[path]();
    const Calculator = page.default ?? Object.values(page)[0];
    const { container } = render(<Calculator />);
    const unnamed = Array.from(
      container.querySelectorAll<HTMLInputElement>('input, select, textarea, button')
    ).filter((control) => !hasName(control));
    expect(
      unnamed.map((control) => control.outerHTML.replace(/ class="[^"]*"/, '').slice(0, 160))
    ).toEqual([]);
  });
});
