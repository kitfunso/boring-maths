// @ts-check
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';
import preact from '@astrojs/preact';
import sitemap, { ChangeFreqEnum } from '@astrojs/sitemap';
import { calculators } from './src/lib/calculators.ts';

// A noindexed URL in the sitemap shows up in GSC as "Excluded by 'noindex' tag".
const NOINDEX_URLS = new Set(
  calculators.filter((c) => c.noindex).map((c) => `https://boring-math.com${c.href}`)
);

/** Preact integration with our own browser entry; src/lib/preactClient.ts says why. */
function preactIslands() {
  const base = preact({ compat: true }); // Enable React compatibility
  const setup = base.hooks['astro:config:setup'];
  const clientEntrypoint = fileURLToPath(new URL('./src/lib/preactClient.ts', import.meta.url));
  base.hooks['astro:config:setup'] = (options) =>
    setup?.({
      ...options,
      addRenderer: (renderer) => options.addRenderer({ ...renderer, clientEntrypoint }),
    });
  return base;
}

// https://astro.build/config
export default defineConfig({
  site: 'https://boring-math.com/',

  // Cloudflare Pages serves directory-format output at the trailing-slash URL
  // and 308-redirects the non-slash form, so we align canonical + sitemap to
  // 'always' to match what is actually served (avoids a canonical/served mismatch).
  trailingSlash: 'always',

  vite: {
    plugins: [tailwindcss()],
    build: {
      // Improve chunk splitting for better caching
      rollupOptions: {
        output: {
          manualChunks: {
            'preact-vendor': ['preact', 'preact/hooks', 'preact/compat'],
          },
        },
      },
    },
  },

  integrations: [
    preactIslands(),
    sitemap({
      filter(page) {
        return !page.includes('/embed/') && !NOINDEX_URLS.has(page);
      },
      serialize(item) {
        // Set priority based on page depth
        if (item.url === 'https://boring-math.com/') {
          item.priority = 1.0;
          item.changefreq = ChangeFreqEnum.WEEKLY;
        } else if (
          item.url.match(
            /\/calculators\/(automotive|brewing|business|engineering|events|everyday|finance|health|hobbies|home|income|uk-tax|us-tax)\/?$/
          )
        ) {
          item.priority = 0.9;
          item.changefreq = ChangeFreqEnum.WEEKLY;
        } else if (item.url.includes('/calculators/')) {
          item.priority = 0.8;
          item.changefreq = ChangeFreqEnum.MONTHLY;
        } else {
          item.priority = 0.5;
          item.changefreq = ChangeFreqEnum.MONTHLY;
        }
        return item;
      },
    }),
  ],

  // Note: /privacy is redirected to /privacy-policy at the edge via
  // public/_redirects (Cloudflare). Astro-level redirects emit a static
  // HTML stub with <meta robots noindex>, which GSC flagged as
  // "Excluded by 'noindex' tag" on a sitemap-discovered URL.

  build: {
    // Cloudflare Pages needs directory-style output for nested extensionless
    // routes like /calculators/401k-calculator to resolve reliably.
    format: 'directory',
  },

  output: 'static',

  // Prefetch links for faster navigation
  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'hover',
  },
});
