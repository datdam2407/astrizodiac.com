import { getUtcMidnightDate, toUtcDateKey } from './dateUtc.ts';

/** Calendar boundaries are inclusive UTC dates, not server-local dates. */
export function getHoroscopePeriods(date: Date) {
  const monday = getUtcMidnightDate(-((date.getUTCDay() + 6) % 7), date);
  // The Thursday determines the ISO week-year (Jan 1 can belong to week 53).
  const thursday = getUtcMidnightDate(3, monday);
  const weekYear = thursday.getUTCFullYear();
  const week = 1 + Math.floor((thursday.getTime() - Date.UTC(weekYear, 0, 1)) / (7 * 86_400_000));
  const monthId = toUtcDateKey(date).slice(0, 7);
  const monthEnd = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0));

  return {
    weekly: {
      weekId: `${weekYear}-W${String(week).padStart(2, '0')}`,
      startUtc: toUtcDateKey(monday),
      endUtc: toUtcDateKey(getUtcMidnightDate(6, monday)),
    },
    monthly: {
      monthId,
      startUtc: `${monthId}-01`,
      endUtc: toUtcDateKey(monthEnd),
    },
  };
}

export interface PeriodReading {
  headline: string;
  overview: [string, string];
  love: string;
  career: string;
  action: string;
}

export function isPeriodReading(value: unknown): value is PeriodReading {
  if (!value || typeof value !== 'object') return false;
  const entry = value as Partial<PeriodReading>;
  return Array.isArray(entry.overview) && entry.overview.length === 2 &&
    [entry.headline, ...entry.overview, entry.love, entry.career, entry.action]
      .every((field) => typeof field === 'string' && field.trim().length > 0);
}
