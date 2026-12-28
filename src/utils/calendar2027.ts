import type { CalendarEntry } from './calendarIcal';

export const months = Array.from({ length: 12 }, (_, i) =>
  new Intl.DateTimeFormat('en-US', { month: 'long', timeZone: 'UTC' }).format(Date.UTC(2027, i, 1)),
);

export const groups = {
  all: 'All Events',
  station: 'Retrogrades',
  phase: 'New & Full Moons',
  ingress: 'Sign Ingresses',
  aspect: 'Major Aspects & Eclipses',
};

export interface Transit extends CalendarEntry {
  retrograde?: boolean;
}

// A single formatter per zone supplies both the visible date and its month bucket.
export function inZone(timeZone: string) {
  const clock = new Intl.DateTimeFormat('en-US', {
    timeZone, year: 'numeric', month: 'numeric', day: 'numeric',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  });
  return function localize<T extends Transit>(event: T) {
    const parts = Object.fromEntries(clock.formatToParts(new Date(event.utc)).map(p => [p.type, p.value]));
    const { year, day, hour, minute } = parts;
    const month = Number(parts.month);
    const date = `${months[month - 1].slice(0, 3)} ${day}${year === '2027' ? '' : `, ${year}`}`;
    // Keep the whole UTC dataset, even at a local year boundary. Label the adjacent year explicitly.
    const section = year < '2027' ? 1 : year > '2027' ? 12 : month;
    return { ...event, date, time: `${hour}:${minute}`, section };
  };
}

type DatedTransit = ReturnType<ReturnType<typeof inZone>>;

export function matches(event: Transit, group: string, planet: string) {
  return (group === 'all' || group === event.type || (group === 'aspect' && event.type === 'eclipse'))
    && (planet === 'all' || planet === event.body || planet === event.other);
}

export function overview(events: DatedTransit[], month: number) {
  const period = events.filter(e => !month || e.section === month);
  const dates = (list: DatedTransit[]) => list.map(e => `${e.date} · ${e.title}`).join('; ');
  const eclipses = dates(period.filter(e => e.type === 'eclipse'));
  const stations = period.filter(e => e.type === 'station');
  const ingresses = period.filter(e => e.type === 'ingress');
  if (!month) {
    return [
      ['Eclipses', eclipses],
      ['Mercury retrograde', dates(stations.filter(e => e.body === 'Mercury' && e.retrograde))],
      ['Mars stations', dates(stations.filter(e => e.body === 'Mars'))],
      ['Slow-moving bodies', dates(ingresses.filter(e => ['Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto', 'Chiron'].includes(e.body)))],
    ].filter(([, value]) => value);
  }
  return [
    ['Moon phases', dates(period.filter(e => e.type === 'phase'))],
    ['Eclipses', eclipses],
    ['Direction changes', dates(stations) || 'No planets change direction this month.'],
    ['Solar ingress', dates(ingresses.filter(e => e.body === 'Sun'))],
  ].filter(([, value]) => value);
}

// Start with the actual opening motion, not an assumed direct year. Carry it
// forward until a station changes it, including during months with no stations.
export function motion(events: DatedTransit[], month: number, body: string, initialRetrograde: boolean) {
  const stations = events.filter(e => e.type === 'station' && e.body === body);
  const previous = stations.filter(e => e.section < month).at(-1);
  const changes = stations.filter(e => !month || e.section === month);
  return {
    retrograde: previous?.retrograde ?? initialRetrograde,
    changes: changes.map(e => `${e.date} · ${e.retrograde ? 'Retrograde' : 'Direct'}`).join('; ') || 'No change',
  };
}
