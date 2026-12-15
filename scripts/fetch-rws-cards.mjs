#!/usr/bin/env node
/**
 * One-time setup script to fetch all 78 public-domain 1909 Rider-Waite-Smith Tarot card images
 * from Wikimedia Commons and optimize them to WebP + fallback JPG in public/assets/cards/.
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const USER_AGENT = 'IndivitualzodiologistBot/1.0 (https://indivitualzodiologist.com)';
const OUT_DIR = path.resolve('public/assets/cards');
const MIN_BYTES = 5120; // > 5 KB
const POLITE_DELAY_MS = 250;

const MAJOR_ARCANA = [
  ['the-fool', 'File:RWS_Tarot_00_Fool.jpg', '00'],
  ['the-magician', 'File:RWS_Tarot_01_Magician.jpg', '01'],
  ['the-high-priestess', 'File:RWS_Tarot_02_High_Priestess.jpg', '02'],
  ['the-empress', 'File:RWS_Tarot_03_Empress.jpg', '03'],
  ['the-emperor', 'File:RWS_Tarot_04_Emperor.jpg', '04'],
  ['the-hierophant', 'File:RWS_Tarot_05_Hierophant.jpg', '05'],
  ['the-lovers', 'File:RWS_Tarot_06_Lovers.jpg', '06'],
  ['the-chariot', 'File:RWS_Tarot_07_Chariot.jpg', '07'],
  ['strength', 'File:RWS_Tarot_08_Strength.jpg', '08'],
  ['the-hermit', 'File:RWS_Tarot_09_Hermit.jpg', '09'],
  ['wheel-of-fortune', 'File:RWS_Tarot_10_Wheel_of_Fortune.jpg', '10'],
  ['justice', 'File:RWS_Tarot_11_Justice.jpg', '11'],
  ['the-hanged-man', 'File:RWS_Tarot_12_Hanged_Man.jpg', '12'],
  ['death', 'File:RWS_Tarot_13_Death.jpg', '13'],
  ['temperance', 'File:RWS_Tarot_14_Temperance.jpg', '14'],
  ['the-devil', 'File:RWS_Tarot_15_Devil.jpg', '15'],
  ['the-tower', 'File:RWS_Tarot_16_Tower.jpg', '16'],
  ['the-star', 'File:RWS_Tarot_17_Star.jpg', '17'],
  ['the-moon', 'File:RWS_Tarot_18_Moon.jpg', '18'],
  ['the-sun', 'File:RWS_Tarot_19_Sun.jpg', '19'],
  ['judgement', 'File:RWS_Tarot_20_Judgement.jpg', '20'],
  ['the-world', 'File:RWS_Tarot_21_World.jpg', '21'],
];

const RANKS = [
  'ace',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'page',
  'knight',
  'queen',
  'king',
];

const SUITS = [
  { slugSuit: 'wands', wikiPrefix: 'Wands', catLabel: 'Wands' },
  { slugSuit: 'cups', wikiPrefix: 'Cups', catLabel: 'Cups' },
  { slugSuit: 'swords', wikiPrefix: 'Swords', catLabel: 'Swords' },
  { slugSuit: 'pentacles', wikiPrefix: 'Pents', catLabel: 'Pentacles' },
];

function buildDeckManifest() {
  const entries = [];
  for (const [slug, title, numStr] of MAJOR_ARCANA) {
    entries.push({
      slug,
      primaryTitle: title,
      fallbackPattern: new RegExp(`RWS Tarot 1910 - ${numStr}\\b`, 'i'),
    });
  }
  for (const { slugSuit, wikiPrefix, catLabel } of SUITS) {
    RANKS.forEach((rank, idx) => {
      const numStr = String(idx + 1).padStart(2, '0');
      entries.push({
        slug: `${rank}-of-${slugSuit}`,
        primaryTitle: `File:${wikiPrefix}${numStr}.jpg`,
        fallbackPattern: new RegExp(`RWS Tarot 1910 - ${catLabel} ${numStr}\\b`, 'i'),
      });
    });
  }
  return entries;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchWithRetry(url, expectJson = true, maxRetries = 4) {
  let attempt = 0;
  while (true) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT },
      });
      if (res.ok) {
        return expectJson ? await res.json() : Buffer.from(await res.arrayBuffer());
      }
      if ((res.status === 429 || res.status >= 500) && attempt < maxRetries) {
        const delay = 1000 * Math.pow(2, attempt);
        console.warn(`HTTP ${res.status} on ${url} — retrying in ${delay}ms...`);
        await sleep(delay);
        attempt++;
        continue;
      }
      throw new Error(`HTTP ${res.status} ${res.statusText} for ${url}`);
    } catch (err) {
      if (attempt < maxRetries) {
        const delay = 1000 * Math.pow(2, attempt);
        console.warn(`Fetch error (${err.message}) on ${url} — retrying in ${delay}ms...`);
        await sleep(delay);
        attempt++;
        continue;
      }
      throw err;
    }
  }
}

async function queryImageInfo(titles) {
  const results = new Map();
  for (let i = 0; i < titles.length; i += 40) {
    const chunk = titles.slice(i, i + 40);
    const url =
      'https://commons.wikimedia.org/w/api.php?' +
      new URLSearchParams({
        action: 'query',
        titles: chunk.join('|'),
        prop: 'imageinfo',
        iiprop: 'url|size',
        format: 'json',
      });
    const data = await fetchWithRetry(url, true);
    const normalizedMap = new Map();
    for (const norm of data.query?.normalized || []) {
      normalizedMap.set(norm.to, norm.from);
    }
    for (const page of Object.values(data.query?.pages || {})) {
      if (page.missing === undefined && page.imageinfo?.[0]?.url) {
        const originalTitle = normalizedMap.get(page.title) || page.title;
        results.set(page.title, page.imageinfo[0].url);
        results.set(originalTitle, page.imageinfo[0].url);
      }
    }
    await sleep(POLITE_DELAY_MS);
  }
  return results;
}

async function listCategoryFallbackFiles() {
  const titles = [];
  let cmcontinue = '';
  do {
    const params = {
      action: 'query',
      list: 'categorymembers',
      cmtitle: 'Category:Rider-Waite_tarot_deck',
      cmtype: 'file',
      cmlimit: '500',
      format: 'json',
    };
    if (cmcontinue) params.cmcontinue = cmcontinue;
    const url = 'https://commons.wikimedia.org/w/api.php?' + new URLSearchParams(params);
    const data = await fetchWithRetry(url, true);
    for (const m of data.query?.categorymembers || []) {
      titles.push(m.title);
    }
    cmcontinue = data.continue?.cmcontinue || '';
    await sleep(POLITE_DELAY_MS);
  } while (cmcontinue);
  return titles;
}

async function fileExistsAndValid(filePath) {
  try {
    const st = await fs.stat(filePath);
    return st.isFile() && st.size > MIN_BYTES;
  } catch {
    return false;
  }
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  const manifest = buildDeckManifest();
  console.log(`Manifest built with ${manifest.length} Rider-Waite-Smith (1909) cards.`);

  // Check which cards already exist locally
  const pending = [];
  for (const item of manifest) {
    const webpPath = path.join(OUT_DIR, `${item.slug}.webp`);
    const jpgPath = path.join(OUT_DIR, `${item.slug}.jpg`);
    const hasWebp = await fileExistsAndValid(webpPath);
    const hasJpg = await fileExistsAndValid(jpgPath);
    if (!hasWebp || !hasJpg) {
      pending.push(item);
    }
  }

  console.log(`${manifest.length - pending.length} cards already cached locally; ${pending.length} to download/process.`);

  if (pending.length > 0) {
    const urlMap = await queryImageInfo(pending.map((p) => p.primaryTitle));

    const missingPrimary = pending.filter((p) => !urlMap.has(p.primaryTitle));
    if (missingPrimary.length > 0) {
      console.log(`Resolving ${missingPrimary.length} fallback titles via Category:Rider-Waite_tarot_deck...`);
      const catFiles = await listCategoryFallbackFiles();
      const fallbackTitles = [];
      const slugToFallback = new Map();
      for (const item of missingPrimary) {
        const match = catFiles.find((t) => item.fallbackPattern.test(t));
        if (match) {
          fallbackTitles.push(match);
          slugToFallback.set(item.slug, match);
        }
      }
      if (fallbackTitles.length > 0) {
        const fbMap = await queryImageInfo(fallbackTitles);
        for (const [slug, fbTitle] of slugToFallback.entries()) {
          const item = missingPrimary.find((m) => m.slug === slug);
          if (item && fbMap.has(fbTitle)) {
            urlMap.set(item.primaryTitle, fbMap.get(fbTitle));
          }
        }
      }
    }

    let processed = 0;
    for (const item of pending) {
      const imageUrl = urlMap.get(item.primaryTitle);
      if (!imageUrl) {
        throw new Error(`Could not resolve Wikimedia Commons URL for ${item.slug} (${item.primaryTitle})`);
      }

      const buffer = await fetchWithRetry(imageUrl, false);
      const resized = sharp(buffer).resize({ width: 480, withoutEnlargement: true });

      const webpPath = path.join(OUT_DIR, `${item.slug}.webp`);
      const jpgPath = path.join(OUT_DIR, `${item.slug}.jpg`);

      await resized.clone().webp({ quality: 82 }).toFile(webpPath);
      await resized.clone().jpeg({ quality: 84, mozjpeg: true }).toFile(jpgPath);

      processed++;
      console.log(`[${processed}/${pending.length}] Saved ${item.slug}.webp & ${item.slug}.jpg`);
      await sleep(POLITE_DELAY_MS);
    }
  }

  // Final verification across all 78 cards
  let totalWebpBytes = 0;
  let totalJpgBytes = 0;
  const failures = [];

  for (const item of manifest) {
    const webpPath = path.join(OUT_DIR, `${item.slug}.webp`);
    const jpgPath = path.join(OUT_DIR, `${item.slug}.jpg`);
    try {
      const wStat = await fs.stat(webpPath);
      const jStat = await fs.stat(jpgPath);
      if (wStat.size <= MIN_BYTES || jStat.size <= MIN_BYTES) {
        failures.push(`${item.slug} (webp=${wStat.size}, jpg=${jStat.size})`);
      } else {
        totalWebpBytes += wStat.size;
        totalJpgBytes += jStat.size;
      }
    } catch {
      failures.push(`${item.slug} (missing file)`);
    }
  }

  if (failures.length > 0) {
    console.error(`Verification FAILED for ${failures.length} cards:\n`, failures.join('\n'));
    process.exit(1);
  }

  console.log(
    `\nSUCCESS: Verified all 78/78 Rider-Waite 1909 .webp (${(totalWebpBytes / 1024 / 1024).toFixed(2)} MB) and 78/78 .jpg (${(totalJpgBytes / 1024 / 1024).toFixed(2)} MB) files in public/assets/cards/.`
  );
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
