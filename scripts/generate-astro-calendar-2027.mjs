#!/usr/bin/env node
/**
 * Deterministic 2027 Tropical Astrology Calendar Generator
 * Uses astronomy-engine (true ecliptic of date, tropical zodiac) and NASA/JPL Horizons
 * Chiron ephemeris (src/data/chiron-ephemeris.json) to generate src/data/astro-calendar-2027.json.
 * Offline script — NEVER run during `npm run build`.
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  Body,
  Ecliptic,
  EclipticGeoMoon,
  GeoVector,
  NextGlobalSolarEclipse,
  NextLunarEclipse,
  SearchGlobalSolarEclipse,
  SearchLunarEclipse,
  SearchMoonPhase,
  SunPosition,
} from 'astronomy-engine';

const YEAR = 2027;
const YEAR_START = Date.UTC(YEAR, 0, 1, 0, 0, 0);
const YEAR_END = Date.UTC(YEAR + 1, 0, 1, 0, 0, 0);
const SIGNS = [
  'Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo',
  'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces',
];

const chironData = JSON.parse(fs.readFileSync(path.resolve('src/data/chiron-ephemeris.json'), 'utf8'));
const chironEpoch = Date.parse(chironData.epoch);

const normalize = (lon) => ((lon % 360) + 360) % 360;
const signedArc = (lon) => normalize(lon + 180) - 180;
const signIndex = (lon) => Math.floor(normalize(lon) / 30);
const signName = (lon) => SIGNS[signIndex(lon)];

function formatLongitude(lon) {
  const angle = normalize(lon);
  const minutes = Math.floor((angle % 30) * 60);
  return `${SIGNS[Math.floor(angle / 30)]} ${Math.floor(minutes / 60)}°${String(minutes % 60).padStart(2, '0')}′`;
}

function lastTransition(table, iso, initial) {
  let lo = 0;
  let hi = table.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (String(table[mid][0]) <= iso) lo = mid + 1;
    else hi = mid;
  }
  return lo ? table[lo - 1][1] : initial;
}

function chironLongitude(date) {
  const x = (date.getTime() - chironEpoch) / (chironData.stepDays * 86_400_000);
  const start = Math.floor(x) - 3;
  let degrees = 0;
  for (let i = start; i < start + 8; i++) {
    let term = chironData.microdegrees[i] / 1e6;
    for (let j = start; j < start + 8; j++) {
      if (i !== j) term *= (x - j) / (i - j);
    }
    degrees += term;
  }
  const iso = date.toISOString().slice(0, 19) + 'Z';
  const cusp = 30 * lastTransition(chironData.ingresses, iso, chironData.initialSign);
  return cusp + Math.max(0, Math.min(30 - 1e-8, signedArc(degrees - cusp)));
}

function longitude(body, date) {
  if (body === 'Chiron') return chironLongitude(date);
  if (body === Body.Sun) return SunPosition(date).elon;
  if (body === Body.Moon) return EclipticGeoMoon(date).lon;
  return Ecliptic(GeoVector(body, date, true)).elon;
}

function velocity(body, ms) {
  return signedArc(longitude(body, new Date(ms + 1_800_000)) - longitude(body, new Date(ms - 1_800_000)));
}

function bisectRoot(fn, t0, t1, iterations = 36) {
  let lo = t0;
  let hi = t1;
  let v0 = fn(lo);
  for (let i = 0; i < iterations; i++) {
    const mid = (lo + hi) / 2;
    const vm = fn(mid);
    if ((v0 <= 0 && vm <= 0) || (v0 >= 0 && vm >= 0)) {
      lo = mid;
      v0 = vm;
    } else {
      hi = mid;
    }
  }
  return Math.round((lo + hi) / 2 / 1000) * 1000;
}

function toIso(ms) {
  return new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z');
}

function capitalize(str) {
  return str ? str.charAt(0).toUpperCase() + str.slice(1) : str;
}

function addEvent(list, event) {
  const lon = Number(normalize(event.longitude).toFixed(4));
  list.push({
    ...event,
    longitude: lon,
    position: formatLongitude(lon),
  });
}

const events = [];

// 1. New Moons & Full Moons
for (const [targetLon, label] of [[0, 'New Moon'], [180, 'Full Moon']]) {
  let cursor = new Date(YEAR_START - 2 * 86_400_000);
  while (true) {
    const found = SearchMoonPhase(targetLon, cursor, 40);
    if (!found) break;
    const ms = found.date.getTime();
    if (ms >= YEAR_END) break;
    if (ms >= YEAR_START) {
      const lon = EclipticGeoMoon(found.date).lon;
      addEvent(events, {
        utc: toIso(ms),
        type: 'phase',
        body: 'Moon',
        title: `${label} in ${signName(lon)}`,
        longitude: lon,
      });
    }
    cursor = new Date(ms + 20 * 86_400_000);
  }
}

// 2. Solar & Lunar Eclipses
{
  let solar = SearchGlobalSolarEclipse(new Date(YEAR_START - 86_400_000));
  while (solar.peak.date.getTime() < YEAR_END) {
    const ms = solar.peak.date.getTime();
    if (ms >= YEAR_START) {
      const lon = SunPosition(solar.peak.date).elon;
      const kind = capitalize(String(solar.kind));
      addEvent(events, {
        utc: toIso(ms),
        type: 'eclipse',
        body: 'Sun',
        other: 'Moon',
        title: `${kind} Solar Eclipse in ${signName(lon)}`,
        longitude: lon,
      });
    }
    solar = NextGlobalSolarEclipse(solar.peak);
  }

  let lunar = SearchLunarEclipse(new Date(YEAR_START - 86_400_000));
  while (lunar.peak.date.getTime() < YEAR_END) {
    const ms = lunar.peak.date.getTime();
    if (ms >= YEAR_START) {
      const lon = EclipticGeoMoon(lunar.peak.date).lon;
      const kind = capitalize(String(lunar.kind));
      addEvent(events, {
        utc: toIso(ms),
        type: 'eclipse',
        body: 'Moon',
        other: 'Sun',
        title: `${kind} Lunar Eclipse in ${signName(lon)}`,
        longitude: lon,
      });
    }
    lunar = NextLunarEclipse(lunar.peak);
  }
}

// 3. Planetary Stations (Mercury–Pluto)
const stationBodies = [
  Body.Mercury, Body.Venus, Body.Mars, Body.Jupiter,
  Body.Saturn, Body.Uranus, Body.Neptune, Body.Pluto,
];
const STEP_6H = 6 * 3_600_000;

for (const body of stationBodies) {
  let prevT = YEAR_START;
  let prevV = velocity(body, prevT);
  for (let t = YEAR_START + STEP_6H; t <= YEAR_END; t += STEP_6H) {
    const v = velocity(body, t);
    if ((prevV > 0 && v <= 0) || (prevV < 0 && v >= 0)) {
      const turningRetrograde = prevV > 0;
      const exactMs = bisectRoot((ms) => velocity(body, ms), prevT, t);
      if (exactMs >= YEAR_START && exactMs < YEAR_END) {
        const lon = longitude(body, new Date(exactMs));
        addEvent(events, {
          utc: toIso(exactMs),
          type: 'station',
          body,
          retrograde: turningRetrograde,
          title: `${body} stations ${turningRetrograde ? 'retrograde' : 'direct'}`,
          longitude: lon,
        });
      }
    }
    prevT = t;
    prevV = v;
  }
}

// 3b. Chiron Stations from JPL Horizons table
for (const [iso, isRetrograde] of chironData.stations) {
  const ms = Date.parse(iso);
  if (ms >= YEAR_START && ms < YEAR_END) {
    const lon = chironLongitude(new Date(ms));
    addEvent(events, {
      utc: iso,
      type: 'station',
      body: 'Chiron',
      retrograde: Boolean(isRetrograde),
      title: `Chiron stations ${isRetrograde ? 'retrograde' : 'direct'}`,
      longitude: lon,
    });
  }
}

// 4. Sign Ingresses (Sun, Mercury–Pluto)
const ingressBodies = [
  Body.Sun, Body.Mercury, Body.Venus, Body.Mars,
  Body.Jupiter, Body.Saturn, Body.Uranus, Body.Neptune, Body.Pluto,
];

for (const body of ingressBodies) {
  let prevT = YEAR_START;
  let prevLon = longitude(body, new Date(prevT));
  let prevSign = signIndex(prevLon);
  for (let t = YEAR_START + STEP_6H; t <= YEAR_END; t += STEP_6H) {
    const lon = longitude(body, new Date(t));
    const s = signIndex(lon);
    if (s !== prevSign) {
      const forward = signedArc(lon - prevLon) > 0;
      const boundary = forward ? s * 30 : prevSign * 30;
      const exactMs = bisectRoot((ms) => signedArc(longitude(body, new Date(ms)) - boundary), prevT, t);
      if (exactMs >= YEAR_START && exactMs < YEAR_END) {
        const exactLon = forward ? boundary : normalize(boundary - 0.0001);
        const destSign = SIGNS[s];
        addEvent(events, {
          utc: toIso(exactMs),
          type: 'ingress',
          body,
          title: `${body} enters ${destSign}${forward ? '' : ' (R)'}`,
          longitude: exactLon,
        });
      }
    }
    prevT = t;
    prevLon = lon;
    prevSign = s;
  }
}

// 4b. Chiron Ingresses from JPL Horizons table
for (let i = 0; i < chironData.ingresses.length; i++) {
  const [iso, destIdx] = chironData.ingresses[i];
  const ms = Date.parse(iso);
  if (ms >= YEAR_START && ms < YEAR_END) {
    const isRetrograde = lastTransition(chironData.stations, iso, chironData.initialRetrograde);
    const exactLon = isRetrograde ? normalize((destIdx + 1) * 30 - 0.0001) : destIdx * 30;
    addEvent(events, {
      utc: iso,
      type: 'ingress',
      body: 'Chiron',
      title: `Chiron enters ${SIGNS[destIdx]}${isRetrograde ? ' (R)' : ''}`,
      longitude: exactLon,
    });
  }
}

// 5. Major Exact Aspects (high-signal planetary alignments)
const ASPECT_DEFS = [
  { name: 'conjunct', angle: 0 },
  { name: 'sextile', angle: 60 },
  { name: 'square', angle: 90 },
  { name: 'trine', angle: 120 },
  { name: 'opposite', angle: 180 },
];

const aspectSpecs = [
  // Sun conjunctions with inner planets (Mercury cazimis, Venus)
  { a: Body.Sun, b: Body.Mercury, angles: [0] },
  { a: Body.Sun, b: Body.Venus, angles: [0] },
  // Sun conjunctions & oppositions with Mars–Pluto & Chiron
  { a: Body.Sun, b: Body.Mars, angles: [0, 180] },
  { a: Body.Sun, b: Body.Jupiter, angles: [0, 180] },
  { a: Body.Sun, b: Body.Saturn, angles: [0, 180] },
  { a: Body.Sun, b: Body.Uranus, angles: [0, 180] },
  { a: Body.Sun, b: Body.Neptune, angles: [0, 180] },
  { a: Body.Sun, b: Body.Pluto, angles: [0, 180] },
  { a: Body.Sun, b: 'Chiron', angles: [0, 180] },
  // Venus & Mars conjunctions with each other and outer planets
  { a: Body.Venus, b: Body.Mars, angles: [0, 180] },
  { a: Body.Venus, b: Body.Jupiter, angles: [0] },
  { a: Body.Venus, b: Body.Saturn, angles: [0] },
  { a: Body.Venus, b: Body.Pluto, angles: [0] },
  { a: Body.Mars, b: Body.Jupiter, angles: [0, 180] },
  { a: Body.Mars, b: Body.Saturn, angles: [0, 90, 180] },
  { a: Body.Mars, b: Body.Uranus, angles: [0, 90, 180] },
  { a: Body.Mars, b: Body.Neptune, angles: [0, 90, 180] },
  { a: Body.Mars, b: Body.Pluto, angles: [0, 90, 180] },
  // Outer planet major aspects (Jupiter–Pluto + Chiron)
  { a: Body.Jupiter, b: Body.Saturn, angles: [0, 60, 90, 120, 180] },
  { a: Body.Jupiter, b: Body.Uranus, angles: [0, 60, 90, 120, 180] },
  { a: Body.Jupiter, b: Body.Neptune, angles: [0, 60, 90, 120, 180] },
  { a: Body.Jupiter, b: Body.Pluto, angles: [0, 60, 90, 120, 180] },
  { a: Body.Jupiter, b: 'Chiron', angles: [0, 90, 120, 180] },
  { a: Body.Saturn, b: Body.Uranus, angles: [0, 60, 90, 120, 180] },
  { a: Body.Saturn, b: Body.Neptune, angles: [0, 60, 90, 120, 180] },
  { a: Body.Saturn, b: Body.Pluto, angles: [0, 60, 90, 120, 180] },
  { a: Body.Saturn, b: 'Chiron', angles: [0, 90, 120, 180] },
  { a: Body.Uranus, b: Body.Neptune, angles: [0, 60, 90, 120, 180] },
  { a: Body.Uranus, b: Body.Pluto, angles: [0, 60, 90, 120, 180] },
  { a: Body.Neptune, b: Body.Pluto, angles: [0, 60, 90, 120, 180] },
];

for (const { a, b, angles } of aspectSpecs) {
  for (const angle of angles) {
    const targets = angle === 0 || angle === 180 ? [angle] : [angle, 360 - angle];
    const aspectName = ASPECT_DEFS.find((d) => d.angle === angle).name;
    for (const target of targets) {
      const diff = (ms) => {
        const d = new Date(ms);
        return signedArc(longitude(a, d) - longitude(b, d) - target);
      };
      let prevT = YEAR_START;
      let prevD = diff(prevT);
      for (let t = YEAR_START + STEP_6H; t <= YEAR_END; t += STEP_6H) {
        const currD = diff(t);
        // Only treat continuous zero-crossings (not the +/-180° wrap jump) as exact aspects
        if (Math.abs(currD - prevD) < 90 && ((prevD <= 0 && currD > 0) || (prevD >= 0 && currD < 0))) {
          const exactMs = bisectRoot(diff, prevT, t);
          if (exactMs >= YEAR_START && exactMs < YEAR_END) {
            const lon = longitude(a, new Date(exactMs));
            addEvent(events, {
              utc: toIso(exactMs),
              type: 'aspect',
              body: a,
              other: b,
              title: `${a} ${aspectName} ${b}`,
              longitude: lon,
            });
          }
        }
        prevT = t;
        prevD = currD;
      }
    }
  }
}

events.sort((x, y) => x.utc.localeCompare(y.utc) || x.type.localeCompare(y.type) || x.title.localeCompare(y.title));

const outPath = path.resolve('src/data/astro-calendar-2027.json');
fs.writeFileSync(outPath, JSON.stringify(events, null, 2) + '\n', 'utf8');

console.log(`Generated ${events.length} events -> ${outPath}`);
const byType = events.reduce((acc, e) => ((acc[e.type] = (acc[e.type] || 0) + 1), acc), {});
console.log('Counts by type:', byType);
console.log('\n--- JANUARY 2027 ---');
for (const e of events.filter((e) => e.utc.startsWith('2027-01'))) {
  console.log(`${e.utc} | ${e.type.padEnd(7)} | ${e.title.padEnd(36)} | ${e.position}`);
}
console.log('\n--- ALL 2027 ECLIPSES ---');
for (const e of events.filter((e) => e.type === 'eclipse')) {
  console.log(`${e.utc} | ${e.title.padEnd(36)} | ${e.position}`);
}
console.log('\n--- ALL 2027 STATIONS ---');
for (const e of events.filter((e) => e.type === 'station')) {
  console.log(`${e.utc} | ${e.title.padEnd(36)} | ${e.position}`);
}
console.log('\n--- OUTER & CHIRON INGRESSES 2027 ---');
for (const e of events.filter((e) => e.type === 'ingress' && ['Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto', 'Chiron'].includes(e.body))) {
  console.log(`${e.utc} | ${e.title.padEnd(36)} | ${e.position}`);
}
