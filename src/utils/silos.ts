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
    eyebrow: 'Natal Astrology',
    title: 'Birth Chart Guides: Planets, Houses & Aspects',
    description:
      'Learn how to read your natal birth chart step by step—from your Sun, Moon, and Rising signs to houses, aspects, and planetary placements.',
    intro:
      'Your birth chart is a map of the sky at the moment and place you were born. These guides show you how to read it one layer at a time.',
  },
  relationships: {
    key: 'relationships',
    name: 'Relationship Astrology',
    path: '/relationships/',
    eyebrow: 'Love & Synastry',
    title: 'Relationship Astrology: Venus, Mars & Love',
    description:
      'Understand how Venus, Mars, Moon signs, and synastry aspects shape romantic attraction, attachment styles, communication, and lasting love.',
    intro:
      'Look past Sun signs. These guides cover attraction, feeling safe with someone, making up after a fight, and staying together.',
  },
  compatibility: {
    key: 'compatibility',
    name: 'Compatibility Guides',
    path: '/compatibility/',
    eyebrow: 'Zodiac Compatibility',
    title: 'Zodiac Compatibility Guides: Love & Friends',
    description:
      'In-depth zodiac compatibility guides covering Fire, Earth, Air, and Water dynamics, synastry chemistry, friendship matches, and long-term harmony.',
    intro:
      'Why do some signs click right away while others take work? Start with the guides here, then open the reading for your own pair.',
  },
  'astrology-guides': {
    key: 'astrology-guides',
    name: 'Astrology Guides',
    path: '/astrology-guides/',
    eyebrow: 'Astrology Library',
    title: 'Astrology Guides: Foundations & Transits',
    description:
      'Practical astrology guides covering the Big Three, retrogrades, moon phases, transits, and everyday self-reflection tools for modern readers.',
    intro:
      'Plain explanations of signs, planets, retrogrades, and the 2027 sky. Every guide opens with a short answer, so you can stop there or keep reading.',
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

  // Fill the remaining slots with guides from the other hubs so the related grid always has three cards.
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
