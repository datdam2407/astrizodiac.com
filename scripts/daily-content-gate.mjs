/**
 * Last check before AI-written text is published without a person reading it first.
 *
 * Every horoscope and archetype batch passes through here. A batch that fails is written again;
 * if it still fails, the site keeps the text it already has.
 */

import { isPeriodReading } from '../src/utils/horoscopePeriods.ts';

export const ZODIAC_SLUGS = [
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

export const ARCHETYPE_SLUGS = [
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

/** Checked in order; the reason is sent back to the model so it can fix the text. */
const BLOCKED_COPY = [
  // Letters only Vietnamese uses, then the main non-Latin scripts. Loan words such as "café" and "fête" still pass.
  [/[ăđơưĂĐƠƯ\u1EA0-\u1EF9]|[\u0370-\u03FF\u0400-\u04FF\u0590-\u06FF\u0900-\u0E7F\u3040-\u30FF\u3400-\u9FFF\uAC00-\uD7AF]/, 'text that is not US English'],
  [/\b(?:GMT|UTC)\s*[+-]\s*\d|\bICT\b|\bMalaysia|\bViet\s?nam/i, 'a time zone other than UTC'],
  [/\b(?:cures?|cured|curing|diagnos\w*|prescri(?:be[sd]?|ptions?)|medications?|dosages?|illness(?:es)?|diseases?)\b/i, 'medical wording'],
  [/\b(?:lottery|jackpot|get rich|risk-free|sure bet|double your money)\b/i, 'a promise about money'],
  [/\bguarant\w*|\b(?:will|is|are) (?:definitely|certain to|certainly|undoubtedly)\b|\bwithout (?:a|any) doubt\b/i, 'a certainty about the future'],
  [/\bas an ai\b|\blanguage model\b|\blorem ipsum\b|\[[a-z][a-z _-]*\]|\*\*|<\/?[a-z][^>]*>|```/i, 'AI or template residue'],
  [/\.\s*—|\.\)\s|\.\s+feeling|(?<!\.)\.\.(?!\.)|\s[,;:!?]|,[,.]|\.,|\(\s*\)|[!?]{2,}/i, 'broken punctuation'],
];

/** @returns {string} Why the text cannot be published, with the words that triggered it, or '' when it is fine. */
export function findCopyProblem(text) {
  const clean = String(text ?? '').normalize('NFC');
  for (const [pattern, reason] of BLOCKED_COPY) {
    const hit = clean.match(pattern);
    if (hit) return `${reason} (“${clean.slice(Math.max(0, hit.index - 20), hit.index + hit[0].length + 10).trim()}”)`;
  }
  return '';
}

function assertPublishable(label, text) {
  const problem = findCopyProblem(text);
  if (problem) throw new Error(`${label} contains ${problem}`);
}

/** Two texts that differ only in case or punctuation count as the same text. */
function fingerprint(text) {
  return String(text).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

/** Throws when a text was already used, and otherwise remembers it. */
function claimUnique(used, label, text) {
  const key = fingerprint(text);
  if (used.has(key)) throw new Error(`${label} repeats the text of ${used.get(key)}`);
  used.set(key, label);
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

/**
 * @param {unknown} raw Parsed model output.
 * @param {string[]} [recentHeadlines] Headlines still visible on the site; a new day must not reuse them.
 */
export function validateAndNormalizeHoroscopes(raw, recentHeadlines = []) {
  if (!raw || !Array.isArray(raw.items)) {
    throw new Error('Horoscopes payload missing items[]');
  }
  const map = {};
  const usedHeadlines = new Map(recentHeadlines.map((headline) => [fingerprint(headline), 'an earlier day']));
  const usedTexts = new Map();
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
    assertPublishable(`Horoscope for "${slug}"`, [dailyMood, luckyHour, powerColor, headline, ...overview, love, career, dating].join('\n'));
    claimUnique(usedHeadlines, `The headline for "${slug}"`, headline);
    for (const text of [...overview, love, career, dating]) claimUnique(usedTexts, `A paragraph for "${slug}"`, text);
    map[slug] = { cosmicEnergy, dailyMood, luckyHour, powerColor, headline, overview, love, career, dating };
  }

  const missing = ZODIAC_SLUGS.filter((s) => !map[s]);
  if (missing.length > 0) {
    throw new Error(`Horoscopes missing sign(s): ${missing.join(', ')}`);
  }
  return map;
}

/** @param {unknown} raw Parsed model output. */
export function validateAndNormalizeArchetypes(raw) {
  if (!raw || !Array.isArray(raw.items)) {
    throw new Error('Archetypes payload missing items[]');
  }
  const map = {};
  const usedTexts = new Map();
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

    assertPublishable(
      `Archetype "${slug}"`,
      [theme, guidance, focusNote, affirmation, shadowAlert, actionStep, relationalCue, focusCue, ...journalPrompts].join('\n')
    );
    for (const text of [guidance, focusNote, affirmation]) claimUnique(usedTexts, `A text for "${slug}"`, text);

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

/**
 * @param {unknown} parsed Parsed model output.
 * @param {'weekly' | 'monthly'} cadence
 */
export function validatePeriodReadings(parsed, cadence) {
  if (!Array.isArray(parsed?.items) || parsed.items.length !== ZODIAC_SLUGS.length) {
    throw new Error(`Expected exactly 12 ${cadence} readings`);
  }
  const horoscopes = {};
  const used = new Map();
  for (const item of parsed.items) {
    const slug = item?.slug;
    if (!ZODIAC_SLUGS.includes(slug) || horoscopes[slug] || !isPeriodReading(item)) {
      throw new Error(`Invalid, duplicate or incomplete ${cadence} reading for ${slug}`);
    }
    const { headline, overview, love, career, action } = item;
    const words = countWords([headline, ...overview, love, career, action].join(' '));
    if (words < (cadence === 'monthly' ? 135 : 105)) {
      throw new Error(`The ${cadence} reading for ${slug} is too short (${words} words)`);
    }
    assertPublishable(`The ${cadence} reading for ${slug}`, [headline, ...overview, love, career, action].join('\n'));
    for (const text of [headline, ...overview, love, career]) claimUnique(used, `The ${cadence} reading for ${slug}`, text);
    horoscopes[slug] = { headline, overview, love, career, action };
  }
  return horoscopes;
}
