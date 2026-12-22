#!/usr/bin/env node
/**
 * Daily Content Generator for AstriZodiac.com (Gemini 2.5 Flash, Structured JSON)
 * - Runs ONCE per UTC day via GitHub Actions workflow_dispatch (triggered by Netlify Scheduled Function at 00:05 UTC).
 * - Call 1: Generates all 12 Daily Horoscopes for todayUtc.
 * - Call 2: Generates all 12 Daily Archetypes for todayUtc.
 * - Shifts previous `today` -> `yesterday` when entering a new UTC day.
 * - Validates strictly before writing; falls back gracefully on error/missing key so `npm run build` never fails.
 * - NEVER logs or embeds secrets in URLs. Uses `x-goog-api-key` HTTP header.
 */

import fs from 'node:fs';
import path from 'node:path';

const DATA_PATH = path.resolve('src/data/daily-live.json');
const GEMINI_MODEL = 'gemini-2.5-flash';
const GEMINI_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;
const REQUEST_TIMEOUT_MS = 60_000;
const MAX_RETRIES = 2;
const FORCE = process.argv.includes('--force');

const ZODIAC_SLUGS = [
  'aries',
  'taurus',
  'gemini',
  'cancer',
  'leo',
  'virgo',
  'libra',
  'scorpio',
  'sagittarius',
  'capricorn',
  'aquarius',
  'pisces',
];

const ARCHETYPE_SLUGS = [
  'caregiver',
  'creator',
  'explorer',
  'hero',
  'innocent',
  'jester',
  'lover',
  'magician',
  'member',
  'outlaw',
  'ruler',
  'sage',
];

function loadDotEnvIfPresent() {
  const envPath = path.resolve('.env');
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (key && process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}

function getTodayUtcKey() {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatUtcReadable(dateKey) {
  const dt = new Date(`${dateKey}T00:00:00Z`);
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(dt);
}

function cleanTrailingDots(str) {
  return String(str ?? '').trim().replace(/\.+$/, '');
}

function countWords(text) {
  return String(text ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

function hasStrayPunctuation(str) {
  return /\.\s*—|\.\)\s|\.\s+feeling|(?<!\.)\.\.(?!\.)/i.test(String(str ?? ''));
}

function readExistingStore() {
  if (!fs.existsSync(DATA_PATH)) {
    return {
      dateUtc: '',
      yesterdayDateUtc: '',
      source: 'fallback',
      generatedAt: '',
      today: null,
      yesterday: null,
    };
  }
  try {
    return JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
  } catch {
    return {
      dateUtc: '',
      yesterdayDateUtc: '',
      source: 'fallback',
      generatedAt: '',
      today: null,
      yesterday: null,
    };
  }
}

async function callGeminiStructured({ apiKey, prompt, responseSchema, label }) {
  let lastError;
  for (let attempt = 1; attempt <= MAX_RETRIES + 1; attempt++) {
    try {
      const response = await fetch(GEMINI_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.85,
            responseMimeType: 'application/json',
            responseSchema,
          },
        }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });

      if (!response.ok) {
        const errText = await response.text().catch(() => '');
        throw new Error(`HTTP ${response.status} ${response.statusText}: ${errText.slice(0, 300)}`);
      }

      const data = await response.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText || typeof rawText !== 'string') {
        throw new Error('Empty candidate text returned by Gemini API');
      }

      return JSON.parse(rawText);
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`[DailyGen] ${label} attempt ${attempt}/${MAX_RETRIES + 1} failed: ${msg}`);
      if (attempt <= MAX_RETRIES) {
        const backoffMs = 1500 * Math.pow(2, attempt - 1);
        await new Promise((r) => setTimeout(r, backoffMs));
      }
    }
  }
  throw lastError;
}

function buildHoroscopeSchema() {
  return {
    type: 'OBJECT',
    required: ['items'],
    properties: {
      items: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          required: [
            'slug',
            'cosmicEnergy',
            'dailyMood',
            'luckyHour',
            'powerColor',
            'headline',
            'overview',
            'love',
            'career',
            'dating',
          ],
          properties: {
            slug: { type: 'STRING', enum: ZODIAC_SLUGS },
            cosmicEnergy: { type: 'INTEGER' },
            dailyMood: { type: 'STRING' },
            luckyHour: { type: 'STRING' },
            powerColor: { type: 'STRING' },
            headline: { type: 'STRING' },
            overview: {
              type: 'ARRAY',
              items: { type: 'STRING' },
            },
            love: { type: 'STRING' },
            career: { type: 'STRING' },
            dating: { type: 'STRING' },
          },
        },
      },
    },
  };
}

