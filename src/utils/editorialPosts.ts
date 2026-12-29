import { getCollection } from 'astro:content';
import type { SiloKey } from './silos';

export type BlogCategoryId =
  | 'all'
  | 'year-2027'
  | 'moon-eclipses'
  | 'transits-retrogrades'
  | 'birth-chart'
  | 'relationships-compatibility'
  | 'astrology-basics'
  | 'tarot-archetypes';

export interface BlogCategoryDef {
  id: BlogCategoryId;
  label: string;
  shortLabel: string;
  description: string;
}

export const BLOG_CATEGORIES: BlogCategoryDef[] = [
  {
    id: 'all',
    label: 'All Articles',
    shortLabel: 'All',
    description: 'Every published editorial guide across horoscopes, transits, birth charts, love, and tarot.',
  },
  {
    id: 'year-2027',
    label: 'Year 2027',
    shortLabel: 'Year 2027',
    description: '2027 forecasts, eclipse calendars, Chinese Fire Goat year, and major planetary shifts.',
  },
  {
    id: 'moon-eclipses',
    label: 'Moon & Eclipses',
    shortLabel: 'Moon & Eclipses',
    description: 'Full Moons, New Moons, Supermoons, Black Moons, and Solar/Lunar Eclipse guides in UTC & US ET.',
  },
  {
    id: 'transits-retrogrades',
    label: 'Transits & Retrogrades',
    shortLabel: 'Transits & Retrogrades',
    description: 'Mercury and Mars retrogrades, outer-planet ingresses, and yearly sky milestones.',
  },
  {
    id: 'birth-chart',
    label: 'Birth Chart',
    shortLabel: 'Birth Chart',
    description: 'Step-by-step natal chart reading, houses, Rising signs, and Chiron Wounded Healer guides.',
  },
  {
    id: 'relationships-compatibility',
    label: 'Relationships & Compatibility',
    shortLabel: 'Relationships',
    description: 'Venus, Mars, Moon synastry, zodiac elements, and practical love guidance.',
  },
  {
    id: 'astrology-basics',
    label: 'Astrology Basics',
    shortLabel: 'Astrology Basics',
    description: 'Clear beginner foundations covering horoscopes, zodiac signs, Big Three, and retrogrades.',
  },
  {
    id: 'tarot-archetypes',
    label: 'Tarot & Archetypes',
    shortLabel: 'Tarot & Archetypes',
    description: 'Rider-Waite tarot interpretations, shadow work, and Jungian psychological archetypes.',
  },
];

export type CoverMotif =
  | 'eclipse'
  | 'moon'
  | 'transit'
  | 'chart'
  | 'chiron'
  | 'love'
  | 'tarot'
  | 'fire-goat'
  | 'basics';

export interface EditorialPost {
  id: string;
  silo: SiloKey;
  href: string;
  title: string;
  description: string;
  author: string;
  siloCategory: string;
  primaryCategory: BlogCategoryId;
  primaryCategoryLabel: string;
  categories: BlogCategoryId[];
  readTime: string;
  pubDate: Date;
  updatedDate: Date;
  pubIso: string;
  updatedIso: string;
  isUpdated: boolean;
  displayDateLabel: string;
  isNew: boolean;
  is2027: boolean;
  tags: string[];
  image?: string;
  coverMotif: CoverMotif;
  searchIndex: string;
}

const SILO_KEYS: SiloKey[] = ['astrology-guides', 'birth-chart', 'relationships', 'compatibility'];

function formatShortDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function estimateReadTime(body?: string, explicit?: string): string {
  if (explicit && explicit.trim()) return explicit.trim();
  const words = (body ?? '').trim().split(/\s+/).filter(Boolean).length;
  const mins = Math.max(4, Math.round(words / 210));
  return `${mins} min read`;
}

