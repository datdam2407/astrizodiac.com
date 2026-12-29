#!/usr/bin/env node
/**
 * Automated Technical, On-Page, Image, Schema & AI SEO Auditor for AstriZodiac
 * Run via: npm run seo:audit (after npm run build)
 */

import fs from 'node:fs';
import path from 'node:path';

const DIST_DIR = path.resolve('dist');
const SITE_URL = 'https://astrizodiac.com';

if (!fs.existsSync(DIST_DIR)) {
  console.error('dist/ directory not found. Run `npm run build` first.');
  process.exit(1);
}

const htmlFiles = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name.endsWith('.html')) htmlFiles.push(full);
  }
}
walk(DIST_DIR);

// Parse sitemap-0.xml URLs and their <lastmod> days
const sitemapPath = path.join(DIST_DIR, 'sitemap-0.xml');
const sitemapUrls = new Set();
const sitemapDays = new Map();
if (fs.existsSync(sitemapPath)) {
  const xml = fs.readFileSync(sitemapPath, 'utf8');
  for (const m of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const loc = m[1].match(/<loc>([^<]+)<\/loc>/)?.[1];
    if (!loc) continue;
    sitemapUrls.add(loc);
    sitemapDays.set(loc, m[1].match(/<lastmod>(\d{4}-\d{2}-\d{2})/)?.[1]);
  }
}

const issues = [];
const warnings = [];
const titles = new Map();
const descriptions = new Map();
const inboundCounts = new Map();

let totalLinks = 0;
let missingSlashLinks = 0;
let paramCompatLinks = 0;
let totalImages = 0;
let schemaValidPages = 0;
let articleSchemaPages = 0;
let machineDatePages = 0;
let faqPages = 0;
let ogImagePages = 0;
let hreflangPages = 0;
let zeroJsPages = 0;
let homeOrgSchemaComplete = false;
let datedPages = 0;
let thinnestPage = { route: '', words: Infinity };

