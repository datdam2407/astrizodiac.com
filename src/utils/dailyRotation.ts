/**
 * Deterministic UTC Daily Rotation Utility
 * Rotates daily horoscopes, daily archetype readings, and featured cards
 * based on the current UTC calendar date (YYYY-MM-DD) with zero external API costs.
 */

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
 * Returns a deterministic UTC day number (days since Unix epoch)
 * combined with an optional entity salt (e.g., sign slug or archetype slug).
 */
export function getDailySeed(salt: string = '', date: Date = new Date()): number {
  const dateKey = getUtcDateKey(date);
  return hashString(`${dateKey}::${salt.toLowerCase()}`);
}

/**
 * Selects a deterministic item from an array for the current UTC day.
 * Guarantees consecutive days cycle cleanly without immediate repetition
 * when the pool has more than 1 entry.
 */
export function getDailyItem<T>(items: readonly T[], salt: string = '', date: Date = new Date()): T {
  if (items.length === 0) {
    throw new Error(`getDailyItem called with empty array for salt "${salt}"`);
  }
  const dayNumber = Math.floor(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) / 86_400_000);
  const offset = hashString(salt.toLowerCase()) % items.length;
  const index = (dayNumber + offset) % items.length;
  return items[index];
}

/**
 * Selects N distinct items deterministically for the current UTC day.
 */
export function getDailySubset<T>(items: readonly T[], count: number, salt: string = '', date: Date = new Date()): T[] {
  const copy = [...items];
  let seed = getDailySeed(salt, date);
  for (let i = copy.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, Math.min(count, copy.length));
}
