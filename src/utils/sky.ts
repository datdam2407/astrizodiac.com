import { Body, Ecliptic, EclipticGeoMoon, GeoVector, MoonPhase, SunPosition } from 'astronomy-engine';
import chiron from '../data/chiron-ephemeris.json' with { type: 'json' };

export const bodies = [Body.Sun, Body.Moon, Body.Mercury, Body.Venus, Body.Mars, Body.Jupiter,
  Body.Saturn, Body.Uranus, Body.Neptune, Body.Pluto, 'Chiron'] as const;
export type SkyBody = (typeof bodies)[number];
export const signs = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
export const normalize = (lon: number) => ((lon % 360) + 360) % 360;
export const signedArc = (lon: number) => normalize(lon + 180) - 180;
export const moonPhase = (date: Date) => MoonPhase(date);

/** Retain the actual sign on the last fraction of a minute before an ingress. */
export function formatLongitude(lon: number): string {
  const angle = normalize(lon);
  const minutes = Math.floor((angle % 30) * 60);
  return `${signs[Math.floor(angle / 30)]} ${Math.floor(minutes / 60)}°${String(minutes % 60).padStart(2, '0')}′`;
}

const epoch = Date.parse(chiron.epoch);
function lastTransition<T>(table: (T | string)[][], iso: string, initial: T): T {
  let lo = 0, hi = table.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (String(table[mid][0]) <= iso) lo = mid + 1;
    else hi = mid;
  }
  return lo ? table[lo - 1][1] as T : initial;
}

const chironStep = (date: Date) => (date.getTime() - epoch) / (chiron.stepDays * 86_400_000);

/** The JPL samples cover 1920–2040 only. Outside that range Chiron is left out, never extrapolated. */
export function hasChiron(date: Date): boolean {
  const start = Math.floor(chironStep(date)) - 3;
  return start >= 0 && start + 7 < chiron.microdegrees.length;
}

/** Interpolate unwrapped Horizons samples. Classify using the separate high-resolution
 * crossings, so thinning the positions cannot move a sign or retrograde boundary. */
export function chironPosition(date: Date) {
  const x = chironStep(date);
  const start = Math.floor(x) - 3;
  if (!hasChiron(date)) {
    throw new RangeError('Chiron is available for birth years 1920–2040.');
  }
  let degrees = 0;
  for (let i = start; i < start + 8; i++) {
    let term = chiron.microdegrees[i] / 1e6;
    for (let j = start; j < start + 8; j++) if (i !== j) term *= (x - j) / (i - j);
    degrees += term;
  }
  const iso = date.toISOString().slice(0, 19) + 'Z';
  const cusp = 30 * lastTransition<number>(chiron.ingresses, iso, chiron.initialSign);
  return {
    body: 'Chiron' as const,
    longitude: cusp + Math.max(0, Math.min(30 - 1e-8, signedArc(degrees - cusp))),
    retrograde: lastTransition<boolean>(chiron.stations, iso, chiron.initialRetrograde),
  };
}

/** Apparent geocentric true ecliptic of date (tropical, not a heliocentric angle). */
export function longitude(body: SkyBody, date: Date): number {
  if (body === 'Chiron') return chironPosition(date).longitude;
  if (body === Body.Sun) return SunPosition(date).elon;
  if (body === Body.Moon) return EclipticGeoMoon(date).lon;
  return Ecliptic(GeoVector(body, date, true)).elon;
}

/** Signed longitude change over a centered one-hour interval, including the 0° seam. */
export function motion(body: SkyBody, date: Date): number {
  return signedArc(longitude(body, new Date(+date + 1_800_000)) - longitude(body, new Date(+date - 1_800_000)));
}

export function skyPositions(date: Date) {
  const covered = hasChiron(date) ? bodies : bodies.filter(body => body !== 'Chiron');
  return covered.map(body => body === 'Chiron' ? chironPosition(date) : {
    body, longitude: longitude(body, date),
    retrograde: body !== Body.Sun && body !== Body.Moon && motion(body, date) < 0,
  });
}
