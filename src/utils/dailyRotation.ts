/**
 * Deterministic UTC Daily Rotation Utility
 * Rotates daily horoscopes (Today & Yesterday), daily archetype readings,
 * seasonal zodiac detection, and featured tarot cards based on UTC calendar date.
 */

export function getUtcDateWithOffset(dayOffset: number = 0, baseDate: Date = new Date()): Date {
  return new Date(
    Date.UTC(
      baseDate.getUTCFullYear(),
      baseDate.getUTCMonth(),
      baseDate.getUTCDate() + dayOffset
    )
  );
}

export function getUtcDateKey(date: Date = new Date()): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getFormattedUtcDate(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

/**
 * Returns the zodiac sign slug corresponding to the current seasonal sun date.
 */
export function getSeasonalZodiacSlug(date: Date = new Date()): string {
  const m = date.getUTCMonth() + 1;
  const d = date.getUTCDate();
  if ((m === 3 && d >= 21) || (m === 4 && d <= 19)) return 'aries';
  if ((m === 4 && d >= 20) || (m === 5 && d <= 20)) return 'taurus';
  if ((m === 5 && d >= 21) || (m === 6 && d <= 20)) return 'gemini';
  if ((m === 6 && d >= 21) || (m === 7 && d <= 22)) return 'cancer';
  if ((m === 7 && d >= 23) || (m === 8 && d <= 22)) return 'leo';
  if ((m === 8 && d >= 23) || (m === 9 && d <= 22)) return 'virgo';
  if ((m === 9 && d >= 23) || (m === 10 && d <= 22)) return 'libra';
  if ((m === 10 && d >= 23) || (m === 11 && d <= 21)) return 'scorpio';
  if ((m === 11 && d >= 22) || (m === 12 && d <= 21)) return 'sagittarius';
  if ((m === 12 && d >= 22) || (m === 1 && d <= 19)) return 'capricorn';
  if ((m === 1 && d >= 20) || (m === 2 && d <= 18)) return 'aquarius';
  return 'pisces';
}

/**
 * Computes a deterministic non-negative 32-bit hash from a string.
 */
export function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Returns a deterministic UTC seed for a date and entity salt.
 */
export function getDailySeed(salt: string = '', date: Date = new Date()): number {
  const dateKey = getUtcDateKey(date);
  return hashString(`${dateKey}::${salt.toLowerCase()}`);
}

/**
 * Selects a deterministic item from an array for the current UTC day
 * (or shifted by dayOffset, e.g. -1 for Yesterday).
 */
export function getDailyItem<T>(
  items: readonly T[],
  salt: string = '',
  date: Date = new Date(),
  dayOffset: number = 0
): T {
  if (items.length === 0) {
    throw new Error(`getDailyItem called with empty array for salt "${salt}"`);
  }
  const target = dayOffset === 0 ? date : getUtcDateWithOffset(dayOffset, date);
  const dayNumber = Math.floor(
    Date.UTC(target.getUTCFullYear(), target.getUTCMonth(), target.getUTCDate()) / 86_400_000
  );
  const offset = hashString(salt.toLowerCase()) % items.length;
  const index = (((dayNumber + offset) % items.length) + items.length) % items.length;
  return items[index];
}

/**
 * Selects N distinct items deterministically for the current UTC day.
 */
export function getDailySubset<T>(
  items: readonly T[],
  count: number,
  salt: string = '',
  date: Date = new Date()
): T[] {
  const copy = [...items];
  let seed = getDailySeed(salt, date);
  for (let i = copy.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, Math.min(count, copy.length));
}
