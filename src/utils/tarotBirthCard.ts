export interface BirthCardPairRow {
  code: string;
  personalityNumber: string;
  personalitySlug: string;
  personalityName: string;
  soulNumber: string;
  soulSlug: string;
  soulName: string;
  thirdNumber?: string;
  thirdSlug?: string;
  thirdName?: string;
  coreTheme: string;
}

export interface BirthCardCalcResult {
  month: number;
  day: number;
  year: number;
  century: number;
  yearTwoDigit: number;
  initialSum: number;
  steps: string[];
  reducedNumber: number;
  pairCode: string;
  mode: 'triple' | 'pair' | 'single-with-companion';
  cards: {
    role: string;
    numeral: string;
    slug: string;
    name: string;
  }[];
}

export const RWS_MAJOR_BY_NUM: Record<number, { numeral: string; slug: string; name: string }> = {
  0: { numeral: '0', slug: 'the-fool', name: 'The Fool' },
  1: { numeral: 'I', slug: 'the-magician', name: 'The Magician' },
  2: { numeral: 'II', slug: 'the-high-priestess', name: 'The High Priestess' },
  3: { numeral: 'III', slug: 'the-empress', name: 'The Empress' },
  4: { numeral: 'IV', slug: 'the-emperor', name: 'The Emperor' },
  5: { numeral: 'V', slug: 'the-hierophant', name: 'The Hierophant' },
  6: { numeral: 'VI', slug: 'the-lovers', name: 'The Lovers' },
  7: { numeral: 'VII', slug: 'the-chariot', name: 'The Chariot' },
  8: { numeral: 'VIII', slug: 'strength', name: 'Strength' },
  9: { numeral: 'IX', slug: 'the-hermit', name: 'The Hermit' },
  10: { numeral: 'X', slug: 'wheel-of-fortune', name: 'Wheel of Fortune' },
  11: { numeral: 'XI', slug: 'justice', name: 'Justice' },
  12: { numeral: 'XII', slug: 'the-hanged-man', name: 'The Hanged Man' },
  13: { numeral: 'XIII', slug: 'death', name: 'Death' },
  14: { numeral: 'XIV', slug: 'temperance', name: 'Temperance' },
  15: { numeral: 'XV', slug: 'the-devil', name: 'The Devil' },
  16: { numeral: 'XVI', slug: 'the-tower', name: 'The Tower' },
  17: { numeral: 'XVII', slug: 'the-star', name: 'The Star' },
  18: { numeral: 'XVIII', slug: 'the-moon', name: 'The Moon' },
  19: { numeral: 'XIX', slug: 'the-sun', name: 'The Sun' },
  20: { numeral: 'XX', slug: 'judgement', name: 'Judgement' },
  21: { numeral: 'XXI', slug: 'the-world', name: 'The World' },
  22: { numeral: '0 / XXII', slug: 'the-fool', name: 'The Fool' },
};