function buildArchetypeSchema() {
  return {
    type: 'OBJECT',
    required: ['items'],
    properties: {
      items: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          required: [
            'slug',
            'theme',
            'guidance',
            'focusNote',
            'affirmation',
            'shadowAlert',
            'actionStep',
            'relationalCue',
            'focusCue',
            'journalPrompts',
          ],
          properties: {
            slug: { type: 'STRING', enum: ARCHETYPE_SLUGS },
            theme: { type: 'STRING' },
            guidance: { type: 'STRING' },
            focusNote: { type: 'STRING' },
            affirmation: { type: 'STRING' },
            shadowAlert: { type: 'STRING' },
            actionStep: { type: 'STRING' },
            relationalCue: { type: 'STRING' },
            focusCue: { type: 'STRING' },
            journalPrompts: {
              type: 'ARRAY',
              items: { type: 'STRING' },
            },
          },
        },
      },
    },
  };
}

function validateAndNormalizeHoroscopes(raw) {
  if (!raw || !Array.isArray(raw.items)) {
    throw new Error('Horoscopes payload missing items[]');
  }
  const map = {};
  for (const item of raw.items) {
    const slug = String(item.slug || '').trim().toLowerCase();
    if (!ZODIAC_SLUGS.includes(slug)) continue;
    const cosmicEnergy = Math.max(70, Math.min(98, Math.round(Number(item.cosmicEnergy) || 82)));
    const dailyMood = cleanTrailingDots(item.dailyMood);
    const luckyHour = cleanTrailingDots(item.luckyHour);
    const powerColor = cleanTrailingDots(item.powerColor);
    const headline = String(item.headline || '').trim();
    const overview = Array.isArray(item.overview)
      ? item.overview.map((p) => String(p || '').trim()).filter(Boolean).slice(0, 2)
      : [];
    const love = String(item.love || '').trim();
    const career = String(item.career || '').trim();
    const dating = String(item.dating || '').trim();

    if (!dailyMood || !luckyHour || !powerColor || !headline || overview.length !== 2 || !love || !career || !dating) {
      throw new Error(`Horoscope for "${slug}" has empty required field(s)`);
    }
    const totalWords = countWords([headline, ...overview, love, career, dating].join(' '));
    if (totalWords < 120) {
      throw new Error(`Horoscope for "${slug}" too short (${totalWords} words < 120 minimum)`);
    }
    map[slug] = { cosmicEnergy, dailyMood, luckyHour, powerColor, headline, overview, love, career, dating };
  }

  const missing = ZODIAC_SLUGS.filter((s) => !map[s]);
  if (missing.length > 0) {
    throw new Error(`Horoscopes missing sign(s): ${missing.join(', ')}`);
  }
  return map;
}

function validateAndNormalizeArchetypes(raw) {
  if (!raw || !Array.isArray(raw.items)) {
    throw new Error('Archetypes payload missing items[]');
  }
  const map = {};
  for (const item of raw.items) {
    const slug = String(item.slug || '').trim().toLowerCase();
    if (!ARCHETYPE_SLUGS.includes(slug)) continue;
    const theme = cleanTrailingDots(item.theme);
    const guidance = String(item.guidance || '').trim();
    const focusNote = String(item.focusNote || '').trim();
    const affirmation = String(item.affirmation || '').trim().replace(/^["“]|["”]$/g, '');
    const shadowAlert = String(item.shadowAlert || '').trim();
    const actionStep = String(item.actionStep || '').trim();
    const relationalCue = String(item.relationalCue || '').trim();
    const focusCue = String(item.focusCue || '').trim();
    const journalPrompts = Array.isArray(item.journalPrompts)
      ? item.journalPrompts.map((p) => String(p || '').trim()).filter(Boolean).slice(0, 3)
      : [];

    if (
      !theme ||
      !guidance ||
      !focusNote ||
      !affirmation ||
      !shadowAlert ||
      !actionStep ||
      !relationalCue ||
      !focusCue ||
      journalPrompts.length !== 3
    ) {
      throw new Error(`Archetype "${slug}" has empty required field(s)`);
    }

    const joined = [theme, guidance, focusNote, affirmation, shadowAlert, actionStep, relationalCue, focusCue, ...journalPrompts].join(' ');
    if (hasStrayPunctuation(joined)) {
      throw new Error(`Archetype "${slug}" contains stray punctuation artifact`);
    }

    map[slug] = {
      theme,
      guidance,
      focusNote,
      affirmation,
      shadowAlert,
      actionStep,
      relationalCue,
      focusCue,
      journalPrompts,
    };
  }

  const missing = ARCHETYPE_SLUGS.filter((s) => !map[s]);
  if (missing.length > 0) {
    throw new Error(`Archetypes missing slug(s): ${missing.join(', ')}`);
  }
  return map;
}

