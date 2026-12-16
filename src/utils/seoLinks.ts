/**
 * Cross-Cluster Topic Entity Graph Utility
 * Connects Zodiac Signs, Major Arcana Tarot Cards, Jungian Archetypes, and Compatibility Pairs
 * for automated high-relevance internal linking and Topical Authority.
 */

export const SIGN_TO_TAROT: Record<string, { slug: string; name: string }> = {
  aries: { slug: 'the-emperor', name: 'The Emperor' },
  taurus: { slug: 'the-hierophant', name: 'The Hierophant' },
  gemini: { slug: 'the-lovers', name: 'The Lovers' },
  cancer: { slug: 'the-chariot', name: 'The Chariot' },
  leo: { slug: 'strength', name: 'Strength' },
  virgo: { slug: 'the-hermit', name: 'The Hermit' },
  libra: { slug: 'justice', name: 'Justice' },
  scorpio: { slug: 'death', name: 'Death' },
  sagittarius: { slug: 'temperance', name: 'Temperance' },
  capricorn: { slug: 'the-devil', name: 'The Devil' },
  aquarius: { slug: 'the-star', name: 'The Star' },
  pisces: { slug: 'the-moon', name: 'The Moon' },
};

export const SIGN_TO_ARCHETYPE: Record<string, { slug: string; name: string }> = {
  aries: { slug: 'hero', name: 'The Hero' },
  taurus: { slug: 'lover', name: 'The Lover' },
  gemini: { slug: 'jester', name: 'The Jester' },
  cancer: { slug: 'caregiver', name: 'The Caregiver' },
  leo: { slug: 'creator', name: 'The Creator' },
  virgo: { slug: 'sage', name: 'The Sage' },
  libra: { slug: 'member', name: 'The Member' },
  scorpio: { slug: 'magician', name: 'The Magician' },
  sagittarius: { slug: 'explorer', name: 'The Explorer' },
  capricorn: { slug: 'ruler', name: 'The Ruler' },
  aquarius: { slug: 'outlaw', name: 'The Outlaw' },
  pisces: { slug: 'innocent', name: 'The Innocent' },
};

export const ARCHETYPE_TO_TAROT: Record<string, { slug: string; name: string }> = {
  caregiver: { slug: 'the-empress', name: 'The Empress' },
  creator: { slug: 'the-magician', name: 'The Magician' },
  explorer: { slug: 'the-fool', name: 'The Fool' },
  hero: { slug: 'the-chariot', name: 'The Chariot' },
  innocent: { slug: 'the-sun', name: 'The Sun' },
  jester: { slug: 'wheel-of-fortune', name: 'Wheel of Fortune' },
  lover: { slug: 'the-lovers', name: 'The Lovers' },
  magician: { slug: 'the-high-priestess', name: 'The High Priestess' },
  member: { slug: 'temperance', name: 'Temperance' },
  outlaw: { slug: 'the-tower', name: 'The Tower' },
  ruler: { slug: 'the-emperor', name: 'The Emperor' },
  sage: { slug: 'the-hermit', name: 'The Hermit' },
};

export const ELEMENT_TO_SUIT: Record<string, { suit: string; key: string }> = {
  Fire: { suit: 'Wands', key: 'wands' },
  Water: { suit: 'Cups', key: 'cups' },
  Air: { suit: 'Swords', key: 'swords' },
  Earth: { suit: 'Pentacles', key: 'pentacles' },
};

const SIGN_ORDER = [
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

/**
 * Produces a deterministic canonical pair slug for any 2 zodiac signs
 * (e.g., ('leo', 'aries') -> 'aries-and-leo') so there are exactly 78 unique URLs with zero duplicates.
 */
export function getCanonicalPairSlug(slug1: string, slug2: string): string {
  const i1 = SIGN_ORDER.indexOf(slug1.toLowerCase());
  const i2 = SIGN_ORDER.indexOf(slug2.toLowerCase());
  if (i1 <= i2) return `${slug1.toLowerCase()}-and-${slug2.toLowerCase()}`;
  return `${slug2.toLowerCase()}-and-${slug1.toLowerCase()}`;
}

/**
 * Extracts matching zodiac sign slug from a Tarot card's astrology correspondence string.
 */
export function findSignInAstrology(astrology: string): string | null {
  const lower = astrology.toLowerCase();
  return SIGN_ORDER.find((s) => lower.includes(s)) ?? null;
}
