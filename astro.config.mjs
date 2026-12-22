// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

import fs from 'node:fs';
import path from 'node:path';

const DAILY_LASTMOD = `${new Date().toISOString().slice(0, 10)}T00:00:00.000Z`;
const EVERGREEN_LASTMOD = '2026-12-21T00:00:00.000Z';

/** @returns {Map<string, string>} */
function buildContentLastmodMap() {
  const map = new Map();
  const contentRoot = path.resolve('./src/content');
  if (!fs.existsSync(contentRoot)) return map;
  for (const collection of fs.readdirSync(contentRoot)) {
    const dir = path.join(contentRoot, collection);
    if (!fs.statSync(dir).isDirectory()) continue;
    for (const file of fs.readdirSync(dir)) {
      if (!file.endsWith('.md') && !file.endsWith('.mdx')) continue;
      const slug = file.replace(/\.(md|mdx)$/, '');
      const raw = fs.readFileSync(path.join(dir, file), 'utf8');
      const fmMatch = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
      if (!fmMatch) continue;
      const fm = fmMatch[1];
      const upd = fm.match(/^updatedDate:\s*['"]?(\d{4}-\d{2}-\d{2})/m);
      const pub = fm.match(/^pubDate:\s*['"]?(\d{4}-\d{2}-\d{2})/m);
      const dateStr = upd?.[1] || pub?.[1];
      if (dateStr) {
        map.set(`/${collection}/${slug}/`, `${dateStr}T00:00:00.000Z`);
      }
    }
  }
  return map;
}

const contentLastmodMap = buildContentLastmodMap();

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
      filter: (page) => {
        try {
          const pathname = new URL(page).pathname.replace(/\/+$/, '');
          return pathname !== '/404';
        } catch {
          return !page.endsWith('/404') && !page.endsWith('/404/');
        }
      },
      serialize(item) {
        const url = item.url;
        const pathname = new URL(url).pathname;

        if (pathname === '/' || pathname.startsWith('/horoscope/') || pathname.startsWith('/daily-archetypes/')) {
          item.lastmod = DAILY_LASTMOD;
        } else if (contentLastmodMap.has(pathname)) {
          item.lastmod = contentLastmodMap.get(pathname);
        } else {
          item.lastmod = EVERGREEN_LASTMOD;
        }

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
