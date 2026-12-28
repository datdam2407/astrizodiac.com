import dailyLiveRaw from '../data/daily-live.json';
import zodiacSigns from '../data/zodiac-signs.json';
import archetypes from '../data/archetypes.json';
import { getDailyItem } from './dailyRotation';
import { getUtcDateParts, type UtcDateParts } from './dateUtc';
import { getHoroscopePeriods, isPeriodReading, type PeriodReading } from './horoscopePeriods';

export interface LiveHoroscopeEntry {
  cosmicEnergy: number;
  dailyMood: string;
  luckyHour: string;
  powerColor: string;
  headline: string;
  overview: [string, string];
  love: string;
  career: string;
  dating: string;
}

export interface LiveArchetypeEntry {
  theme: string;
  guidance: string;
  focusNote: string;
  affirmation: string;
  shadowAlert: string;
  actionStep: string;
  relationalCue: string;
  focusCue: string;
  journalPrompts: [string, string, string];
}

export interface DailyLivePayload {
  horoscopes: Record<string, LiveHoroscopeEntry>;
  archetypes: Record<string, LiveArchetypeEntry>;
}

type Periods = ReturnType<typeof getHoroscopePeriods>;
interface ForecastBatch {
  source: string;
  generatedAt: string;
  horoscopes: Record<string, PeriodReading>;
}

interface DailyLiveStore {
  dateUtc: string;
  yesterdayDateUtc: string;
  source: string;
  generatedAt: string;
  today: DailyLivePayload | null;
  yesterday: DailyLivePayload | null;
  weekly?: Periods['weekly'] & ForecastBatch;
  monthly?: Periods['monthly'] & ForecastBatch;
}

const dailyLive = dailyLiveRaw as DailyLiveStore;

/** Retain a dated preview or archive rather than relabeling it as a current reading. */
export function getPeriodHoroscope(signSlug: string, cadence: keyof Periods, utc = getUtcDateParts()) {
  const batch = dailyLive[cadence];
  const reading = batch?.horoscopes?.[signSlug];
  if (!batch || !isPeriodReading(reading)) return null;
  const start = new Date(`${batch.startUtc}T00:00:00Z`);
  if (Number.isNaN(start.getTime())) return null;
  const period = getHoroscopePeriods(start)[cadence];
  if (batch.startUtc !== period.startUtc || batch.endUtc !== period.endUtc) return null;
  const status = utc.todayUtc < period.startUtc ? 'Preview' : utc.todayUtc > period.endUtc ? 'Archive' : 'Current';
  return { reading, status, startUtc: period.startUtc, endUtc: period.endUtc };
}

export function cleanFragment(raw: string): string {
  const trimmed = String(raw ?? '').trim().replace(/[.!?]+$/, '');
  if (!trimmed) return '';
  return trimmed.charAt(0).toLowerCase() + trimmed.slice(1);
}

export function cleanSentenceEnd(raw: string): string {
  const trimmed = String(raw ?? '').trim().replace(/\.+$/, '');
  return trimmed;
}

function isValidHoroscope(entry: unknown): entry is LiveHoroscopeEntry {
  if (!entry || typeof entry !== 'object') return false;
  const e = entry as Record<string, unknown>;
  return (
    typeof e.cosmicEnergy === 'number' &&
    typeof e.dailyMood === 'string' &&
    e.dailyMood.trim().length > 0 &&
    typeof e.luckyHour === 'string' &&
    e.luckyHour.trim().length > 0 &&
    typeof e.powerColor === 'string' &&
    e.powerColor.trim().length > 0 &&
    typeof e.headline === 'string' &&
    e.headline.trim().length > 0 &&
    Array.isArray(e.overview) &&
    e.overview.length >= 2 &&
    typeof e.overview[0] === 'string' &&
    e.overview[0].trim().length > 0 &&
    typeof e.overview[1] === 'string' &&
    e.overview[1].trim().length > 0 &&
    typeof e.love === 'string' &&
    e.love.trim().length > 0 &&
    typeof e.career === 'string' &&
    e.career.trim().length > 0 &&
    typeof e.dating === 'string' &&
    e.dating.trim().length > 0
  );
}

function isValidArchetype(entry: unknown): entry is LiveArchetypeEntry {
  if (!entry || typeof entry !== 'object') return false;
  const e = entry as Record<string, unknown>;
  return (
    typeof e.theme === 'string' &&
    e.theme.trim().length > 0 &&
    typeof e.guidance === 'string' &&
    e.guidance.trim().length > 0 &&
    typeof e.focusNote === 'string' &&
    e.focusNote.trim().length > 0 &&
    typeof e.affirmation === 'string' &&
    e.affirmation.trim().length > 0 &&
    typeof e.shadowAlert === 'string' &&
    e.shadowAlert.trim().length > 0 &&
    typeof e.actionStep === 'string' &&
    e.actionStep.trim().length > 0 &&
    typeof e.relationalCue === 'string' &&
    e.relationalCue.trim().length > 0 &&
    typeof e.focusCue === 'string' &&
    e.focusCue.trim().length > 0 &&
    Array.isArray(e.journalPrompts) &&
    e.journalPrompts.length >= 3 &&
    e.journalPrompts.every((p) => typeof p === 'string' && p.trim().length > 0)
  );
}