function decodeHtmlEntities(s) {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function normalizeRoute(filePath) {
  const rel = '/' + path.relative(DIST_DIR, filePath);
  if (rel === '/index.html') return '/';
  if (rel === '/404.html') return '/404';
  return rel.replace(/\/index\.html$/, '/');
}

for (const file of htmlFiles) {
  inboundCounts.set(normalizeRoute(file), 0);
}

const FOUNDATION_ROUTES = new Set([
  '/elements/',
  '/modalities/',
  '/planets/',
  '/houses/',
  '/work-compatibility/',
  '/astrology-basics/',
]);
const MIN_FOUNDATION_WORDS = 550;
const foundationWordCounts = new Map();

const FLAGSHIP_TAROT_TOOLS = new Set([
  '/tarot-birth-card-calculator/',
  '/yes-no-tarot/',
  '/magic-8-ball/',
]);
const MIN_TAROT_TOOL_WORDS = 850;
const flagshipToolReport = new Map();

function countMainWords(html) {
  const mainMatch = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
  const text = (mainMatch ? mainMatch[1] : html)
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return text ? text.split(' ').length : 0;
}

const staticAssetExt = /\.(png|jpg|jpeg|webp|svg|ico|xml|txt|json|css|js|webmanifest|woff2)$/i;

// Legal, contact and error pages are short on purpose. Everything else must carry real content.
const SHORT_BY_DESIGN = new Set(['/privacy-policy/', '/terms-and-conditions/', '/disclaimer/', '/contact/', '/404']);
const MIN_PAGE_WORDS = 500;

// Tools and hubs whose visitors arrive with questions: the FAQ must be on the page and in its JSON-LD.
const FAQ_ROUTES = new Set([
  '/archetype-quiz/',
  '/daily-tarot/',
  '/birth-chart-calculator/',
  '/chiron-calculator/',
  '/astrology-calendar-2027/',
  '/archetype-guide/',
  '/astrology-guides/',
  '/birth-chart/',
  '/compatibility/',
  '/relationships/',
]);

// astrizodiac.com went live on this day, so no page can claim an earlier publish date.
const LAUNCH_DATE = '2026-12-16';
const TODAY_UTC = new Date().toISOString().slice(0, 10);

/**
 * The publish and edit dates of a page appear in four places: meta tags, JSON-LD, the visible badge and the sitemap.
 * All four must agree, or Google sees a page that contradicts itself.
 */
function checkDates(route, html) {
  const published = html.match(/property="article:published_time" content="(\d{4}-\d{2}-\d{2})/)?.[1];
  const modified = html.match(/property="article:modified_time" content="(\d{4}-\d{2}-\d{2})/)?.[1];
  if (!published || !modified) return;
  datedPages++;

  if (published < LAUNCH_DATE) issues.push(`[DATE] Published ${published} is before launch (${LAUNCH_DATE}) on ${route}`);
  if (modified < published) issues.push(`[DATE] Modified ${modified} is before published ${published} on ${route}`);
  if (modified > TODAY_UTC) issues.push(`[DATE] Modified ${modified} is in the future on ${route}`);

  for (const m of html.matchAll(/"datePublished":"(\d{4}-\d{2}-\d{2})/g)) {
    if (m[1] !== published) issues.push(`[DATE] JSON-LD datePublished ${m[1]} differs from ${published} on ${route}`);
  }
  for (const m of html.matchAll(/"dateModified":"(\d{4}-\d{2}-\d{2})/g)) {
    if (m[1] !== modified) issues.push(`[DATE] JSON-LD dateModified ${m[1]} differs from ${modified} on ${route}`);
  }
  const sitemapDay = sitemapDays.get(`${SITE_URL}${route}`);
  if (sitemapDay !== modified) {
    issues.push(`[DATE] Sitemap lastmod ${sitemapDay} differs from modified date ${modified} on ${route}`);
  }
  const badge = html.match(/(Published|Updated)\s*<time datetime="(\d{4}-\d{2}-\d{2})/);
  if (!badge) issues.push(`[DATE] No visible Published/Updated date on ${route}`);
  else if (badge[2] !== modified) {
    issues.push(`[DATE] Visible "${badge[1]} ${badge[2]}" differs from modified date ${modified} on ${route}`);
  }
}

for (const file of htmlFiles) {
  const route = normalizeRoute(file);
  const is404 = route === '/404';
  const html = fs.readFileSync(file, 'utf8');

  if (FOUNDATION_ROUTES.has(route)) {
    const wc = countMainWords(html);
    foundationWordCounts.set(route, wc);
    if (wc < MIN_FOUNDATION_WORDS) {
      warnings.push(`[DEPTH] Foundation page ${route} has only ${wc} words in <main> (minimum ${MIN_FOUNDATION_WORDS})`);
    }
  }

  if (!is404 && !SHORT_BY_DESIGN.has(route)) {
    const words = countMainWords(html);
    if (words < thinnestPage.words) thinnestPage = { route, words };
    if (words < MIN_PAGE_WORDS) {
      warnings.push(`[DEPTH] ${route} has only ${words} words in <main> (minimum ${MIN_PAGE_WORDS})`);
    }
  }

  // 0. Indexability, page source hygiene and dates
  if (!is404 && /<meta\s+name="robots"\s+content="[^"]*noindex/i.test(html)) {
    issues.push(`[NOINDEX] Public page ${route} is marked noindex`);
  }
  if (/<!--(?!\[if)/.test(html)) issues.push(`[SOURCE] HTML comment shipped in the page source of ${route}`);
  if (/fonts\.(?:googleapis|gstatic)\.com/.test(html)) issues.push(`[FONT] Third-party font request on ${route}`);
  const markup = html.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<template[\s\S]*?<\/template>/gi, '');
  const ids = new Set();
  for (const m of markup.matchAll(/\sid="([^"]+)"/g)) {
    if (ids.has(m[1])) issues.push(`[ID] Duplicate id "${m[1]}" on ${route}`);
    ids.add(m[1]);
  }
  if (!is404) checkDates(route, html);

  // 1. Title check (decoded display length <= 60 chars + consistent '| AstriZodiac' suffix + no daily dates)
  const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
  if (!titleMatch) {
    issues.push(`[TITLE] Missing <title> on ${route}`);
  } else {
    const title = decodeHtmlEntities(titleMatch[1].trim());
    if (!is404) {
      if (titles.has(title)) issues.push(`[TITLE] Duplicate title "${title}" on ${route} and ${titles.get(title)}`);
      else titles.set(title, route);
      if (!title.endsWith('| AstriZodiac')) {
        issues.push(`[TITLE] Missing '| AstriZodiac' suffix on ${route}: "${title}"`);
      }
      if (title.length < 25 || title.length > 60) {
        warnings.push(`[TITLE] Length ${title.length} chars on ${route}: "${title}"`);
      }
      if (
        (route.startsWith('/horoscope/') || route.startsWith('/daily-archetypes/')) &&
        /\b(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2},?\s+20\d{2}\b|\b20\d{2}-\d{2}-\d{2}\b/i.test(title)
      ) {
        issues.push(`[TITLE] Hardcoded date in daily page <title> on ${route}: "${title}"`);
      }
    }
  }

  // 1b. Honeypot leak check & daily-archetypes punctuation QA & Footer parity
  if (/Leave\s+(?:this\s+)?blank:/i.test(html)) {
    issues.push(`[HONEYPOT] Visible 'Leave blank:' text leaked on ${route}`);
  }
  if (
    (route.startsWith('/daily-archetypes/') && route !== '/daily-archetypes/') ||
    (route.startsWith('/12-archetypes/') && route !== '/12-archetypes/')
  ) {
    const mainMatch = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
    const mainText = (mainMatch ? mainMatch[1] : '')
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ');
    if (/\.\s*—|\.\)\s|(?<!\.)\.\.(?!\.)/.test(mainText)) {
      issues.push(`[QA] Stray punctuation artifact detected in <main> on ${route}`);
    }
  }
  const YMYL_UTILITY_EXCLUDED = new Set([
    '/about/',
    '/contact/',
    '/privacy-policy/',
    '/terms-and-conditions/',
    '/disclaimer/',
    '/sitemap/',
    '/404',
  ]);
  if (!YMYL_UTILITY_EXCLUDED.has(route)) {
    const mainBlock = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? '';
    const ymylMatches = [...mainBlock.matchAll(/aria-label="Entertainment and self-reflection disclaimer"/gi)];
    if (ymylMatches.length !== 1) {
      issues.push(`[YMYL] Expected exactly 1 inline disclaimer inside <main> on ${route}, found ${ymylMatches.length}`);
    }
  }
  const tocMatch = html.match(/<nav\s+aria-label="Table of contents"[^>]*>([\s\S]*?)<\/nav>/i);
  if (tocMatch) {
    const tocHtml = tocMatch[1];
    if (/<ol\b/i.test(tocHtml)) {
      issues.push(`[TOC] Table of contents uses <ol> (risk of double numbering) on ${route}`);
    }
    const nums = [...tocHtml.matchAll(/tabular-nums">(\d+)\.<\/span>/g)].map((m) => Number(m[1]));
    for (let i = 0; i < nums.length; i++) {
      if (nums[i] !== i + 1) {
        issues.push(`[TOC] Non-sequential TOC numbering (${nums.join(',')}) on ${route}`);
        break;
      }
    }
  }
  const footerMatch = html.match(/<footer\b[^>]*>([\s\S]*?)<\/footer>/i);
  if (footerMatch) {
    const footerHtml = footerMatch[1];
    for (const reqHref of ['/contact/', '/disclaimer/', '/privacy-policy/', '/sitemap/', '/llms.txt']) {
      if (!footerHtml.includes(`href="${reqHref}"`)) {
        issues.push(`[FOOTER] Missing required footer link "${reqHref}" on ${route}`);
      }
    }
  }

  // 2. Meta description check
  const descMatch = html.match(/<meta\s+name="description"\s+content="([^"]*)"/i);
  if (!descMatch || !descMatch[1].trim()) {
    issues.push(`[META] Missing meta description on ${route}`);
  } else if (!is404) {
    const desc = decodeHtmlEntities(descMatch[1].trim());
    if (descriptions.has(desc)) {
      issues.push(`[META] Duplicate meta description on ${route} and ${descriptions.get(desc)}`);
    } else {
      descriptions.set(desc, route);
    }
    if (desc.length < 120 || desc.length > 160) {
      warnings.push(`[META] Description length ${desc.length} chars on ${route}`);
    }
  }

  // 3. Single H1, and no heading without text (result panels ship default text before the tool runs)
  const h1Matches = [...html.matchAll(/<h1\b[^>]*>/gi)];
  if (h1Matches.length !== 1) {
    issues.push(`[H1] Expected exactly 1 <h1> on ${route}, found ${h1Matches.length}`);
  }
  for (const m of html.matchAll(/<(h[1-6])\b[^>]*>(?:\s|&nbsp;|<(?!\/?h[1-6]\b)[^>]*>)*<\/\1>/gi)) {
    issues.push(`[HEADING] Empty <${m[1].toLowerCase()}> on ${route}: ${m[0].slice(0, 80)}`);
  }

  // 4. Canonical check + XML Sitemap parity (omit canonical on 404/noindex)
  const canonicalMatch = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/i);
  if (is404) {
    if (canonicalMatch) {
      issues.push(`[CANONICAL] Unexpected canonical link on 404 page: "${canonicalMatch[1]}"`);
    }
  } else if (!canonicalMatch) {
    issues.push(`[CANONICAL] Missing canonical link on ${route}`);
  } else {
    const canonical = canonicalMatch[1];
    const expected = `${SITE_URL}${route}`;
    if (canonical !== expected) {
      issues.push(`[CANONICAL] Mismatch on ${route}: got "${canonical}", expected "${expected}"`);
    }
    if (sitemapUrls.size > 0 && !sitemapUrls.has(canonical)) {
      issues.push(`[SITEMAP] Canonical "${canonical}" missing from sitemap-0.xml`);
    }
  }

  // 4b. GTM & astriTrack preservation check
  if (!is404) {
    if (!html.includes('GTM-TDHGFP8H')) {
      issues.push(`[TRACKING] Missing GTM-TDHGFP8H on ${route}`);
    }
    if (!html.includes('window.astriTrack')) {
      issues.push(`[TRACKING] Missing window.astriTrack on ${route}`);
    }
  }

  // 5. Hreflang, OG image & Machine-Readable Dates checks
  if (!is404 && /rel="alternate"\s+hreflang="en"/i.test(html) && /hreflang="x-default"/i.test(html)) {
    hreflangPages++;
  } else if (!is404) {
    issues.push(`[HREFLANG] Missing en/x-default hreflang on ${route}`);
  }

  if (html.includes(`property="og:image" content="${SITE_URL}/assets/`)) {
    ogImagePages++;
  } else {
    issues.push(`[OG] Missing og:image on ${route}`);
  }

  if (/property="article:published_time"/i.test(html) && /<time\s+datetime="/i.test(html)) {
    machineDatePages++;
  }

  // 6. JSON-LD Structured Data check
  const ldScripts = [...html.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi)];
  let pageHasWebApp = false;
  let pageHasArticle = false;
  let pageHasFaq = false;
  if (ldScripts.length === 0) {
    issues.push(`[SCHEMA] Missing JSON-LD on ${route}`);
  } else {
    let validAll = true;
    for (const s of ldScripts) {
      try {
        const parsed = JSON.parse(s[1]);
        const str = JSON.stringify(parsed);
        if (str.includes('"FAQPage"')) {
          faqPages++;
          pageHasFaq = true;
        }
        if (str.includes('"@type":"Article"')) {
          articleSchemaPages++;
          pageHasArticle = true;
        }
        if (str.includes('"@type":"WebApplication"')) {
          pageHasWebApp = true;
        }
        if (str.includes('"SearchAction"')) {
          issues.push(`[SCHEMA] Unexpected SearchAction found in JSON-LD on ${route}`);
        }
        if (route === '/' && parsed['@type'] === 'Organization') {
          const hasLogo =
            parsed.logo &&
            parsed.logo['@type'] === 'ImageObject' &&
            typeof parsed.logo.url === 'string' &&
            parsed.logo.width &&
            parsed.logo.height;
          let logoFileExists = false;
          if (hasLogo && parsed.logo.url.startsWith(SITE_URL + '/')) {
            const logoRel = parsed.logo.url.slice(SITE_URL.length + 1);
            const logoAbs = path.join(DIST_DIR, logoRel);
            logoFileExists = fs.existsSync(logoAbs) && fs.statSync(logoAbs).size > 0;
            if (!logoFileExists) {
              issues.push(`[SCHEMA] Organization logo file missing in dist/: ${logoRel}`);
            }
          }
          const hasContact =
            Array.isArray(parsed.contactPoint) &&
            parsed.contactPoint.length > 0 &&
            parsed.contactPoint[0].url &&
            parsed.contactPoint[0].contactType;
          if (parsed.name && parsed.url && parsed.description && hasLogo && logoFileExists && hasContact) {
            homeOrgSchemaComplete = true;
          }
        }
      } catch (err) {
        validAll = false;
        issues.push(`[SCHEMA] Invalid JSON-LD on ${route}: ${err.message}`);
      }
    }
    if (validAll) schemaValidPages++;
  }

  if (FAQ_ROUTES.has(route) && !pageHasFaq) issues.push(`[FAQ] Missing FAQPage JSON-LD on ${route}`);

  if (FLAGSHIP_TAROT_TOOLS.has(route)) {
    const wc = countMainWords(html);
    const decodedTitle = titleMatch ? decodeHtmlEntities(titleMatch[1].trim()) : '';
    const titleOk = decodedTitle.length > 0 && decodedTitle.length <= 60;
    const schemasOk = pageHasWebApp && pageHasArticle && pageHasFaq;
    const depthOk = wc >= MIN_TAROT_TOOL_WORDS;
    flagshipToolReport.set(route, { words: wc, titleLen: decodedTitle.length, schemasOk, depthOk });
    if (!pageHasWebApp) issues.push(`[TOOL] Missing WebApplication JSON-LD on ${route}`);
    if (!pageHasArticle) issues.push(`[TOOL] Missing Article JSON-LD on ${route}`);
    if (!pageHasFaq) issues.push(`[TOOL] Missing FAQPage JSON-LD on ${route}`);
    if (!titleOk) issues.push(`[TOOL] Title exceeds 60 chars (${decodedTitle.length}) on ${route}`);
    if (!depthOk) issues.push(`[TOOL] Main content below ${MIN_TAROT_TOOL_WORDS} words (${wc}w) on ${route}`);
  }

  // 7. Executable JS check
  const execScripts = [...html.matchAll(/<script\b([^>]*)>/gi)].filter(
    (m) => !/application\/ld\+json/i.test(m[1])
  );
  if (execScripts.length === 0) zeroJsPages++;

  // 8. Image SEO check (alt, width, height)
  const imgs = [...html.matchAll(/<img\b([^>]*)>/gi)];
  for (const im of imgs) {
    totalImages++;
    const attrs = im[1];
    if (!/\balt="[^"]+"/i.test(attrs)) issues.push(`[IMG] Missing alt on ${route}`);
    if (!/\bwidth="\d+"/i.test(attrs) || !/\bheight="\d+"/i.test(attrs)) {
      warnings.push(`[IMG] Missing explicit width/height on ${route}`);
    }
  }

  // 9. No internal link may carry a query string: each one is an extra URL for Google to crawl
  for (const am of html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/gi)) {
    const aHref = am[1];
    if ((aHref.startsWith('/') || aHref.startsWith('?') || aHref.startsWith(SITE_URL)) && aHref.split('#')[0].includes('?')) {
      paramCompatLinks++;
      if (paramCompatLinks <= 15) {
        issues.push(`[PARAM] Parameterized internal <a href> "${aHref}" on ${route}`);
      }
    }
  }

  // 10. Internal links, trailing-slash consistency, anchors & inbound link graph
  const hrefs = [...html.matchAll(/href="(\/[^"]*)"/g)].map((m) => m[1]);
  for (const raw of hrefs) {
    if (raw.includes('${')) continue;
    totalLinks++;
    const [urlPart, hashPart] = raw.split('#');
    const clean = urlPart.split('?')[0];
    if (clean === '/llms.txt' || clean === '/llms-full.txt' || clean === '/sitemap-index.xml' || clean === '/robots.txt') {
      if (!fs.existsSync(path.join(DIST_DIR, clean))) {
        issues.push(`[LINK] Broken special file ${raw} on ${route}`);
      }
      continue;
    }

    if (clean !== '/' && !staticAssetExt.test(clean) && !clean.endsWith('/')) {
      missingSlashLinks++;
      if (missingSlashLinks <= 15) {
        issues.push(`[3XX] Internal link missing trailing slash "${raw}" on ${route}`);
      }
    }

    const normalizedTarget = clean === '/' ? '/' : clean.replace(/\/+$/, '') + '/';
    let targetFile = clean === '/' ? path.join(DIST_DIR, 'index.html') : path.join(DIST_DIR, clean);
    if (!fs.existsSync(targetFile) || fs.statSync(targetFile).isDirectory()) {
      targetFile = path.join(DIST_DIR, clean, 'index.html');
    }
    if (!fs.existsSync(targetFile)) {
      issues.push(`[LINK] 404 link "${raw}" on ${route}`);
      continue;
    }
    if (inboundCounts.has(normalizedTarget) && normalizedTarget !== route) {
      inboundCounts.set(normalizedTarget, (inboundCounts.get(normalizedTarget) || 0) + 1);
    }
    if (hashPart) {
      const targetHtml = fs.readFileSync(targetFile, 'utf8');
      if (!targetHtml.includes(`id="${hashPart}"`)) {
        issues.push(`[ANCHOR] Missing #${hashPart} in ${raw} (linked from ${route})`);
      }
    }
  }
}

if (!homeOrgSchemaComplete) {
  issues.push('[SCHEMA] Homepage missing complete standalone Organization JSON-LD (logo dimensions + contactPoint)');
}

// 10. Check orphan pages (indexable pages with 0 inbound internal links)
const orphans = [];
for (const [r, count] of inboundCounts.entries()) {
  if (r !== '/' && r !== '/404' && count === 0) {
    orphans.push(r);
  }
}
if (orphans.length > 0) {
  issues.push(`[ORPHAN] ${orphans.length} orphan page(s) with 0 inbound links: ${orphans.slice(0, 10).join(', ')}`);
}

// 11. Required Technical & AI SEO files
const requiredFiles = [
  'robots.txt',
  'sitemap-index.xml',
  'sitemap-0.xml',
  'llms.txt',
  'llms-full.txt',
  'ads.txt',
  'favicon-512x512.png',
  '_headers',
  '_redirects',
  '404.html',
  'assets/og-default.jpg',
];
for (const rf of requiredFiles) {
  if (!fs.existsSync(path.join(DIST_DIR, rf))) {
    issues.push(`[FILE] Missing required SEO file: dist/${rf}`);
  }
}

// 11b. Drafts must stay out of the site and the sitemap
const contentDir = path.resolve('src/content');
let draftCount = 0;
for (const collection of fs.existsSync(contentDir) ? fs.readdirSync(contentDir) : []) {
  const dir = path.join(contentDir, collection);
  if (!fs.statSync(dir).isDirectory()) continue;
  for (const file of fs.readdirSync(dir).filter((name) => /\.mdx?$/.test(name))) {
    const frontmatter = fs.readFileSync(path.join(dir, file), 'utf8').split(/^---\s*$/m)[1] ?? '';
    if (!/^draft:\s*true\b/m.test(frontmatter)) continue;
    draftCount++;
    const route = `/${collection}/${file.replace(/\.mdx?$/, '')}/`;
    if (inboundCounts.has(route) || sitemapUrls.has(SITE_URL + route)) issues.push(`[DRAFT] Draft ${route} was published`);
  }
}

const robotsFile = path.join(DIST_DIR, 'robots.txt');
if (fs.existsSync(robotsFile)) {
  const robotsTxt = fs.readFileSync(robotsFile, 'utf8');
  if (/Disallow:\s*\/?\*\?s[12]=/i.test(robotsTxt)) {
    issues.push('[ROBOTS] dist/robots.txt still disallows ?s1= or ?s2= (blocks Googlebot from reading canonical)');
  }
  if (/Disallow:\s*\/404/i.test(robotsTxt)) {
    issues.push('[ROBOTS] dist/robots.txt blocks /404, so Google cannot read its noindex tag');
  }
}

const redirectsFile = path.join(DIST_DIR, '_redirects');
let reversePairRuleCount = 0;
if (fs.existsSync(redirectsFile)) {
  const redirectsTxt = fs.readFileSync(redirectsFile, 'utf8');
  const zOrder = [
    'aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo',
    'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces',
  ];
  for (let i = 0; i < zOrder.length; i++) {
    for (let j = i + 1; j < zOrder.length; j++) {
      const rev = `${zOrder[j]}-and-${zOrder[i]}`;
      const canon = `${zOrder[i]}-and-${zOrder[j]}`;
      const noSlash = new RegExp(`^/love-compatibility/${rev}\\s+/love-compatibility/${canon}/\\s+301$`, 'm');
      const withSlash = new RegExp(`^/love-compatibility/${rev}/\\s+/love-compatibility/${canon}/\\s+301$`, 'm');
      if (noSlash.test(redirectsTxt)) reversePairRuleCount++;
      if (withSlash.test(redirectsTxt)) reversePairRuleCount++;
    }
  }
  if (reversePairRuleCount < 132) {
    issues.push(`[REDIRECTS] Expected 132 reverse-order love-compatibility 301 rules (66 pairs x 2), found ${reversePairRuleCount}`);
  }
}

const indexableCount = htmlFiles.length - (inboundCounts.has('/404') ? 1 : 0);

const foundationPassCount = [...foundationWordCounts.values()].filter((w) => w >= MIN_FOUNDATION_WORDS).length;
const foundationSummary = [...foundationWordCounts.entries()]
  .sort((a, b) => a[0].localeCompare(b[0]))
  .map(([r, w]) => `${r}:${w}w`)
  .join(', ');

for (const toolRoute of FLAGSHIP_TAROT_TOOLS) {
  if (!flagshipToolReport.has(toolRoute)) {
    issues.push(`[TOOL] Missing flagship Tarot tool route in dist/: ${toolRoute}`);
  }
}

const flagshipPassCount = [...flagshipToolReport.values()].filter((r) => r.schemasOk && r.depthOk && r.titleLen <= 60).length;
const flagshipSummary = [...flagshipToolReport.entries()]
  .sort((a, b) => a[0].localeCompare(b[0]))
  .map(([r, m]) => `${r}:${m.words}w/t${m.titleLen}`)
  .join(', ');

console.log('\n=== ASTRIZODIAC AUTOMATED SEO AUDIT ===');
console.log(`Total HTML Pages:           ${htmlFiles.length} (${indexableCount} indexable + 404)`);
console.log(`XML Sitemap URLs:           ${sitemapUrls.size}`);
console.log(`Valid JSON-LD Pages:        ${schemaValidPages}/${htmlFiles.length}`);
console.log(`Home Organization Schema:   ${homeOrgSchemaComplete ? 'COMPLETE' : 'INCOMPLETE'}`);
console.log(`Article Schema Pages:       ${articleSchemaPages}`);
console.log(`ISO Machine-Date Pages:     ${machineDatePages}`);
console.log(`Dates In Sync:              ${datedPages} pages (badge = JSON-LD = sitemap, none before ${LAUNCH_DATE})`);
console.log(`Drafts Held Back:           ${draftCount}`);
console.log(`Thinnest Content Page:      ${thinnestPage.route} (${thinnestPage.words}w, minimum ${MIN_PAGE_WORDS}w)`);
console.log(`FAQPage Rich Result Pages:  ${faqPages}`);
console.log(`Foundation Depth (>=550w):  ${foundationPassCount}/${FOUNDATION_ROUTES.size} (${foundationSummary})`);
console.log(`Flagship Tarot Tools:       ${flagshipPassCount}/${FLAGSHIP_TAROT_TOOLS.size} (${flagshipSummary})`);
console.log(`Hreflang (en + x-default):  ${hreflangPages}/${indexableCount}`);
console.log(`OG Image Coverage:          ${ogImagePages}/${htmlFiles.length}`);
console.log(`Total Internal Links:       ${totalLinks}`);
console.log(`Missing Trailing Slashes:   ${missingSlashLinks}`);
console.log(`Parameterized Query Links:  ${paramCompatLinks}`);
console.log(`Total Audited <img> Tags:   ${totalImages}`);
console.log(`Orphan Pages:               ${orphans.length}`);
console.log(`Critical Issues:            ${issues.length}`);
console.log(`Advisory Warnings:          ${warnings.length}`);

if (warnings.length > 0) {
  console.log('\nTop Advisory Warnings:');
  warnings.slice(0, 10).forEach((w) => console.log('  !', w));
}

if (issues.length > 0) {
  console.error('\nCRITICAL SEO ISSUES:');
  issues.slice(0, 25).forEach((e) => console.error('  ✗', e));
  process.exit(1);
}

console.log('\n✓ SEO AUDIT PASSED WITH 0 CRITICAL ISSUES.\n');
