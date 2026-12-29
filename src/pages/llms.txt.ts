import type { APIRoute } from 'astro';
import zodiacSigns from '../data/zodiac-signs.json';
import archetypes from '../data/archetypes.json';
import angelNumbers from '../data/angel-numbers.json';
import { allTarotCards } from '../data/tarot/index';
import { SEO_CONFIG } from '../config/seo';
import { SILO_META, getPublishedSiloEntries, type SiloKey } from '../utils/silos';

export const prerender = true;

export const GET: APIRoute = async () => {
  const base = SEO_CONFIG.siteUrl;
  const siloKeys: SiloKey[] = ['birth-chart', 'relationships', 'compatibility', 'astrology-guides'];
  const siloLines: string[] = [];
  for (const key of siloKeys) {
    const meta = SILO_META[key];
    const entries = await getPublishedSiloEntries(key);
    siloLines.push(`- [${meta.name} Hub](${base}${meta.path}): ${meta.description}`);
    for (const entry of entries) {
      siloLines.push(`  - [${entry.data.title}](${base}/${key}/${entry.id}/): ${entry.data.quickAnswer}`);
    }
  }

  const lines = [
    `# ${SEO_CONFIG.siteName}`,
    '',
    `> ${SEO_CONFIG.brandDescription}`,
    '',
    '## Guides (Birth Chart, Relationships, Compatibility & Astrology)',
    ...siloLines,
    '',
    '## Core Tools & Interactive Readings',
    `- [Homepage](${base}/): Interactive Horoscope widget, Tarot Card of the Day, and 12 Archetypes overview`,
    `- [Birth Chart Calculator](${base}/birth-chart-calculator/): Free astrology chart with wheel, planet positions, house cusps, aspects, and a written reading of all 12 houses`,
    `- [Chiron Calculator](${base}/chiron-calculator/): Find your natal Chiron sign and house and learn how to interpret it`,
    `- [Free Psychological Archetype Quiz](${base}/archetype-quiz/): 10-question Jungian assessment across all 12 archetypes`,
    `- [Daily 3-Card Tarot Reading](${base}/daily-tarot/): Interactive Past, Present, and Future spread using the 78-card 1909 Rider-Waite deck`,
    `- [Yes / No Tarot Oracle](${base}/yes-no-tarot/): Single-card Yes, No, or Maybe tarot draw with full 78-card lookup chart`,
    `- [Tarot Birth Card Calculator](${base}/tarot-birth-card-calculator/): Free Mary K. Greer birth-date calculator revealing your Personality and Soul cards in the 1909 Rider-Waite-Smith deck`,
    `- [Magic 8 Ball Online](${base}/magic-8-ball/): Free 20-face oracle featuring Classic Mode and Love Mode with full 20-answer breakdown`,
    `- [Past Lover Tarot Reading](${base}/past-lover-tarot-reading/): Major Arcana love closure spread`,
    `- [Mysterious Lover Tarot Reading](${base}/mysterious-lover-tarot-reading/): Major Arcana secret admirer spread`,
    `- [Zodiac Love Compatibility Calculator](${base}/love-compatibility/): All 78 unique sign pairs (144 ordered combinations) with 6-dimension chemistry, communication, conflict, and aspect breakdown`,
    `- [Zodiac Friendship Compatibility Calculator](${base}/friendship-compatibility/): Best-friend synastry across all 78 unique sign pairs (144 ordered combinations) with trust, humor, and hangout ideas`,
    `- [Zodiac Work Compatibility Calculator](${base}/work-compatibility/): Workplace and co-founder synergy across all 78 unique sign pairs (144 ordered combinations)`,
    `- [Zodiac Pet Compatibility Calculator](${base}/pet-compatibility/): Ideal pet types, dog & cat breeds, care styles, and pet zodiac sign synastry for all 12 signs`,
    `- [Printable 78-Card Tarot Cheat Sheet](${base}/tarot-cheat-sheet/): Quick-reference table of all 78 Rider-Waite 1909 cards`,
    '',
    '## Daily Horoscopes (12 Zodiac Signs)',
    `- [All Daily Horoscopes](${base}/horoscope/)`,
    ...zodiacSigns.map((s) => `- [${s.name} Daily Horoscope (${s.dateRange})](${base}/horoscope/${s.slug}/)`),
    '',
    '## 2027 Horoscopes & Astrology Calendar',
    `- [2027 Horoscope (All 12 Signs)](${base}/horoscope/2027/)`,
    ...zodiacSigns.map((s) => `- [${s.name} 2027 Horoscope](${base}/horoscope/2027/${s.slug}/)`),
    `- [2027 Astro Calendar](${base}/astrology-calendar-2027/): Dates for lunar phases, eclipses and planetary transits`,
    '',
    '## Zodiac Sign Guides & Astrology Foundations',
    `- [Astrology Basics (For Beginners)](${base}/astrology-basics/): A starting point for reading signs, planets and houses`,
    `- [All 12 Zodiac Signs](${base}/zodiac-sign/)`,
    `- [Planets in Astrology](${base}/planets/)`,
    `- [Four Elements (Fire, Earth, Air, Water)](${base}/elements/)`,
    `- [Modalities (Cardinal, Fixed, Mutable)](${base}/modalities/)`,
    `- [12 Astrological Houses](${base}/houses/)`,
    ...zodiacSigns.map((s) => `- [${s.name} Sign Traits](${base}/zodiac-sign/${s.slug}/): ${s.element} · ${s.modality} · Ruled by ${s.rulingPlanet}`),
    '',
    '## 12 Jungian Psychological Archetypes',
    `- [Complete Archetype Guide](${base}/archetype-guide/)`,
    `- [All 12 Archetypes](${base}/12-archetypes/)`,
    `- [Daily Archetype Guidance](${base}/daily-archetypes/)`,
    ...archetypes.map((a) => `- [${a.title}](${base}/12-archetypes/${a.slug}/): ${a.tagline}`),
    '',
    `## 78-Card 1909 Rider-Waite-Smith Tarot Library (${allTarotCards.length} Cards)`,
    `- [All 78 Tarot Card Meanings](${base}/tarot-card-meanings/)`,
    ...allTarotCards.map(
      (c) =>
        `- [${c.name} (${c.suit})](${base}/tarot-card-meanings/${c.slug}/): Yes/No = ${c.yesNo}; Upright: ${c.keywordsUpright.join(', ')}`
    ),
    '',
    '## Angel Numbers',
    `- [All Angel Number Meanings](${base}/angel-number/)`,
    ...angelNumbers.map((n) => `- [${n.number} Angel Number](${base}/angel-number/${n.number}/): ${n.title}`),
    '',
    '## Trust, Legal & Extended Knowledge',
    `- [About Us](${base}/about/)`,
    `- [Contact Us](${base}/contact/): Official support & editorial contact (${SEO_CONFIG.contactEmail})`,
    `- [Privacy Policy](${base}/privacy-policy/)`,
    `- [Terms & Conditions](${base}/terms-and-conditions/)`,
    `- [Disclaimer](${base}/disclaimer/)`,
    `- [Full Structured Knowledge Summary](${base}/llms-full.txt)`,
    `- [HTML Sitemap](${base}/sitemap/)`,
    `- [XML Sitemap](${base}/sitemap-index.xml)`,
    '',
  ];

  return new Response(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};