function detectCategories(
  silo: SiloKey,
  id: string,
  title: string,
  tags: string[],
  year?: number
): { categories: BlogCategoryId[]; primaryCategory: BlogCategoryId; is2027: boolean; coverMotif: CoverMotif } {
  const haystack = `${silo} ${id} ${title} ${tags.join(' ')}`.toLowerCase();
  const is2027 = year === 2027 || /\b2027\b/.test(haystack);

  const cats = new Set<BlogCategoryId>();
  if (is2027) cats.add('year-2027');

  const isMoonEclipse = /\b(full moon|new moon|supermoon|black moon|eclipse|lunar|wolf moon)\b/.test(haystack);
  const isTransitRetro = /\b(retrograde|transit|jupiter|saturn|mars retrograde|fire goat|chinese zodiac)\b/.test(haystack);
  const isBirthChart =
    silo === 'birth-chart' || /\b(birth chart|natal|rising sign|chiron|big three|house in)\b/.test(haystack);
  const isRelCompat =
    silo === 'relationships' ||
    silo === 'compatibility' ||
    /\b(compatibility|venus|mars in relationships|apologize|synastry)\b/.test(haystack);
  const isBasics =
    /\b(what is|beginner|basics|big three|how to read your birth chart|elements compatibility)\b/.test(haystack);
  const isTarotArch = /\b(tarot|the tower|archetype|jung)\b/.test(haystack);

  if (isMoonEclipse) cats.add('moon-eclipses');
  if (isTransitRetro) cats.add('transits-retrogrades');
  if (isBirthChart) cats.add('birth-chart');
  if (isRelCompat) cats.add('relationships-compatibility');
  if (isBasics) cats.add('astrology-basics');
  if (isTarotArch) cats.add('tarot-archetypes');

  // Primary category for visual badge on card
  let primaryCategory: BlogCategoryId = 'astrology-basics';
  if (isMoonEclipse) primaryCategory = 'moon-eclipses';
  else if (isTarotArch) primaryCategory = 'tarot-archetypes';
  else if (silo === 'birth-chart' || /\bchiron\b/.test(haystack)) primaryCategory = 'birth-chart';
  else if (isRelCompat) primaryCategory = 'relationships-compatibility';
  else if (isTransitRetro) primaryCategory = 'transits-retrogrades';
  else if (is2027) primaryCategory = 'year-2027';

  // Ensure primary category is always included
  cats.add(primaryCategory);

  // Bespoke editorial cover motif when frontmatter image is omitted
  let coverMotif: CoverMotif = 'basics';
  if (/\bfire goat|chinese zodiac\b/.test(haystack)) coverMotif = 'fire-goat';
  else if (/\beclipse\b/.test(haystack)) coverMotif = 'eclipse';
  else if (isMoonEclipse) coverMotif = 'moon';
  else if (/\bchiron\b/.test(haystack)) coverMotif = 'chiron';
  else if (isTarotArch) coverMotif = 'tarot';
  else if (isRelCompat) coverMotif = 'love';
  else if (silo === 'birth-chart' || /\bhouse\b/.test(haystack)) coverMotif = 'chart';
  else if (isTransitRetro) coverMotif = 'transit';

  return {
    categories: Array.from(cats),
    primaryCategory,
    is2027,
    coverMotif,
  };
}

const CATEGORY_LABEL_MAP = new Map(BLOG_CATEGORIES.map((c) => [c.id, c.shortLabel]));

/**
 * Aggregates every published article (draft !== true) across all Astro Content Collections,
 * sorted newest first by updatedDate ?? pubDate, preserving each article's canonical silo URL.
 */
export async function getAllPublishedPosts(): Promise<EditorialPost[]> {
  const allBatches = await Promise.all(
    SILO_KEYS.map(async (silo) => {
      const entries = await getCollection(silo, ({ data }) => !data.draft);
      return entries.map((entry) => ({ silo, entry }));
    })
  );

  const flat = allBatches.flat();
  const nowMs = Date.now();
  const FOURTEEN_DAYS_MS = 14 * 24 * 60 * 60 * 1000;

  const posts: EditorialPost[] = flat.map(({ silo, entry }) => {
    const pubDate = entry.data.pubDate;
    const updatedDate = entry.data.updatedDate ?? pubDate;
    const pubDay = pubDate.toISOString().slice(0, 10);
    const modDay = updatedDate.toISOString().slice(0, 10);
    const isUpdated = modDay > pubDay;
    const displayDateLabel = isUpdated
      ? `Updated ${formatShortDate(updatedDate)}`
      : `Published ${formatShortDate(pubDate)}`;

    const { categories, primaryCategory, is2027, coverMotif } = detectCategories(
      silo,
      entry.id,
      entry.data.title,
      entry.data.tags ?? [],
      entry.data.year
    );

    const ageMs = nowMs - updatedDate.valueOf();
    const isNew = ageMs <= FOURTEEN_DAYS_MS && ageMs >= -86_400_000;

    return {
      id: entry.id,
      silo,
      href: `/${silo}/${entry.id}/`,
      title: entry.data.title,
      description: entry.data.description,
      author: entry.data.author ?? 'AstriZodiac Editorial Team',
      siloCategory: entry.data.category,
      primaryCategory,
      primaryCategoryLabel: CATEGORY_LABEL_MAP.get(primaryCategory) ?? entry.data.category,
      categories,
      readTime: estimateReadTime(entry.body, entry.data.readTime),
      pubDate,
      updatedDate,
      pubIso: pubDate.toISOString(),
      updatedIso: updatedDate.toISOString(),
      isUpdated,
      displayDateLabel,
      isNew,
      is2027,
      tags: entry.data.tags ?? [],
      image: entry.data.image,
      coverMotif,
      searchIndex: [
        entry.data.title,
        entry.data.description,
        entry.data.category,
        ...(entry.data.tags ?? []),
        silo.replace('-', ' '),
        is2027 ? '2027 year 2027' : '',
      ]
        .join(' ')
        .toLowerCase(),
    };
  });

  return posts.sort((a, b) => {
    const diff = b.updatedDate.valueOf() - a.updatedDate.valueOf();
    if (diff !== 0) return diff;
    return a.title.localeCompare(b.title);
  });
}

/**
 * Returns every published 2027 article automatically (including future drafts once set to draft: false).
 */
export async function get2027Posts(): Promise<EditorialPost[]> {
  const all = await getAllPublishedPosts();
  return all.filter((post) => post.is2027);
}

/**
 * Returns active sidebar categories with real article counts (only categories with >= 1 article).
 */
export function getActiveBlogCategories(posts: EditorialPost[]): Array<BlogCategoryDef & { count: number }> {
  return BLOG_CATEGORIES.map((cat) => ({
    ...cat,
    count: cat.id === 'all' ? posts.length : posts.filter((p) => p.categories.includes(cat.id)).length,
  })).filter((cat) => cat.id === 'all' || cat.count > 0);
}
