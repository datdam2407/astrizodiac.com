#!/usr/bin/env node
/**
 * IndexNow Bulk URL Submitter for AstriZodiac (Bing, Yandex, Naver, Seznam & AI Search)
 * Usage:
 *   npm run indexnow              # Submit all sitemap URLs in dist/ to api.indexnow.org
 *   node scripts/submit-indexnow.mjs --dry-run   # Inspect extracted URLs without submitting
 */

import fs from 'node:fs';
import path from 'node:path';

const HOST = 'astrizodiac.com';
const KEY = '1d2c9400ea204f43a77d56289b74981f';
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;
const ENDPOINT = 'https://api.indexnow.org/indexnow';
const MAX_URLS_PER_BATCH = 10_000;
const DIST_DIR = path.resolve('dist');
const DRY_RUN = process.argv.includes('--dry-run');
const DAILY_ONLY = process.argv.includes('--daily-only');

function isDailyUrl(url) {
  try {
    const pathname = new URL(url).pathname;
    return (
      pathname === '/' ||
      pathname === '/horoscope/' ||
      pathname.startsWith('/horoscope/') ||
      pathname === '/daily-archetypes/' ||
      pathname.startsWith('/daily-archetypes/')
    );
  } catch {
    return false;
  }
}

function decodeXmlEntities(str) {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

function collectSitemapUrls(distDir) {
  if (!fs.existsSync(distDir)) {
    throw new Error(`Directory not found: ${distDir}. Run "npm run build" first.`);
  }

  const keyFilePath = path.join(distDir, `${KEY}.txt`);
  if (!fs.existsSync(keyFilePath)) {
    throw new Error(`IndexNow key file missing in dist/: ${keyFilePath}`);
  }

  const sitemapFiles = fs
    .readdirSync(distDir)
    .filter((name) => /^sitemap-.*\.xml$/i.test(name) && name.toLowerCase() !== 'sitemap-index.xml')
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

  if (sitemapFiles.length === 0) {
    throw new Error(`No sitemap-*.xml files found in ${distDir}. Run "npm run build" first.`);
  }

  const uniqueUrls = new Set();

  for (const filename of sitemapFiles) {
    const xml = fs.readFileSync(path.join(distDir, filename), 'utf8');
    for (const match of xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)) {
      const url = decodeXmlEntities(match[1].trim());
      if (url.startsWith(`https://${HOST}/`) || url === `https://${HOST}`) {
        uniqueUrls.add(url);
      }
    }
  }

  const allUrls = [...uniqueUrls];
  const urls = DAILY_ONLY ? allUrls.filter(isDailyUrl) : allUrls;
  return { sitemapFiles, urls };
}

function chunkArray(items, size) {
  const chunks = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

async function submitBatch(urlList, batchIndex, totalBatches) {
  const payload = {
    host: HOST,
    key: KEY,
    keyLocation: KEY_LOCATION,
    urlList,
  };

  console.log(
    `\n[IndexNow] Batch ${batchIndex + 1}/${totalBatches}: submitting ${urlList.length} URL(s) to ${ENDPOINT}...`
  );

  if (DRY_RUN) {
    console.log(`[IndexNow] --dry-run active. Skipped HTTP POST.`);
    console.log(`[IndexNow] Sample URLs:`, urlList.slice(0, 5));
    return { ok: true, status: 0 };
  }

  const response = await fetch(ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
    body: JSON.stringify(payload),
  });

  const bodyText = await response.text().catch(() => '');
  const isSuccess = response.status === 200 || response.status === 202;

  if (isSuccess) {
    console.log(
      `[IndexNow] ✓ Batch ${batchIndex + 1}/${totalBatches} accepted — HTTP ${response.status} (${urlList.length} URLs submitted).`
    );
    return { ok: true, status: response.status };
  }

  console.error(
    `[IndexNow] ✗ Batch ${batchIndex + 1}/${totalBatches} failed — HTTP ${response.status} ${response.statusText}`
  );
  if (bodyText) {
    console.error(`[IndexNow] Response body: ${bodyText}`);
  }
  return { ok: false, status: response.status, bodyText };
}

async function main() {
  try {
    const { sitemapFiles, urls } = collectSitemapUrls(DIST_DIR);

    if (urls.length === 0) {
      throw new Error(`No URLs extracted for host "${HOST}" from: ${sitemapFiles.join(', ')}`);
    }

    console.log('=== ASTRIZODIAC INDEXNOW SUBMISSION ===');
    console.log(`Host:          ${HOST}`);
    console.log(`Key Location:  ${KEY_LOCATION}`);
    console.log(`Sitemaps:      ${sitemapFiles.join(', ')}`);
    console.log(`Unique URLs:   ${urls.length}`);

    const batches = chunkArray(urls, MAX_URLS_PER_BATCH);
    let failedBatches = 0;

    for (let i = 0; i < batches.length; i++) {
      const result = await submitBatch(batches[i], i, batches.length);
      if (!result.ok) failedBatches++;
    }

    if (failedBatches > 0) {
      console.error(`\n[IndexNow] Completed with ${failedBatches}/${batches.length} failed batch(es).`);
      process.exit(1);
    }

    console.log(
      `\n✓ IndexNow ${DRY_RUN ? 'dry-run' : 'submission'} completed successfully (${urls.length} URLs across ${batches.length} batch(es)).`
    );
  } catch (err) {
    console.error(`\n[IndexNow] Fatal error: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }
}

main();
