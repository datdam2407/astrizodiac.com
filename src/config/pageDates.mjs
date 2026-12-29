// @ts-check
/**
 * Single source of truth for publish and last-edit dates.
 *
 * Three consumers read this file, so the visible date, the structured data and the sitemap can never disagree:
 *   1. BaseLayout.astro        → JSON-LD datePublished / dateModified and article:*_time
 *   2. ArticleDateBadge.astro  → the date readers see
 *   3. astro.config.mjs        → <lastmod> in sitemap-0.xml
 *
 * Rules:
 *   - `published` is the day the page really went live. Nothing can predate LAUNCH_DATE.
 *   - Change `modified` only when the words on that page change. Styling and shared-component edits do not count.
 *   - Daily pages pass today's UTC date themselves; Markdown articles and 2027 sign pages use their own data dates.
 */

/** astrizodiac.com was registered and went live on this day. */
export const LAUNCH_DATE = '2026-12-16';

/** Last site-wide editorial pass over the launch pages. */
const EVERGREEN_MODIFIED = '2026-12-21';

/** @typedef {{ published: string, modified: string }} PageDates */

/** @type {Record<string, Partial<PageDates>>} */
const PAGES = {
  // Went live one day after launch.
  '/disclaimer/': { published: '2026-12-17', modified: '2026-12-29' },
  '/magic-8-ball/': { published: '2026-12-17' },
  '/tarot-birth-card-calculator/': { published: '2026-12-17' },

  // Launch pages whose copy was rewritten or extended later.
  '/about/': { modified: '2026-12-29' },
  '/archetype-guide/': { modified: '2026-12-29' },
  '/archetype-quiz/': { modified: '2026-12-29' },
  '/contact/': { modified: '2026-12-29' },
  '/daily-tarot/': { modified: '2026-12-29' },
  '/love-compatibility/': { modified: '2026-12-29' },
  '/mysterious-lover-tarot-reading/': { modified: '2026-12-29' },
  '/past-lover-tarot-reading/': { modified: '2026-12-29' },
  '/privacy-policy/': { modified: '2026-12-29' },
  '/terms-and-conditions/': { modified: '2026-12-29' },

  // Topic hubs: each hub also moves forward with its newest article.
  '/astrology-guides/': { published: '2026-12-17', modified: '2026-12-29' },
  '/birth-chart/': { published: '2026-12-17', modified: '2026-12-29' },
  '/compatibility/': { published: '2026-12-17', modified: '2026-12-29' },
  '/relationships/': { published: '2026-12-17', modified: '2026-12-29' },

  // 2027 release.
  '/astrology-basics/': { published: '2026-12-28', modified: '2026-12-29' },
  '/astrology-calendar-2027/': { published: '2026-12-28', modified: '2026-12-28' },
  '/birth-chart-calculator/': { published: '2026-12-29', modified: '2026-12-29' },
  '/blog/': { published: '2026-12-29', modified: '2026-12-29' },
  '/chiron-calculator/': { published: '2026-12-28', modified: '2026-12-29' },
  '/horoscope/2027/': { published: '2026-12-28', modified: '2026-12-29' },
};

/**
 * Whole sections that share one edit date. Checked after PAGES; the hub page of a section is listed in PAGES
 * when its own copy has a different date.
 * @type {[prefix: string, dates: Partial<PageDates>][]}
 */
const SECTIONS = [
  // All 78 pair pages received their own written analysis.
  ['/love-compatibility/', { modified: '2026-12-29' }],
];

/** @param {string} pathname */
function normalize(pathname) {
  const clean = String(pathname || '/').split('?')[0].split('#')[0].replace(/\/+$/, '');
  return clean ? `${clean.startsWith('/') ? clean : `/${clean}`}/` : '/';
}

/**
 * @param {string} pathname Route such as `/about/`.
 * @returns {PageDates} ISO days (YYYY-MM-DD); `modified` is never earlier than `published`.
 */
export function resolvePageDates(pathname) {
  const route = normalize(pathname);
  const entry = PAGES[route] ?? SECTIONS.find(([prefix]) => route.startsWith(prefix) && route !== prefix)?.[1] ?? {};
  const published = entry.published ?? LAUNCH_DATE;
  const modified = entry.modified ?? EVERGREEN_MODIFIED;
  return { published, modified: modified < published ? published : modified };
}

/** @param {(string | undefined)[]} days @returns {string} The most recent ISO day. */
export function latestDay(...days) {
  return days.filter(Boolean).map((d) => String(d).slice(0, 10)).sort().at(-1) ?? LAUNCH_DATE;
}
