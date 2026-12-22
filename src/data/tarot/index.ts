import majorArcanaJson from './major-arcana.json';
import wandsJson from './wands.json';
import cupsJson from './cups.json';
import swordsJson from './swords.json';
import pentaclesJson from './pentacles.json';

export type TarotSuit = 'Major Arcana' | 'Wands' | 'Cups' | 'Swords' | 'Pentacles';
export type TarotArcana = 'Major' | 'Minor';
export type YesNoValue = 'Yes' | 'No' | 'Maybe';

export interface TarotCard {
  slug: string;
  name: string;
  suit: TarotSuit;
  arcana: TarotArcana;
  number: string;
  element: 'Fire' | 'Water' | 'Air' | 'Earth';
  astrology: string;
  readTime: string;
  yesNo: YesNoValue;
  yesNoExplanation: string;
  keywordsUpright: string[];
  keywordsReversed: string[];
  advice: string;
  overview: string[];
  loveUpright: string[];
  loveReversed: string[];
  wealthUpright: string[];
  wealthReversed: string[];
}

export interface TarotSuitMeta {
  suit: TarotSuit;
  key: string;
  count: number;
  element: string;
  description: string;
}

export interface TarotToolCard {
  slug: string;
  name: string;
  suit: TarotSuit;
  arcana: TarotArcana;
  number: string;
  element: 'Fire' | 'Water' | 'Air' | 'Earth';
  astrology: string;
  yesNo: YesNoValue;
  yesNoExplanation: string;
  keywordsUpright: string[];
  keywordsReversed: string[];
  advice: string;
  summary: string;
  uprightLead: string;
  reversedLead: string;
  loveUprightLead: string;
  loveReversedLead: string;
  wealthUprightLead: string;
  wealthReversedLead: string;
}

const majorArcana = majorArcanaJson as TarotCard[];
const wands = wandsJson as TarotCard[];
const cups = cupsJson as TarotCard[];
const swords = swordsJson as TarotCard[];
const pentacles = pentaclesJson as TarotCard[];

export const allTarotCards: TarotCard[] = [
  ...majorArcana,
  ...wands,
  ...cups,
  ...swords,
  ...pentacles,
];

export const majorArcanaCards: TarotCard[] = majorArcana;

export const tarotBySuit: Record<TarotSuit, TarotCard[]> = {
  'Major Arcana': majorArcana,
  Wands: wands,
  Cups: cups,
  Swords: swords,
  Pentacles: pentacles,
};

export const SUIT_META: TarotSuitMeta[] = [
  {
    suit: 'Major Arcana',
    key: 'major-arcana',
    count: majorArcana.length,
    element: 'Archetypal Milestones',
    description:
      'The 22 spiritual archetypes tracing the Fool’s transformative journey from pure potential to wholeness.',
  },
  {
    suit: 'Wands',
    key: 'wands',
    count: wands.length,
    element: 'Fire',
    description:
      'Cards of creative inspiration, ambition, passion, enterprise, and courageous personal momentum.',
  },
  {
    suit: 'Cups',
    key: 'cups',
    count: cups.length,
    element: 'Water',
    description:
      'Cards of emotional depth, romance, intuition, community bonds, empathy, and healing.',
  },
  {
    suit: 'Swords',
    key: 'swords',
    count: swords.length,
    element: 'Air',
    description:
      'Cards of intellect, communication, decisive truth, boundaries, conflict, and mental clarity.',
  },
  {
    suit: 'Pentacles',
    key: 'pentacles',
    count: pentacles.length,
    element: 'Earth',
    description:
      'Cards of material stability, craftsmanship, career mastery, wealth stewardship, and home roots.',
  },
];

export function getCardBySlug(slug: string): TarotCard | undefined {
  return allTarotCards.find((card) => card.slug === slug);
}

function toToolCard(card: TarotCard): TarotToolCard {
  return {
    slug: card.slug,
    name: card.name,
    suit: card.suit,
    arcana: card.arcana,
    number: card.number,
    element: card.element,
    astrology: card.astrology,
    yesNo: card.yesNo,
    yesNoExplanation: card.yesNoExplanation,
    keywordsUpright: card.keywordsUpright,
    keywordsReversed: card.keywordsReversed,
    advice: card.advice,
    summary: card.overview[0],
    uprightLead: card.overview[2] || card.overview[0],
    reversedLead: `Reversed (${card.keywordsReversed.slice(0, 3).join(', ')}): pause and look inward for delays, tension, or overcorrection around ${card.name}'s themes. ${card.advice}`,
    loveUprightLead: card.loveUpright[0],
    loveReversedLead: card.loveReversed[0],
    wealthUprightLead: card.wealthUpright[0],
    wealthReversedLead: card.wealthReversed[0],
  };
}

export const tarotToolCards: TarotToolCard[] = allTarotCards.map(toToolCard);
export const majorArcanaToolCards: TarotToolCard[] = majorArcana.map(toToolCard);
