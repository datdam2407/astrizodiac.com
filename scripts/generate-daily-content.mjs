#!/usr/bin/env node
/**
 * Daily Content Generator for AstriZodiac.com (Gemini Flash, Structured JSON + Auto Model Discovery)
 * - Runs ONCE per UTC day via GitHub Actions workflow_dispatch (triggered by Netlify Scheduled Function at 00:05 UTC).
 * - Default model: `process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite'`.
 * - Self-healing: if the configured model ever returns HTTP 404 (deprecated/retired), automatically queries
 *   `GET /v1beta/models` (and parses Google's recommended replacement) to switch to the newest active Flash model
 *   and emits a GitHub Actions `::warning::` annotation so you are notified without downtime.
 * - Call 1: Generates all 12 Daily Horoscopes for todayUtc.
 * - Call 2: Generates all 12 Daily Archetypes for todayUtc.
 * - On Mondays and month starts only, independently generate missing weekly/monthly forecasts.
 * - Shifts previous `today` -> `yesterday` when entering a new UTC day.
 * - Validates strictly before writing; falls back gracefully on error/missing key so `npm run build` never fails.
 * - NEVER logs or embeds secrets in URLs. Uses `x-goog-api-key` HTTP header.
 */

import fs from 'node:fs';
import path from 'node:path';
import { getUtcDateParts } from '../src/utils/dateUtc.ts';
import { getHoroscopePeriods, isPeriodReading } from '../src/utils/horoscopePeriods.ts';

const DATA_PATH = path.resolve('src/data/daily-live.json');
const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta';
const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';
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

// A week may straddle two year files, only one of which has been published.
function getSkyEvents({ startUtc, endUtc }) {
  const events = [];
  for (const year of new Set([startUtc.slice(0, 4), endUtc.slice(0, 4)])) {
    const file = path.resolve(`src/data/astro-calendar-${year}.json`);
    if (!fs.existsSync(file)) continue;
    const calendar = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (!Array.isArray(calendar)) throw new Error(`Invalid calendar for ${year}`);
    for (const event of calendar) {
      if (typeof event?.utc !== 'string' || typeof event.title !== 'string' || !event.title.trim()) continue;
      const instant = new Date(event.utc);
      if (Number.isNaN(instant.getTime())) continue;
      const utc = instant.toISOString();
      if (utc.slice(0, 10) < startUtc || utc.slice(0, 10) > endUtc) continue;
      events.push({ utc, title: event.title, position: event.position });
    }
  }
  return events.sort((a, b) => a.utc.localeCompare(b.utc));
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
  // Never replace a damaged store with a partial, newly generated payload.
  const store = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
  if (!store || typeof store !== 'object' || Array.isArray(store)) throw new Error('Invalid daily-live.json');
  return store;
}

