import { getCollection } from 'astro:content';
import type { RelatedGuideItem } from '../layouts/ArticleLayout.astro';

export type SiloKey = 'birth-chart' | 'relationships' | 'compatibility' | 'astrology-guides';

export interface SiloMeta {
  key: SiloKey;
  name: string;
  path: string;
  eyebrow: string;
  title: string;
  description: string;
  intro: string;
}

export const SILO_META: Record<SiloKey, SiloMeta> = {
  'birth-chart': {
    key: 'birth-chart',
    name: 'Birth Chart Guides',
    path: '/birth-chart/',
    eyebrow: 'Natal Astrology Silo',
    title: 'Birth Chart Guides: Planets, Houses & Aspects',
    description:
      'Learn how to read your natal birth chart step by step—from your Sun, Moon, and Rising signs to houses, aspects, and planetary placements.',
    intro:
      'Your natal chart is a snapshot of the sky at the exact moment you were born. Explore clear, beginner-friendly US English guides that break down every layer of your chart.',
  },
  relationships: {
    key: 'relationships',
    name: 'Relationship Astrology',
    path: '/relationships/',
    eyebrow: 'Love & Synastry Silo',
    title: 'Relationship Astrology: Venus, Mars & Love Patterns',
    description:
      'Understand how Venus, Mars, Moon signs, and synastry aspects shape romantic attraction, attachment styles, communication, and lasting love.',
    intro:
      'Go deeper than sun-sign stereotypes. Discover how planetary placements influence emotional safety, attraction, conflict repair, and long-term relationship growth.',
  },
  compatibility: {
    key: 'compatibility',
    name: 'Compatibility Guides',
    path: '/compatibility/',
    eyebrow: 'Zodiac Compatibility Silo',
    title: 'Zodiac Compatibility Guides: Love, Friends & Work',
    description:
      'In-depth zodiac compatibility guides covering Fire, Earth, Air, and Water dynamics, synastry chemistry, friendship matches, and long-term harmony.',
    intro:
      'Pair our interactive compatibility calculators with deep editorial guides on why certain signs click instantly—and how contrasting signs build lasting balance.',
  },
  'astrology-guides': {
    key: 'astrology-guides',
    name: 'Astrology Guides',
    path: '/astrology-guides/',
    eyebrow: 'Core Astrology Library',
    title: 'Astrology Guides: Foundations, Transits & Timing',
    description:
      'Practical astrology guides covering the Big Three, retrogrades, moon phases, transits, and everyday self-reflection tools for modern readers.',
    intro:
      'Build real astrological fluency without dense textbook jargon. Each guide gives you a clear takeaway, practical examples, and next steps to explore your chart.',
  },
};

export async function getPublishedSiloEntries(silo: SiloKey) {
  const entries = await getCollection(silo, ({ data }) => !data.draft);
  return entries.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
}

export async function getRelatedGuides(
  currentSilo: SiloKey,
  currentId: string,
  limit = 3
): Promise<RelatedGuideItem[]> {
  const sameSilo = (await getPublishedSiloEntries(currentSilo))
    .filter((entry) => entry.id !== currentId)
    .map((entry) => ({
      title: entry.data.title,
      description: entry.data.description,
      href: `/${currentSilo}/${entry.id}/`,
      category: entry.data.category,
      readTime: entry.data.readTime,
    }));

  if (sameSilo.length >= limit) {
    return sameSilo.slice(0, limit);
  }

  // Fill remaining slots with published guides from peer silos so 3-card retention grid always stays full
  const otherSilos = (Object.keys(SILO_META) as SiloKey[]).filter((k) => k !== currentSilo);
  const crossSilo: RelatedGuideItem[] = [];

  for (const silo of otherSilos) {
    const entries = await getPublishedSiloEntries(silo);
    for (const entry of entries) {
      crossSilo.push({
        title: entry.data.title,
        description: entry.data.description,
        href: `/${silo}/${entry.id}/`,
        category: entry.data.category,
        readTime: entry.data.readTime,
      });
    }
  }

  return [...sameSilo, ...crossSilo].slice(0, limit);
}