async function main() {
  loadDotEnvIfPresent();

  const todayUtc = getTodayUtcKey();
  const readableDate = formatUtcReadable(todayUtc);
  const existing = readExistingStore();

  if (!FORCE && existing.dateUtc === todayUtc && existing.source === GEMINI_MODEL) {
    console.log(`[DailyGen] Already up to date for ${todayUtc} (${GEMINI_MODEL}). Skipping API calls.`);
    return;
  }

  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    console.warn(`[DailyGen] GEMINI_API_KEY is not set. Keeping existing src/data/daily-live.json and falling back cleanly.`);
    return;
  }

  console.log(`[DailyGen] Generating fresh daily horoscopes & archetypes for ${todayUtc} (${readableDate})...`);

  const horoscopePrompt = [
    `You are the senior astrology editor for AstriZodiac (https://astrizodiac.com/), writing original, warm, grounded daily horoscopes in US English for ${readableDate} (UTC).`,
    `Generate unique, non-repetitive daily readings for all 12 zodiac signs: ${ZODIAC_SLUGS.join(', ')}.`,
    `Requirements for EACH sign:`,
    `- cosmicEnergy: integer between 72 and 97`,
    `- dailyMood: concise 2-3 word label (e.g., "Steady & Clear")`,
    `- luckyHour: realistic UTC hour (e.g., "11:00 AM UTC" or "4:00 PM UTC")`,
    `- powerColor: evocative color name (e.g., "Deep Sapphire" or "Warm Terracotta")`,
    `- headline: 1 crisp, bold takeaway sentence (14-20 words)`,
    `- overview: array of exactly 2 natural, thoughtful paragraphs totaling 125-160 words combined (no clichés, no mentioning "as an AI", grounded modern self-reflection tone)`,
    `- love: 25-38 words tailored to Love & Bonds`,
    `- career: 25-38 words tailored to Work & Money`,
    `- dating: 25-38 words tailored to Flirt & Singles`,
    `Do not include medical, legal, or guaranteed financial predictions. Return strictly JSON matching the schema.`,
  ].join('\n');

  const archetypePrompt = [
    `You are the senior Jungian psychology editor for AstriZodiac (https://astrizodiac.com/), writing original daily archetype reflections in US English for ${readableDate} (UTC).`,
    `Generate unique, grounded reflections for all 12 Jungian archetypes: ${ARCHETYPE_SLUGS.join(', ')}.`,
    `Requirements for EACH archetype:`,
    `- theme: short 2-4 word title WITHOUT trailing punctuation (e.g., "Quiet Resilience")`,
    `- guidance: 2 concise sentences (35-50 words) framing today's psychological focus`,
    `- focusNote: 2 sentences (35-55 words) weaving the archetype's healthy strategy and gift into today's theme with clean grammar (NEVER write ".)", ". —", or ". feeling")`,
    `- affirmation: 1 memorable first-person sentence WITHOUT surrounding quotes`,
    `- shadowAlert: 1-2 grounded sentences naming today's stress-time pattern to watch`,
    `- actionStep: 1 practical, concrete micro-action for today`,
    `- relationalCue: 1-2 sentences applying today's theme to relationships and boundaries`,
    `- focusCue: 1-2 sentences applying today's theme to work and focus before noon`,
    `- journalPrompts: array of exactly 3 thoughtful evening reflection questions ending in "?"`,
    `Frame all copy strictly as self-reflection and personal growth (not clinical therapy or medical diagnosis). Return strictly JSON matching the schema.`,
  ].join('\n');

  try {
    const [rawHoroscopes, rawArchetypes] = await Promise.all([
      callGeminiStructured({
        apiKey,
        prompt: horoscopePrompt,
        responseSchema: buildHoroscopeSchema(),
        label: 'Horoscopes',
      }),
      callGeminiStructured({
        apiKey,
        prompt: archetypePrompt,
        responseSchema: buildArchetypeSchema(),
        label: 'Archetypes',
      }),
    ]);

    const horoscopes = validateAndNormalizeHoroscopes(rawHoroscopes);
    const archetypes = validateAndNormalizeArchetypes(rawArchetypes);

    const shouldShift =
      existing.dateUtc &&
      existing.dateUtc !== todayUtc &&
      existing.today &&
      existing.today.horoscopes &&
      existing.today.archetypes;

    const nextStore = {
      dateUtc: todayUtc,
      yesterdayDateUtc: shouldShift ? existing.dateUtc : existing.yesterdayDateUtc || '',
      source: GEMINI_MODEL,
      generatedAt: new Date().toISOString(),
      today: { horoscopes, archetypes },
      yesterday: shouldShift ? existing.today : existing.yesterday || null,
    };

    fs.mkdirSync(path.dirname(DATA_PATH), { recursive: true });
    fs.writeFileSync(DATA_PATH, JSON.stringify(nextStore, null, 2) + '\n', 'utf8');
    console.log(
      `[DailyGen] ✓ Wrote 12 horoscopes + 12 archetypes for ${todayUtc} to src/data/daily-live.json (shifted yesterday: ${shouldShift ? existing.dateUtc : 'none'}).`
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.warn(`[DailyGen] Generation failed; preserving existing src/data/daily-live.json for safe fallback build. Reason: ${msg}`);
    // Exit 0 intentionally so `npm run build` never breaks on transient Gemini errors
    process.exit(0);
  }
}

main();
