import { MakeTime, SiderealTime, e_tilt } from 'astronomy-engine';

export const signs = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
export const phases = ['New Moon', 'Waxing Crescent', 'First Quarter', 'Waxing Gibbous', 'Full Moon', 'Waning Gibbous', 'Last Quarter', 'Waning Crescent'];
export type HouseSystem = 'Placidus' | 'Whole Sign';
export interface Houses {
  system: HouseSystem;
  asc: number;
  mc: number;
  cusps: number[];
}
export interface Position {
  body: string;
  longitude: number;
  retrograde: boolean;
}

const rad = Math.PI / 180;
export const wrap = (degrees: number) => (degrees % 360 + 360) % 360;

/**
 * Invert the browser's IANA UTC → wall clock mapping, not the visitor's local
 * time zone. Test the offsets either side of a potential clock change and only
 * keep exact round trips: a spring gap has no match, a fall fold has two.
 */
export function localBirthTimes(day: string, time: string, zone: string): Date[] {
  const wall = Date.parse(`${day}T${time}:00Z`);
  if (!Number.isFinite(wall) || new Date(wall).toISOString().slice(0, 16) !== `${day}T${time}`) {
    throw new Error('Enter a valid calendar date and a time between 00:00 and 23:59.');
  }
  let clock: Intl.DateTimeFormat;
  try {
    clock = new Intl.DateTimeFormat('en-US', {
      timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit',
      day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
    });
  } catch {
    throw new Error('Choose a valid time zone such as America/New_York or UTC.');
  }
  function wallTime(instant: number): number {
    const p = Object.fromEntries(clock.formatToParts(instant).map(({ type, value }) => [type, Number(value)]));
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  }
  const offsets = new Set([-36, 0, 36].map(hours => {
    const instant = wall + hours * 3600000;
    return wallTime(instant) - instant;
  }));
  const dates = [...offsets].map(offset => wall - offset).filter(instant => wallTime(instant) === wall);
  if (!dates.length) {
    throw new Error('That local time was skipped by a clock change. Check the time or choose “Unknown birth time”.');
  }
  return dates.sort((a, b) => a - b).map(instant => new Date(instant));
}

/** Tropical angles and house cusps. East longitudes are positive. */
export function calculateHouses(date: Date, latitude: number, longitude: number, requested: HouseSystem): Houses {
  if (!Number.isFinite(latitude) || Math.abs(latitude) >= 90 || !Number.isFinite(longitude) || Math.abs(longitude) > 180) {
    throw new Error('Latitude must be between −90° and 90° (not the poles); longitude must be between −180° and 180°.');
  }
  const time = MakeTime(date);
  const theta = (15 * SiderealTime(time) + longitude) * rad; // local apparent sidereal angle
  const obliquity = e_tilt(time).tobl * rad;
  const tanLat = Math.tan(latitude * rad);
  const toEcliptic = (ra: number) => wrap(Math.atan2(Math.sin(ra), Math.cos(ra) * Math.cos(obliquity)) / rad);
  const mc = toEcliptic(theta);
  const asc = wrap(Math.atan2(Math.cos(theta), -Math.sin(theta) * Math.cos(obliquity) - tanLat * Math.sin(obliquity)) / rad);

  // Circumpolar points do not rise and set. Their Placidus semi-arcs do not
  // exist; preserve the actual angles and explicitly report the changed system.
  if (requested === 'Whole Sign' || Math.abs(latitude) >= 90 - obliquity / rad) {
    const start = Math.floor(asc / 30) * 30;
    return { system: 'Whole Sign', asc, mc, cusps: Array.from({ length: 12 }, (_, i) => wrap(start + 30 * i)) };
  }

  // Placidus divides *time*, not longitude. On the eastern half, solve for
  // right ascension whose distance from the upper/lower meridian is 1/3 or
  // 2/3 of its own day/night semi-arc. Bisection stays stable at high latitudes.
  function cusp(fraction: number, night: boolean): number {
    let low = 0, high = Math.PI;
    for (let i = 0; i < 42; i++) {
      const arc = (low + high) / 2;
      const tanDeclination = Math.sin(theta + arc) * Math.tan(obliquity);
      const semiDay = Math.acos(-tanLat * tanDeclination);
      const target = night ? Math.PI - fraction * (Math.PI - semiDay) : fraction * semiDay;
      if (arc < target) low = arc;
      else high = arc;
    }
    return toEcliptic(theta + (low + high) / 2);
  }
  const opposite = (value: number) => wrap(value + 180);
  const east = [mc, cusp(1 / 3, false), cusp(2 / 3, false), asc, cusp(2 / 3, true), cusp(1 / 3, true)];
  const circle = [...east, ...east.map(opposite)]; // starts with cusp 10, not cusp 1
  return { system: 'Placidus', asc, mc, cusps: [...circle.slice(3), ...circle.slice(0, 3)] };
}

export function houseOf(longitude: number, houses: Houses): number {
  const { cusps } = houses;
  return 1 + cusps.findIndex((start, i) => wrap(longitude - start) < wrap(cusps[(i + 1) % 12] - start));
}

export const aspectTypes = [
  { name: 'Conjunction', angle: 0, orb: 8, color: '#af6b14' },
  { name: 'Sextile', angle: 60, orb: 4, color: '#10836e' },
  { name: 'Square', angle: 90, orb: 6, color: '#ce496b' },
  { name: 'Trine', angle: 120, orb: 6, color: '#406adc' },
  { name: 'Opposition', angle: 180, orb: 8, color: '#ad3261' },
];
export interface Aspect {
  a: Position;
  b: Position;
  type: typeof aspectTypes[number];
  orb: number;
}

export function majorAspects(positions: Position[]): Aspect[] {
  const result: Aspect[] = [];
  positions.forEach((a, i) => {
    for (const b of positions.slice(i + 1)) {
      const angle = Math.abs(wrap(a.longitude - b.longitude + 180) - 180);
      const type = aspectTypes.find(t => Math.abs(angle - t.angle) <= t.orb);
      if (type) result.push({ a, b, type, orb: Math.abs(angle - type.angle) });
    }
  });
  return result.sort((a, b) => a.orb - b.orb);
}
