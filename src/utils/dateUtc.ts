/**
 * Single Source of Truth for UTC+0 Dates across AstriZodiac.com.
 * Eliminates browser/server local-timezone drift between Today, Yesterday,
 * <time datetime="...">, JSON-LD dateModified, and XML sitemap <lastmod>.
 */

export interface UtcDateParts {
  todayDateObj: Date;
  yesterdayDateObj: Date;
  todayUtc: string;
  yesterdayUtc: string;
  isoUtcMidnight: string;
  yesterdayIsoUtcMidnight: string;
  formattedToday: string;
  formattedYesterday: string;
  utcYear: number;
}

export function getUtcMidnightDate(dayOffset: number = 0, baseDate: Date = new Date()): Date {
  return new Date(
    Date.UTC(
      baseDate.getUTCFullYear(),
      baseDate.getUTCMonth(),
      baseDate.getUTCDate() + dayOffset
    )
  );
}

export function toUtcDateKey(date: Date = new Date()): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function toUtcIsoMidnight(dateOrKey: Date | string = new Date()): string {
  if (typeof dateOrKey === 'string') {
    const trimmed = dateOrKey.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return `${trimmed}T00:00:00Z`;
    if (/^\d{4}-\d{2}-\d{2}T/.test(trimmed)) return `${trimmed.slice(0, 10)}T00:00:00Z`;
    const parsed = new Date(trimmed);
    if (!Number.isNaN(parsed.getTime())) return `${toUtcDateKey(parsed)}T00:00:00Z`;
  }
  return `${toUtcDateKey(dateOrKey instanceof Date ? dateOrKey : new Date())}T00:00:00Z`;
}

export function formatUtcDate(dateOrKey: Date | string = new Date()): string {
  const dt =
    typeof dateOrKey === 'string'
      ? new Date(toUtcIsoMidnight(dateOrKey))
      : dateOrKey;
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(dt);
}

export function getUtcDateParts(baseDate: Date = new Date()): UtcDateParts {
  const todayDateObj = getUtcMidnightDate(0, baseDate);
  const yesterdayDateObj = getUtcMidnightDate(-1, baseDate);
  const todayUtc = toUtcDateKey(todayDateObj);
  const yesterdayUtc = toUtcDateKey(yesterdayDateObj);
  return {
    todayDateObj,
    yesterdayDateObj,
    todayUtc,
    yesterdayUtc,
    isoUtcMidnight: `${todayUtc}T00:00:00Z`,
    yesterdayIsoUtcMidnight: `${yesterdayUtc}T00:00:00Z`,
    formattedToday: formatUtcDate(todayDateObj),
    formattedYesterday: formatUtcDate(yesterdayDateObj),
    utcYear: todayDateObj.getUTCFullYear(),
  };
}
