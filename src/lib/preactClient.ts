/** Astro's own Preact entry calls hydrate(), which keeps the server's input values and
 * pressed buttons when a visitor has saved others. render() reuses the page and corrects them.
 * SHORTCUT: no island passes slots; copy the slot code of @astrojs/preact/client.js if one does. */
import 'preact/compat'; // The server renders with it; three islands do not import it themselves.
import { h, render, type ComponentType } from 'preact';

export default (element: HTMLElement) =>
  async (Component: ComponentType, props: Record<string, unknown>): Promise<void> => {
    if (!element.hasAttribute('ssr')) return;
    render(h(Component, props), element);
    element.addEventListener('astro:unmount', () => render(null, element), { once: true });
  };
