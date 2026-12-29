// @ts-check
import { defineConfig } from 'astro/config';
import { satteri } from '@astrojs/markdown-satteri';
import sitemap, { ChangeFreqEnum } from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

import fs from 'node:fs';
import path from 'node:path';

import { latestDay, resolvePageDates } from './src/config/pageDates.mjs';

/** @param {string} day */
const toLastmod = (day) => `${day}T00:00:00.000Z`;

const DAILY_LASTMOD = toLastmod(new Date().toISOString().slice(0, 10));

/**
 * Routes whose edit date comes from their own data: Markdown articles, the hubs that list them,
 * and the 2027 sign pages. Every other route resolves through src/config/pageDates.mjs.
 * @returns {Map<string, string>}
 */
function buildContentLastmodMap() {
  /** @type {Map<string, string>} */
  const map = new Map();
  /** @type {Map<string, string>} */
  const newestInHub = new Map();
  const contentRoot = path.resolve('./src/content');
  if (fs.existsSync(contentRoot)) {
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
        if (/^draft:\s*true\b/m.test(fm)) continue;
        const upd = fm.match(/^updatedDate:\s*['"]?(\d{4}-\d{2}-\d{2})/m);
        const pub = fm.match(/^pubDate:\s*['"]?(\d{4}-\d{2}-\d{2})/m);
        const day = upd?.[1] || pub?.[1];
        if (!day) continue;
        map.set(`/${collection}/${slug}/`, day);
        const hubPath = `/${collection}/`;
        newestInHub.set(hubPath, latestDay(newestInHub.get(hubPath), day));
      }
    }
  }

  // A hub moves forward when its own copy changes or when a newer article is published inside it.
  /** @param {string} route @param {(string | undefined)[]} days */
  const setHub = (route, ...days) => map.set(route, latestDay(resolvePageDates(route).modified, ...days));
  for (const [hubPath, day] of newestInHub) setHub(hubPath, day);
  setHub('/blog/', ...newestInHub.values());
  setHub('/astrology-basics/', newestInHub.get('/astrology-guides/'), newestInHub.get('/birth-chart/'));

  // 2027 sign pages carry their dates in src/data/horoscope-2027.json.
  const h2027Path = path.resolve('./src/data/horoscope-2027.json');
  if (fs.existsSync(h2027Path)) {
    /** @type {{ slug: string, pubDate: string, updatedDate?: string }[]} */
    const entries = JSON.parse(fs.readFileSync(h2027Path, 'utf8'));
    for (const entry of entries) map.set(`/horoscope/2027/${entry.slug}/`, latestDay(entry.updatedDate, entry.pubDate));
    setHub('/horoscope/2027/', ...entries.map((entry) => entry.updatedDate || entry.pubDate));
  }

  return map;
}

const contentLastmodMap = buildContentLastmodMap();

/** @param {any} node @returns {string} */
const textOf = (node) => (node.type === 'text' ? node.value : (node.children ?? []).map(textOf).join(''));

/** @param {any} node @param {string} tagName @returns {any[]} */
const findAll = (node, tagName) =>
  (node.children ?? []).flatMap((/** @type {any} */ child) =>
    child.tagName === tagName ? [child] : findAll(child, tagName)
  );

/**
 * Wide Markdown tables scroll sideways on phones. The wrapper keeps the table's own semantics and lets
 * keyboard users focus and scroll it. Styles: `.table-scroll` in ArticleLayout.astro.
 */
const scrollableTables = {
  name: 'scrollable-tables',
  element: {
    filter: ['table'],
    /** @param {any} table @param {any} ctx */
    visit(table, ctx) {
      const columns = findAll(table, 'th').map((cell) => textOf(cell).trim()).filter(Boolean);
      ctx.wrapNode(table, {
        type: 'element',
        tagName: 'div',
        properties: {
          className: ['table-scroll'],
          role: 'region',
          ariaLabel: columns.length ? `Table: ${columns.join(', ')}` : 'Table',
          tabIndex: 0,
        },
        children: [],
      });
    },
  },
};

export default defineConfig({
  site: 'https://astrizodiac.com',
  output: 'static',
  trailingSlash: 'always',
  compressHTML: true,
  markdown: {
    processor: satteri({ hastPlugins: [scrollableTables] }),
  },
  build: {
    // The shared stylesheet is one cached file; only very small page styles stay inline.
    inlineStylesheets: 'auto',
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
        const isAnnual2027 = pathname === '/horoscope/2027/' || pathname.startsWith('/horoscope/2027/');
        const isDailyDynamic =
          pathname === '/' ||
          (!isAnnual2027 && pathname.startsWith('/horoscope/')) ||
          pathname.startsWith('/daily-archetypes/');

        item.lastmod = isDailyDynamic
          ? DAILY_LASTMOD
          : toLastmod(contentLastmodMap.get(pathname) ?? resolvePageDates(pathname).modified);

        if (url === 'https://astrizodiac.com/') {
          item.changefreq = ChangeFreqEnum.DAILY;
          item.priority = 1.0;
        } else if (isDailyDynamic) {
          item.changefreq = ChangeFreqEnum.DAILY;
          item.priority = 0.9;
        } else if (
          pathname === '/blog/' ||
          pathname === '/horoscope/2027/' ||
          pathname === '/chiron-calculator/' ||
          pathname === '/astrology-calendar-2027/' ||
          pathname === '/astrology-basics/' ||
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
          item.changefreq = ChangeFreqEnum.WEEKLY;
          item.priority = 0.9;
        } else if (
          isAnnual2027 ||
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
          item.changefreq = ChangeFreqEnum.MONTHLY;
          item.priority = 0.8;
        } else if (
          url.includes('/privacy-policy/') ||
          url.includes('/terms-and-conditions/') ||
          url.includes('/disclaimer/')
        ) {
          item.changefreq = ChangeFreqEnum.YEARLY;
          item.priority = 0.3;
        } else {
          item.changefreq = ChangeFreqEnum.WEEKLY;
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
