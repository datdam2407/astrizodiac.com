import type { APIRoute } from 'astro';
import zodiacSigns from '../data/zodiac-signs.json';
import archetypes from '../data/archetypes.json';
import angelNumbers from '../data/angel-numbers.json';
import { allTarotCards } from '../data/tarot/index';
import { SEO_CONFIG } from '../config/seo';

export const prerender = true;

export const GET: APIRoute = () => {
  const base = SEO_CONFIG.siteUrl;
  const sections: string[] = [
    `# ${SEO_CONFIG.siteName} — Structured Knowledge Reference`,
    '',
    `Source: ${base}/`,
    `Description: ${SEO_CONFIG.brandDescription}`,
    '',
    '---',
    '## Astrology Tools & Guides',
    `- Astrology Basics (For Beginners): ${base}/astrology-basics/\n- Birth Chart Calculator: ${base}/birth-chart-calculator/\n- Chiron Calculator: ${base}/chiron-calculator/\n- 2027 Astro Calendar: ${base}/astrology-calendar-2027/\n- 2027 Horoscope (All 12 Signs): ${base}/horoscope/2027/`,
    '## 12 Zodiac Signs Quick Reference',
    ...zodiacSigns.map(
      (s) =>
        `### ${s.name} (${s.dateRange})\n- URL: ${base}/zodiac-sign/${s.slug}/\n- Daily Horoscope: ${base}/horoscope/${s.slug}/\n- 2027 Horoscope: ${base}/horoscope/2027/${s.slug}/\n- Element: ${s.element} | Modality: ${s.modality} | Ruling Planet: ${s.rulingPlanet} | House: ${s.house}\n- Strengths: ${s.strengths.join(', ')}\n- Best Matches: ${s.compatibleSigns.join(', ')}\n- Summary: ${s.summary}`
    ),
    '',
    '---',
    '## 12 Jungian Psychological Archetypes Reference',
    ...archetypes.map(
      (a) =>
        `### ${a.title} (${a.group})\n- URL: ${base}/12-archetypes/${a.slug}/\n- Motto: "${a.motto}"\n- Core Desire: ${a.coreDesire}\n- Gift: ${a.gift}\n- Shadow: ${a.shadow}\n- Summary: ${a.description}`
    ),
    '',
    '---',
    '## Complete 78-Card Rider-Waite-Smith (1909) Tarot Reference',
    ...allTarotCards.map(
      (c) =>
        `### ${c.name} (${c.suit} · ${c.element})\n- URL: ${base}/tarot-card-meanings/${c.slug}/\n- Yes/No Value: ${c.yesNo} — ${c.yesNoExplanation}\n- Upright Keywords: ${c.keywordsUpright.join(', ')}\n- Reversed Keywords: ${c.keywordsReversed.join(', ')}\n- Overview: ${c.overview[0]}\n- Key Advice: ${c.advice}`
    ),
    '',
    '---',
    '## Angel Numbers Quick Reference',
    ...angelNumbers.map(
      (n) =>
        `### Angel Number ${n.number} — ${n.title}\n- URL: ${base}/angel-number/${n.number}/\n- Numerology Root: ${n.numerologyRoot}\n- Keywords: ${n.keywords.join(', ')}\n- Meaning: ${n.summary}`
    ),
    '',
  ];

  return new Response(sections.join('\n\n'), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};