function getGenerateEndpoint(modelName) {
  const clean = String(modelName || DEFAULT_GEMINI_MODEL).replace(/^models\//, '').trim();
  return `${GEMINI_API_BASE}/models/${clean}:generateContent`;
}

function isModelUnavailableError(status, errText) {
  return (
    status === 404 ||
    /no longer available|not found|deprecated|is not supported for generateContent/i.test(errText)
  );
}

function extractSuggestedModel(errText) {
  const m = String(errText || '').match(/use\s+(?:models\/)?(gemini-[a-z0-9.-]+)/i);
  return m ? m[1].replace(/\.+$/, '') : null;
}

function scoreFlashModel(modelId) {
  const lower = modelId.toLowerCase();
  if (!lower.startsWith('gemini-') || !lower.includes('flash')) return -1;
  if (/(tts|image|audio|live|embedding|robotics|computer-use|vision|exp-)/.test(lower)) return -1;
  const verMatch = lower.match(/^gemini-(\d+)(?:\.(\d+))?/);
  const major = verMatch ? Number(verMatch[1]) : 0;
  const minor = verMatch && verMatch[2] ? Number(verMatch[2]) : 0;
  let score = major * 1000 + minor * 100;
  if (lower.includes('flash-lite')) score += 30;
  if (!lower.includes('preview') && !lower.includes('exp')) score += 20;
  if (!/-\d{3,}$/.test(lower)) score += 10;
  return score;
}

async function discoverFallbackModels(apiKey, failedModel, errText) {
  const candidates = [];
  const suggested = extractSuggestedModel(errText);
  if (suggested && suggested !== failedModel) {
    candidates.push(suggested);
  }

  try {
    const res = await fetch(`${GEMINI_API_BASE}/models?pageSize=100`, {
      method: 'GET',
      headers: { 'x-goog-api-key': apiKey },
      signal: AbortSignal.timeout(15_000),
    });
    if (res.ok) {
      const json = await res.json();
      const discovered = (json.models || [])
        .filter(
          (m) =>
            Array.isArray(m.supportedGenerationMethods) &&
            m.supportedGenerationMethods.includes('generateContent')
        )
        .map((m) => String(m.name || '').replace(/^models\//, ''))
        .filter((id) => id && id !== failedModel && scoreFlashModel(id) >= 0)
        .sort((a, b) => scoreFlashModel(b) - scoreFlashModel(a));

      for (const id of discovered) {
        if (!candidates.includes(id)) candidates.push(id);
      }
    }
  } catch (err) {
    console.warn(`[DailyGen] ListModels discovery warning: ${err instanceof Error ? err.message : String(err)}`);
  }

  return candidates.slice(0, 3);
}

let cachedDiscoveredModel = null;

async function callGeminiWithModel({ apiKey, model, prompt, responseSchema, label }) {
  let lastError;
  for (let attempt = 1; attempt <= MAX_RETRIES + 1; attempt++) {
    try {
      const response = await fetch(getGenerateEndpoint(model), {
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
        const err = new Error(`HTTP ${response.status} ${response.statusText}: ${errText.slice(0, 300)}`);
        err.status = response.status;
        err.errText = errText;
        if (isModelUnavailableError(response.status, errText)) {
          err.modelUnavailable = true;
          throw err;
        }
        throw err;
      }

      const data = await response.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText || typeof rawText !== 'string') {
        throw new Error('Empty candidate text returned by Gemini API');
      }

      return { parsed: JSON.parse(rawText), usedModel: model };
    } catch (err) {
      lastError = err;
      if (err?.modelUnavailable) throw err;
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`[DailyGen] ${label} (${model}) attempt ${attempt}/${MAX_RETRIES + 1} failed: ${msg}`);
      if (attempt <= MAX_RETRIES) {
        const backoffMs = 1500 * Math.pow(2, attempt - 1);
        await new Promise((r) => setTimeout(r, backoffMs));
      }
    }
  }
  throw lastError;
}

async function callGeminiStructured({ apiKey, preferredModel, prompt, responseSchema, label }) {
  const initialModel = cachedDiscoveredModel || preferredModel;
  try {
    return await callGeminiWithModel({ apiKey, model: initialModel, prompt, responseSchema, label });
  } catch (err) {
    if (!err?.modelUnavailable) throw err;

    console.warn(
      `::warning title=Gemini Model Deprecated::Model "${initialModel}" returned ${err.status || 404}. Auto-discovering active Flash model via ListModels API...`
    );

    const candidates = await discoverFallbackModels(apiKey, initialModel, err.errText || err.message);
    if (candidates.length === 0) {
      throw new Error(`Model "${initialModel}" unavailable and no active Flash replacement found via ListModels.`);
    }

    for (const candidate of candidates) {
      try {
        console.log(`[DailyGen] ${label}: retrying with auto-discovered model "${candidate}"...`);
        const res = await callGeminiWithModel({ apiKey, model: candidate, prompt, responseSchema, label });
        cachedDiscoveredModel = candidate;
        console.warn(
          `::warning title=Gemini Model Auto-Switched::Switched automatically from "${initialModel}" to "${candidate}". Update DEFAULT_GEMINI_MODEL when convenient.`
        );
        return res;
      } catch (candErr) {
        console.warn(
          `[DailyGen] Candidate model "${candidate}" failed for ${label}: ${candErr instanceof Error ? candErr.message : String(candErr)}`
        );
      }
    }

    throw err;
  }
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

async function generatePeriod(client, cadence, period) {
  const monthly = cadence === 'monthly';
  const events = getSkyEvents(period);
  const prompt = [
    `Write original ${cadence} horoscopes in US English for AstriZodiac, ${period.startUtc} through ${period.endUtc} inclusive (UTC).`,
    `Give each of these signs exactly one distinct reading: ${ZODIAC_SLUGS.join(', ')}. Use the sign's ruler or a whole-sign house to explain the theme.`,
    `Verified sky events (UTC): ${JSON.stringify(events)}`,
    events.length
      ? 'Use one or two supplied events with their exact UTC dates per reading. Do not invent other transits, positions or dates.'
      : 'No events are available. Base the reading on the sign alone. Do not claim any transits, positions or moon phases.',
    `Each sign needs a short headline, two overview paragraphs totaling ${monthly ? '110–145' : '75–95'} words moving from early to late ${monthly ? 'month' : 'week'},`,
    'love and career paragraphs (25–35 words each) with concrete examples, and one achievable action. No clichés or repeated templates.',
    'Write warm, practical reflections, not certainties, medical, legal or investment advice. Plain text only, strictly JSON matching the schema.',
  ].join('\n');
  const fields = {
    slug: { type: 'STRING', enum: ZODIAC_SLUGS },
    headline: { type: 'STRING' },
    overview: { type: 'ARRAY', items: { type: 'STRING' }, minItems: 2, maxItems: 2 },
    love: { type: 'STRING' },
    career: { type: 'STRING' },
    action: { type: 'STRING' },
  };
  const responseSchema = {
    type: 'OBJECT',
    required: ['items'],
    properties: {
      items: {
        type: 'ARRAY', minItems: ZODIAC_SLUGS.length, maxItems: ZODIAC_SLUGS.length,
        items: { type: 'OBJECT', required: Object.keys(fields), properties: fields },
      },
    },
  };
  const { parsed, usedModel } = await callGeminiStructured({ ...client, prompt, responseSchema, label: `${cadence} horoscopes` });
  if (!Array.isArray(parsed?.items) || parsed.items.length !== ZODIAC_SLUGS.length) {
    throw new Error(`Expected exactly 12 ${cadence} readings`);
  }
  const horoscopes = {};
  const headlines = new Set();
  for (const item of parsed.items) {
    const slug = item?.slug;
    if (!ZODIAC_SLUGS.includes(slug) || horoscopes[slug] || !isPeriodReading(item)) {
      throw new Error(`Invalid, duplicate or incomplete ${cadence} reading for ${slug}`);
    }
    const { headline, overview, love, career, action } = item;
    const text = [headline, ...overview, love, career, action].join(' ');
    if (countWords(text) < (monthly ? 135 : 105) || hasStrayPunctuation(text) || headlines.has(headline.trim())) {
      throw new Error(`Short, malformed or repetitive ${cadence} reading for ${slug}`);
    }
    headlines.add(headline.trim());
    horoscopes[slug] = { headline, overview, love, career, action };
  }
  return { ...period, source: usedModel, generatedAt: new Date().toISOString(), horoscopes };
}

async function generateDaily({ apiKey, preferredModel }, existing, { todayUtc, formattedToday: readableDate }) {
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

  const horoscopeRes = await callGeminiStructured({
    apiKey, preferredModel, prompt: horoscopePrompt, responseSchema: buildHoroscopeSchema(), label: 'Horoscopes',
  });
  const horoscopes = validateAndNormalizeHoroscopes(horoscopeRes.parsed);
  const archetypeRes = await callGeminiStructured({
    apiKey, preferredModel, prompt: archetypePrompt, responseSchema: buildArchetypeSchema(), label: 'Archetypes',
  });
  const archetypes = validateAndNormalizeArchetypes(archetypeRes.parsed);
  const shouldShift = existing.dateUtc && existing.dateUtc !== todayUtc &&
    existing.today?.horoscopes && existing.today?.archetypes;
  return {
    dateUtc: todayUtc,
    yesterdayDateUtc: shouldShift ? existing.dateUtc : existing.yesterdayDateUtc || '',
    source: archetypeRes.usedModel || horoscopeRes.usedModel || preferredModel,
    generatedAt: new Date().toISOString(),
    today: { horoscopes, archetypes },
    yesterday: shouldShift ? existing.today : existing.yesterday || null,
  };
}

async function main() {
  loadDotEnvIfPresent();
  const utc = getUtcDateParts();
  const periods = getHoroscopePeriods(utc.todayDateObj);
  const existing = readExistingStore();
  const due = [];
  // --force applies only to the daily pair. A repeat dispatch may still need a
  // missing Monday or first-of-month batch even if today's content succeeded.
  if (FORCE || existing.dateUtc !== utc.todayUtc || !existing.today?.horoscopes || !existing.today?.archetypes) {
    due.push('daily');
  }
  if (periods.weekly.startUtc === utc.todayUtc && existing.weekly?.weekId !== periods.weekly.weekId) due.push('weekly');
  if (periods.monthly.startUtc === utc.todayUtc && existing.monthly?.monthId !== periods.monthly.monthId) due.push('monthly');
  if (!due.length) {
    console.log(`[DailyGen] Already up to date for ${utc.todayUtc}. Skipping API calls.`);
    return;
  }

  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    console.warn('[DailyGen] GEMINI_API_KEY is not set. Preserved existing daily-live.json.');
    return;
  }
  const client = { apiKey, preferredModel: (process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL).trim() };
  const nextStore = { ...existing };
  const completed = [];
  for (const cadence of due) {
    try {
      if (cadence === 'daily') Object.assign(nextStore, await generateDaily(client, existing, utc));
      else nextStore[cadence] = await generatePeriod(client, cadence, periods[cadence]);
      completed.push(cadence);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`::warning title=DailyGen Fallback Active::Preserving previous ${cadence} data: ${msg.slice(0, 220)}`);
    }
  }
  if (!completed.length) return;

  fs.mkdirSync(path.dirname(DATA_PATH), { recursive: true });
  const temporary = `${DATA_PATH}.${process.pid}.tmp`;
  try {
    fs.writeFileSync(temporary, JSON.stringify(nextStore, null, 2) + '\n', 'utf8');
    fs.renameSync(temporary, DATA_PATH);
  } finally {
    fs.rmSync(temporary, { force: true });
  }
  console.log(`[DailyGen] Updated ${completed.join(', ')} for ${utc.todayUtc}.`);
}

// Exit successfully so a transient generator error cannot prevent an offline build.
await main().catch((err) => console.warn(`::warning title=DailyGen Fallback Active::Preserved daily-live.json: ${err.message}`));
