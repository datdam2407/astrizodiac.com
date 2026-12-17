// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

const todayIso = new Date().toISOString();

export default defineConfig({
  site: 'https://astrizodiac.com',
  output: 'static',
  trailingSlash: 'always',
  compressHTML: true,
  build: {
    inlineStylesheets: 'always',
  },
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/404'),
      serialize(item) {
        const url = item.url;
        item.lastmod = todayIso;

        if (url === 'https://astrizodiac.com/') {
          item.changefreq = 'daily';
          item.priority = 1.0;
        } else if (url.includes('/horoscope/') || url.includes('/daily-archetypes/')) {
          item.changefreq = 'daily';
          item.priority = 0.9;
        } else if (
          url.endsWith('/archetype-quiz/') ||
          url.endsWith('/daily-tarot/') ||
          url.endsWith('/yes-no-tarot/') ||
          url.endsWith('/tarot-birth-card-calculator/') ||
          url.endsWith('/magic-8-ball/') ||
          url.endsWith('/love-compatibility/') ||
          url.endsWith('/friendship-compatibility/') ||
          url.endsWith('/work-compatibility/') ||
          url.endsWith('/pet-compatibility/') ||
          url.endsWith('/tarot-card-meanings/') ||
          url.endsWith('/tarot-cheat-sheet/') ||
          url.endsWith('/12-archetypes/') ||
          url.endsWith('/zodiac-sign/') ||
          url.endsWith('/angel-number/') ||
          url.endsWith('/birth-chart/') ||
          url.endsWith('/relationships/') ||
          url.endsWith('/compatibility/') ||
          url.endsWith('/astrology-guides/')
        ) {
          item.changefreq = 'weekly';
          item.priority = 0.9;
        } else if (
          url.includes('/tarot-card-meanings/') ||
          url.includes('/love-compatibility/') ||
          url.includes('/12-archetypes/') ||
          url.includes('/zodiac-sign/') ||
          url.includes('/angel-number/') ||
          url.includes('/birth-chart/') ||
          url.includes('/relationships/') ||
          url.includes('/compatibility/') ||
          url.includes('/astrology-guides/')
        ) {
          item.changefreq = 'monthly';
          item.priority = 0.8;
        } else if (
          url.includes('/privacy-policy/') ||
          url.includes('/terms-and-conditions/') ||
          url.includes('/disclaimer/')
        ) {
          item.changefreq = 'yearly';
          item.priority = 0.3;
        } else {
          item.changefreq = 'weekly';
          item.priority = 0.7;
        }

        return item;
      },
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