export const BIRTH_CARD_PAIR_TABLE: BirthCardPairRow[] = [
  {
    code: '19 / 10 / 1',
    personalityNumber: 'XIX (19)',
    personalitySlug: 'the-sun',
    personalityName: 'The Sun',
    soulNumber: 'X (10) & I (1)',
    soulSlug: 'wheel-of-fortune',
    soulName: 'Wheel of Fortune',
    thirdNumber: 'I (1)',
    thirdSlug: 'the-magician',
    thirdName: 'The Magician',
    coreTheme: 'Radiant vitality, turning-point timing, and conscious creative manifestation',
  },
  {
    code: '22 / 4',
    personalityNumber: '0 / XXII',
    personalitySlug: 'the-fool',
    personalityName: 'The Fool',
    soulNumber: 'IV (4)',
    soulSlug: 'the-emperor',
    soulName: 'The Emperor',
    coreTheme: 'Fearless originality anchored by real-world structure and steady leadership',
  },
  {
    code: '21 / 3',
    personalityNumber: 'XXI (21)',
    personalitySlug: 'the-world',
    personalityName: 'The World',
    soulNumber: 'III (3)',
    soulSlug: 'the-empress',
    soulName: 'The Empress',
    coreTheme: 'Wholeness, creative abundance, completion, and sensual stewardship',
  },
  {
    code: '20 / 2',
    personalityNumber: 'XX (20)',
    personalitySlug: 'judgement',
    personalityName: 'Judgement',
    soulNumber: 'II (2)',
    soulSlug: 'the-high-priestess',
    soulName: 'The High Priestess',
    coreTheme: 'Awakening, inner calling, deep discernment, and intuitive truth',
  },
  {
    code: '18 / 9',
    personalityNumber: 'XVIII (18)',
    personalitySlug: 'the-moon',
    personalityName: 'The Moon',
    soulNumber: 'IX (9)',
    soulSlug: 'the-hermit',
    soulName: 'The Hermit',
    coreTheme: 'Imaginative depth, dream wisdom, solitude, and quiet inner guidance',
  },
  {
    code: '17 / 8',
    personalityNumber: 'XVII (17)',
    personalitySlug: 'the-star',
    personalityName: 'The Star',
    soulNumber: 'VIII (8)',
    soulSlug: 'strength',
    soulName: 'Strength',
    coreTheme: 'Renewed hope, gentle courage, authentic radiance, and compassionate resilience',
  },
  {
    code: '16 / 7',
    personalityNumber: 'XVI (16)',
    personalitySlug: 'the-tower',
    personalityName: 'The Tower',
    soulNumber: 'VII (7)',
    soulSlug: 'the-chariot',
    soulName: 'The Chariot',
    coreTheme: 'Breakthrough honesty, courageous willpower, and steering through disruption',
  },
  {
    code: '15 / 6',
    personalityNumber: 'XV (15)',
    personalitySlug: 'the-devil',
    personalityName: 'The Devil',
    soulNumber: 'VI (6)',
    soulSlug: 'the-lovers',
    soulName: 'The Lovers',
    coreTheme: 'Radical self-honesty, desire, values-driven choice, and emotional freedom',
  },
  {
    code: '14 / 5',
    personalityNumber: 'XIV (14)',
    personalitySlug: 'temperance',
    personalityName: 'Temperance',
    soulNumber: 'V (5)',
    soulSlug: 'the-hierophant',
    soulName: 'The Hierophant',
    coreTheme: 'Balanced alchemy, ethical mentorship, patience, and living wisdom',
  },
  {
    code: '13 / 4',
    personalityNumber: 'XIII (13)',
    personalitySlug: 'death',
    personalityName: 'Death',
    soulNumber: 'IV (4)',
    soulSlug: 'the-emperor',
    soulName: 'The Emperor',
    coreTheme: 'Clean endings, strategic renewal, and rebuilding enduring foundations',
  },
  {
    code: '12 / 3',
    personalityNumber: 'XII (12)',
    personalitySlug: 'the-hanged-man',
    personalityName: 'The Hanged Man',
    soulNumber: 'III (3)',
    soulSlug: 'the-empress',
    soulName: 'The Empress',
    coreTheme: 'Fresh perspective, creative surrender, empathy, and organic growth',
  },
  {
    code: '11 / 2',
    personalityNumber: 'XI (11)',
    personalitySlug: 'justice',
    personalityName: 'Justice',
    soulNumber: 'II (2)',
    soulSlug: 'the-high-priestess',
    soulName: 'The High Priestess',
    coreTheme: 'Ethical clarity, balanced judgment, integrity, and quiet intuitive knowing',
  },
  {
    code: '10 / 1',
    personalityNumber: 'X (10)',
    personalitySlug: 'wheel-of-fortune',
    personalityName: 'Wheel of Fortune',
    soulNumber: 'I (1)',
    soulSlug: 'the-magician',
    soulName: 'The Magician',
    coreTheme: 'Adaptability, serendipitous timing, skill mastery, and resourceful agency',
  },
];

/**
 * Computes Tarot Birth Cards using Mary K. Greer's MM + DD + CC + YY method
 * mapped onto the 1909 Rider-Waite-Smith Major Arcana (VIII = Strength, XI = Justice).
 */