function fallbackHoroscope(signSlug: string, utcParts: UtcDateParts, dayOffset: 0 | -1): LiveHoroscopeEntry {
  const sign = zodiacSigns.find((s) => s.slug === signSlug) ?? zodiacSigns[0];
  const item = getDailyItem(sign.dailyHoroscopes, `horoscope-${sign.slug}`, utcParts.todayDateObj, dayOffset);
  const strength = cleanFragment(sign.strengths[0] ?? 'clarity');
  const challenge = cleanFragment(sign.challenges[0] ?? 'impatience');
  return {
    cosmicEnergy: item.energyScore,
    dailyMood: item.mood,
    luckyHour: item.luckyHour,
    powerColor: sign.luckyColor,
    headline: item.snippet,
    overview: [
      item.general,
      `As a ${sign.modality} ${sign.element} sign guided by ${sign.rulingPlanet}, your strongest alignment comes from honoring your natural rhythm—lean into ${strength} while staying mindful of ${challenge}.`,
    ],
    love: item.love,
    career: item.career,
    dating: item.dating,
  };
}

function fallbackArchetype(slug: string, utcParts: UtcDateParts, dayOffset: 0 | -1): LiveArchetypeEntry {
  const archetype = archetypes.find((a) => a.slug === slug) ?? archetypes[0];
  const item = getDailyItem(archetype.dailyMessages, `archetype-${archetype.slug}`, utcParts.todayDateObj, dayOffset);
  const cleanTheme = cleanSentenceEnd(item.theme);
  const coreDesireText = cleanFragment(archetype.coreDesire);
  const strategyText = cleanFragment(archetype.strategy);
  const giftText = cleanFragment(archetype.gift);
  const primaryShadowTrait = cleanFragment(archetype.shadowTraits[0] ?? 'burnout');
  const strengthOne = cleanFragment(archetype.strengths[0] ?? 'clarity');
  const strengthTwo = cleanFragment(archetype.strengths[1] ?? 'resilience');

  return {
    theme: cleanTheme,
    guidance: item.guidance,
    focusNote: `Today's theme of ${cleanTheme} invites ${archetype.title} to align its natural strategy—${strategyText}—with grounded self-awareness so your core gift (${giftText}) shines cleanly without burning you out.`,
    affirmation: item.affirmation,
    shadowAlert: item.shadowAlert,
    actionStep: item.actionStep,
    relationalCue: `Notice how your desire (${coreDesireText}) shapes one key conversation today. Pause before reacting to ${primaryShadowTrait}.`,
    focusCue: `Channel ${strengthOne} and ${strengthTwo} into one priority task before noon, letting ${cleanTheme.toLowerCase()} guide your pacing.`,
    journalPrompts: [
      `Where today did I honor my core desire (${coreDesireText}) from a place of genuine calm rather than pressure?`,
      `Did my shadow pattern (${primaryShadowTrait}) surface in any conversation or decision today, and what was it trying to protect?`,
      `What one small boundary or brave choice tomorrow will keep my gift of ${giftText} feeling energized?`,
    ],
  };
}

export function getDailyHoroscope(
  signSlug: string,
  day: 'today' | 'yesterday' = 'today',
  utcParts: UtcDateParts = getUtcDateParts()
): LiveHoroscopeEntry {
  if (day === 'today' && dailyLive.dateUtc === utcParts.todayUtc && dailyLive.today?.horoscopes) {
    const candidate = dailyLive.today.horoscopes[signSlug];
    if (isValidHoroscope(candidate)) return candidate;
  }
  if (day === 'yesterday' && dailyLive.yesterdayDateUtc === utcParts.yesterdayUtc && dailyLive.yesterday?.horoscopes) {
    const candidate = dailyLive.yesterday.horoscopes[signSlug];
    if (isValidHoroscope(candidate)) return candidate;
  }
  return fallbackHoroscope(signSlug, utcParts, day === 'today' ? 0 : -1);
}

export function getDailyArchetype(
  slug: string,
  day: 'today' | 'yesterday' = 'today',
  utcParts: UtcDateParts = getUtcDateParts()
): LiveArchetypeEntry {
  if (day === 'today' && dailyLive.dateUtc === utcParts.todayUtc && dailyLive.today?.archetypes) {
    const candidate = dailyLive.today.archetypes[slug];
    if (isValidArchetype(candidate)) return candidate;
  }
  if (day === 'yesterday' && dailyLive.yesterdayDateUtc === utcParts.yesterdayUtc && dailyLive.yesterday?.archetypes) {
    const candidate = dailyLive.yesterday.archetypes[slug];
    if (isValidArchetype(candidate)) return candidate;
  }
  return fallbackArchetype(slug, utcParts, day === 'today' ? 0 : -1);
}

export function getDailyContentSource(): { dateUtc: string; yesterdayDateUtc: string; source: string } {
  return {
    dateUtc: dailyLive.dateUtc || '',
    yesterdayDateUtc: dailyLive.yesterdayDateUtc || '',
    source: dailyLive.source || 'fallback',
  };
}
