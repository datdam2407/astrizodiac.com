import zodiacSigns from '../data/zodiac-signs.json';
import compatibilityData from '../data/compatibility.json';

export type SignData = (typeof zodiacSigns)[number];
export type ElementKey = keyof typeof compatibilityData.elementMatrix;
export type AspectKey = keyof typeof compatibilityData.aspectModifiers;
export type CuratedKey = keyof typeof compatibilityData.curatedPairs;

const elementOrder: Record<string, number> = { Fire: 0, Earth: 1, Air: 2, Water: 3 };
const aspectMap: Record<number, AspectKey> = {
  0: 'conjunction',
  1: 'semisextile',
  2: 'sextile',
  3: 'square',
  4: 'trine',
  5: 'quincunx',
  6: 'opposition',
};

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(val)));
}

export interface ComputedCompatibility {
  s1: SignData;
  s2: SignData;
  idx1: number;
  idx2: number;
  lo: number;
  hi: number;
  steps: number;
  elemKey: ElementKey;
  aspectKey: AspectKey;
  elemProfile: (typeof compatibilityData.elementMatrix)[ElementKey];
  aspect: (typeof compatibilityData.aspectModifiers)[AspectKey];
  curatedKey: string;
  curated: (typeof compatibilityData.curatedPairs)[CuratedKey] | null;
  loveScore: number;
  friendScore: number;
  workScore: number;
  subScores: { label: string; val: number }[];
  workSubScores: { label: string; val: number }[];
  friendSubScores: { label: string; val: number }[];
}

export function getCanonicalZodiacPairKey(slugA: string, slugB: string): string {
  const i = zodiacSigns.findIndex((s) => s.slug === slugA);
  const j = zodiacSigns.findIndex((s) => s.slug === slugB);
  if (i === -1 || j === -1) return `${slugA}-${slugB}`;
  const lo = Math.min(i, j);
  const hi = Math.max(i, j);
  return `${zodiacSigns[lo].slug}-${zodiacSigns[hi].slug}`;
}

/**
 * Fully symmetric compatibility scoring engine.
 * Guarantees score(A, B) === score(B, A) across all 144 zodiac pairings
 * and resolves curatedPairs using canonical zodiac order (matching compatibility.json).
 */
export function computeCompatibility(slugA: string, slugB: string): ComputedCompatibility {
  const idx1 = Math.max(0, zodiacSigns.findIndex((s) => s.slug === slugA));
  const idx2 = Math.max(0, zodiacSigns.findIndex((s) => s.slug === slugB));
  const s1 = zodiacSigns[idx1];
  const s2 = zodiacSigns[idx2];

  const lo = Math.min(idx1, idx2);
  const hi = Math.max(idx1, idx2);
  const canonS1 = zodiacSigns[lo];
  const canonS2 = zodiacSigns[hi];

  const elemKey = (
    elementOrder[s1.element] <= elementOrder[s2.element]
      ? `${s1.element}-${s2.element}`
      : `${s2.element}-${s1.element}`
  ) as ElementKey;

  const elemProfile = compatibilityData.elementMatrix[elemKey];
  const steps = Math.min(hi - lo, 12 - (hi - lo));
  const aspectKey = aspectMap[steps] ?? 'sextile';
  const aspect = compatibilityData.aspectModifiers[aspectKey];

  const curatedKey = `${canonS1.slug}-${canonS2.slug}`;
  const curated =
    (compatibilityData.curatedPairs as Record<string, (typeof compatibilityData.curatedPairs)[CuratedKey]>)[
      curatedKey
    ] ?? null;

  const loveHash = (lo * 13 + hi * 7 + 3) % 5;
  const friendHash = (lo * 11 + hi * 5 + 7) % 5;
  const workHash = (lo * 13 + hi * 7 + 11) % 5;
  const curatedBoost = curated ? 2 : 0;

  const loveScore = clamp(elemProfile.loveBase + aspect.loveDelta + curatedBoost + (loveHash - 2), 62, 99);
  const friendScore = clamp(elemProfile.friendshipBase + aspect.friendshipDelta + curatedBoost + (friendHash - 2), 64, 99);
  const workScore = clamp(elemProfile.workBase + aspect.workDelta + curatedBoost + (workHash - 2), 62, 99);

  const subScores = [
    { label: 'Emotional Chemistry', val: clamp(loveScore + ((lo + hi) % 7) - 3, 60, 99) },
    { label: 'Communication Flow', val: clamp(loveScore + ((lo * 3 + hi) % 9) - 4, 60, 99) },
    { label: 'Long-Term Trust', val: clamp(loveScore + ((lo + hi * 2) % 7) - 3, 60, 99) },
    { label: 'Passion & Spark', val: clamp(loveScore + ((lo * 5 + hi * 3) % 11) - 5, 60, 99) },
  ];

  const workSubScores = [
    { label: 'Goal Alignment', val: clamp(workScore + ((lo + hi) % 7) - 3, 60, 99) },
    { label: 'Communication Flow', val: clamp(workScore + ((lo * 3 + hi) % 9) - 4, 60, 99) },
    { label: 'Execution Pace', val: clamp(workScore + ((lo + hi * 2) % 7) - 3, 60, 99) },
    { label: 'Shared Vision', val: clamp(workScore + ((lo * 5 + hi * 3) % 11) - 5, 60, 99) },
  ];

  const friendSubScores = [
    { label: 'Loyalty & Trust', val: clamp(friendScore + ((lo + hi) % 7) - 3, 60, 99) },
    { label: 'Shared Humor', val: clamp(friendScore + ((lo * 3 + hi) % 9) - 4, 60, 99) },
    { label: 'Support Style', val: clamp(friendScore + ((lo + hi * 2) % 7) - 3, 60, 99) },
    { label: 'Longevity', val: clamp(friendScore + ((lo * 5 + hi * 3) % 11) - 5, 60, 99) },
  ];

  return {
    s1,
    s2,
    idx1,
    idx2,
    lo,
    hi,
    steps,
    elemKey,
    aspectKey,
    elemProfile,
    aspect,
    curatedKey,
    curated,
    loveScore,
    friendScore,
    workScore,
    subScores,
    workSubScores,
    friendSubScores,
  };
}