export function calculateTarotBirthCards(month: number, day: number, year: number): BirthCardCalcResult {
  const century = Math.floor(year / 100);
  const yearTwoDigit = year % 100;
  const initialSum = month + day + century + yearTwoDigit;
  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  const yy = String(yearTwoDigit).padStart(2, '0');

  const steps: string[] = [
    `Step 1: Add Month + Day + Century + Year -> ${mm} + ${dd} + ${century} + ${yy} = ${initialSum}`,
  ];

  let reduced = initialSum;
  if (reduced >= 100) {
    const ab = Math.floor(reduced / 10);
    const c = reduced % 10;
    reduced = ab + c;
    steps.push(`Step 2: Split 3-digit sum (${initialSum}) into ${ab} + ${c} = ${reduced}`);
  }

  while (reduced > 22) {
    const digits = String(reduced).split('').map(Number);
    const next = digits.reduce((a, b) => a + b, 0);
    steps.push(`Step ${steps.length + 1}: Reduce ${reduced} (> 22) -> ${digits.join(' + ')} = ${next}`);
    reduced = next;
  }

  if (reduced === 19) {
    steps.push('Step Final: 19 reduces to 1 + 9 = 10, and 1 + 0 = 1 (rare 3-card Birth Card Triad: 19 / 10 / 1).');
    return {
      month,
      day,
      year,
      century,
      yearTwoDigit,
      initialSum,
      steps,
      reducedNumber: 19,
      pairCode: '19-10-1',
      mode: 'triple',
      cards: [
        { role: 'Personality Card (19)', ...RWS_MAJOR_BY_NUM[19] },
        { role: 'Bridge / Destiny Card (10)', ...RWS_MAJOR_BY_NUM[10] },
        { role: 'Core Soul Card (1)', ...RWS_MAJOR_BY_NUM[1] },
      ],
    };
  }

  if (reduced === 22) {
    steps.push('Step Final: 22 corresponds to 0 / XXII The Fool, and 2 + 2 = 4 (IV The Emperor).');
    return {
      month,
      day,
      year,
      century,
      yearTwoDigit,
      initialSum,
      steps,
      reducedNumber: 22,
      pairCode: '22-4',
      mode: 'pair',
      cards: [
        { role: 'Personality Card (0 / 22)', ...RWS_MAJOR_BY_NUM[22] },
        { role: 'Soul Card (4)', ...RWS_MAJOR_BY_NUM[4] },
      ],
    };
  }

  if (reduced >= 10 && reduced <= 21) {
    const soulNum = Math.floor(reduced / 10) + (reduced % 10);
    steps.push(
      `Step Final: Personality Card = ${reduced} (${RWS_MAJOR_BY_NUM[reduced].name}); Soul Card = ${Math.floor(reduced / 10)} + ${reduced % 10} = ${soulNum} (${RWS_MAJOR_BY_NUM[soulNum].name}).`
    );
    return {
      month,
      day,
      year,
      century,
      yearTwoDigit,
      initialSum,
      steps,
      reducedNumber: reduced,
      pairCode: `${reduced}-${soulNum}`,
      mode: 'pair',
      cards: [
        { role: `Personality Card (${reduced})`, ...RWS_MAJOR_BY_NUM[reduced] },
        { role: `Soul Card (${soulNum})`, ...RWS_MAJOR_BY_NUM[soulNum] },
      ],
    };
  }

  // Single-digit reduction (3..9): Core Soul & Personality Card + Companion / Growth Card (n + 9 -> 12..18)
  const companionNum = reduced + 9;
  steps.push(
    `Step Final: Direct single-digit reduction to ${reduced} (${RWS_MAJOR_BY_NUM[reduced].name} as Core Soul & Personality Card), paired with ${companionNum} (${RWS_MAJOR_BY_NUM[companionNum].name}) as your Companion / Growth Card.`
  );
  return {
    month,
    day,
    year,
    century,
    yearTwoDigit,
    initialSum,
    steps,
    reducedNumber: reduced,
    pairCode: `${reduced}-${companionNum}`,
    mode: 'single-with-companion',
    cards: [
      { role: `Core Soul & Personality Card (${reduced})`, ...RWS_MAJOR_BY_NUM[reduced] },
      { role: `Companion / Growth Card (${companionNum})`, ...RWS_MAJOR_BY_NUM[companionNum] },
    ],
  };
}
