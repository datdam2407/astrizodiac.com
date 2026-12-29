#!/usr/bin/env node
/**
 * Automated Verification Script for AstriZodiac Natal Chart Engine
 * Cross-checks Sun, Moon, Mercury–Pluto, Lunar Nodes, Lilith, Chiron, ASC/DSC/MC/IC,
 * Houses, timezone offsets, DST flags, and spherical horizon alignment on benchmark charts.
 * Also checks the birth chart reading (Vertex, Part of Fortune, sidereal time, chart shape, all 12 houses),
 * and what happens when the input is incomplete: shared city names ("Salem"),
 * a blank birth time, polar latitudes, and years without Chiron data.
 *
 * Run via: node scripts/verify-chart-engine.mjs
 */

import * as A from 'astronomy-engine';
import { natalCities } from '../src/data/natalCities.ts';
import { createCityFinder } from '../src/utils/cityMatch.ts';
import {
  calculateChartHouses,
  computeNatalChart,
  formatLongitudeParts,
  meanNorthNode,
  resolveBirthInstants,
  trueNorthNode,
  wrap,
} from '../src/utils/natalChartEngine.ts';
import { buildNatalView } from '../src/utils/natalReading.ts';
import { buildNatalReport } from '../src/utils/natalReport.ts';

const RAD = Math.PI / 180;

function geometricHorizon(date, lat, lon, tropicalEclLon) {
  const obs = new A.Observer(lat, lon, 0);
  const time = A.MakeTime(date);
  const vEct = new A.Vector(Math.cos(tropicalEclLon * RAD), Math.sin(tropicalEclLon * RAD), 0, time);
  const vEqd = A.RotateVector(A.Rotation_EQJ_EQD(date), A.RotateVector(A.Rotation_ECT_EQJ(date), vEct));
  const eq = A.EquatorFromVector(vEqd);
  return A.Horizon(date, obs, eq.ra, eq.dec);
}

function assert(cond, msg) {
  if (!cond) {
    console.error(`ASSERTION FAILED: ${msg}`);
    process.exit(1);
  }
}

function throws(fn) {
  try {
    fn();
    return false;
  } catch {
    return true;
  }
}

function printReport(label, input) {
  const chart = computeNatalChart(input);
  const { meta, houses, bodies, aspects, balance, chartRuler } = chart;
  const date = new Date(meta.utcIso);

  console.log('\n======================================================================');
  console.log(`BENCHMARK: ${label}`);
  console.log('======================================================================');
  console.log(
    `Metadata: date=${meta.birthDate} time=${meta.birthTime} | UTC=${meta.utcIso} | ` +
      `tz=${meta.timeZone} | tz_offset=${meta.tzOffsetLabel} | dst=${meta.dstApplied} | ` +
      `lat=${meta.lat} lon=${meta.lon} | zodiac=${meta.zodiacSystem} | house_system=${meta.houseSystem}`
  );

  if (houses) {
    // Verify spherical astronomy invariant on Tropical ASC & MC
    const ayanamsa = meta.ayanamsaDeg;
    const ascHor = geometricHorizon(date, meta.lat, meta.lon, wrap(houses.asc + ayanamsa));
    const mcHor = geometricHorizon(date, meta.lat, meta.lon, wrap(houses.mc + ayanamsa));
    console.log(
      `Angles  : ASC=${houses.angles.asc.formatted} (alt=${ascHor.altitude.toFixed(5)}°, az=${ascHor.azimuth.toFixed(2)}° East) | ` +
        `MC=${houses.angles.mc.formatted} (az=${mcHor.azimuth.toFixed(2)}° Meridian) | ` +
        `DSC=${houses.angles.dsc.formatted} | IC=${houses.angles.ic.formatted}`
    );
    assert(Math.abs(ascHor.altitude) < 0.001, `${label}: ASC geometric altitude must be ~0° (got ${ascHor.altitude})`);
    assert(ascHor.azimuth > 0 && ascHor.azimuth < 180, `${label}: ASC must be on Eastern horizon (got az=${ascHor.azimuth})`);
    assert(
      Math.abs(mcHor.azimuth - 180) < 0.05 || mcHor.azimuth < 0.05 || mcHor.azimuth > 359.95,
      `${label}: MC must lie on upper meridian (got az=${mcHor.azimuth})`
    );
    console.log(
      'Houses  : ' +
        houses.cusps.map((c, i) => `H${i + 1}=${formatLongitudeParts(c).formatted}`).join(' | ')
    );
    if (chartRuler) {
      console.log(
        `Ruler   : Rising ${chartRuler.risingSign} -> ${chartRuler.traditionalPlacement}` +
          (chartRuler.modernPlacement ? ` (Modern: ${chartRuler.modernPlacement})` : '')
      );
    }
  }

  console.log('--- Bodies ---');
  for (const b of bodies) {
    console.log(
      `  ${b.body.padEnd(11)} | ${b.formatted.padEnd(18)} | ${
        b.house ? `House ${String(b.house).padStart(2)}` : 'No House'
      } | ${b.retrograde ? 'R (Retrograde)' : 'Direct'}`
    );
  }
  console.log(
    `Balance : Elements(Fire=${balance.elements.Fire.count}, Earth=${balance.elements.Earth.count}, ` +
      `Air=${balance.elements.Air.count}, Water=${balance.elements.Water.count}) | ` +
      `Dominant=${balance.dominantElement} | Stelliums(Sign)=${balance.signStelliums.map((s) => `${s.sign}(${s.count})`).join(', ') || 'None'} | ` +
      `Aspects=${aspects.length} (tightest: ${aspects[0] ? `${aspects[0].a} ${aspects[0].type.name} ${aspects[0].b} orb ${aspects[0].orbFormatted} ${aspects[0].applying ? 'Applying' : 'Separating'}` : 'None'})`
  );

  return chart;
}

// Benchmark 1A: 1999-03-22 05:30 +07:00 — Hanoi (Tropical Placidus)
const hanoiPlacidus = printReport('1999-03-22 05:30 +07:00 — Hanoi (Tropical Placidus)', {
  birthDate: '1999-03-22',
  birthTime: '05:30',
  locationName: 'Hanoi, Vietnam',
  lat: 21.0285,
  lon: 105.8542,
  timeZone: 'Asia/Bangkok',
  zodiacSystem: 'Tropical',
  houseSystem: 'Placidus',
});

assert(hanoiPlacidus.meta.utcIso === '1999-03-21T22:30:00Z', 'Hanoi UTC conversion mismatch');
assert(hanoiPlacidus.meta.tzOffsetLabel === '+07:00' && hanoiPlacidus.meta.dstApplied === false, 'Hanoi TZ/DST mismatch');
assert(hanoiPlacidus.bigThree.sun.sign === 'Aries' && hanoiPlacidus.bigThree.sun.degree === 0, 'Hanoi Sun should be ~0°51′ Aries');
assert(hanoiPlacidus.houses.angles.asc.sign === 'Pisces' && hanoiPlacidus.houses.angles.asc.degree === 20, 'Hanoi ASC should be ~20°00′ Pisces');
assert(hanoiPlacidus.bigThree.sun.house === 1, 'Hanoi Placidus Sun (29m before sunrise) should sit in House 1');

// Benchmark 1B: 1999-03-22 05:30 +07:00 — Hanoi (Tropical Whole Sign)
const hanoiWholeSign = printReport('1999-03-22 05:30 +07:00 — Hanoi (Tropical Whole Sign)', {
  birthDate: '1999-03-22',
  birthTime: '05:30',
  locationName: 'Hanoi, Vietnam',
  lat: 21.0285,
  lon: 105.8542,
  timeZone: 'Asia/Bangkok',
  zodiacSystem: 'Tropical',
  houseSystem: 'Whole Sign',
});
assert(hanoiWholeSign.houses.cusps[0] === 330, 'Hanoi Whole Sign H1 must start at 0° Pisces (330°)');
assert(hanoiWholeSign.bigThree.sun.house === 2, 'Hanoi Whole Sign Sun in Aries should sit in House 2');

// Benchmark 2: 1970-04-01 00:00 UTC — London (Tropical Placidus)
const londonPlacidus = printReport('1970-04-01 00:00 UTC — London (Tropical Placidus)', {
  birthDate: '1970-04-01',
  birthTime: '00:00',
  locationName: 'London, UK',
  lat: 51.5074,
  lon: -0.1278,
  timeZone: 'UTC',
  zodiacSystem: 'Tropical',
  houseSystem: 'Placidus',
});
assert(londonPlacidus.meta.utcIso === '1970-04-01T00:00:00Z', 'London UTC conversion mismatch');
assert(londonPlacidus.bigThree.sun.sign === 'Aries' && londonPlacidus.bigThree.sun.degree === 10, 'London 1970 Sun should be ~10°50′ Aries');
const londonChiron = londonPlacidus.bodies.find((b) => b.body === 'Chiron');
assert(londonChiron.sign === 'Aries' && londonChiron.degree === 6, 'London 1970 Chiron should be ~6°33′ Aries');
assert(londonPlacidus.houses.angles.asc.sign === 'Sagittarius' && londonPlacidus.houses.angles.asc.degree === 9, 'London 1970 ASC should be ~9°59′ Sagittarius');
assert(londonPlacidus.houses.angles.mc.sign === 'Libra' && londonPlacidus.houses.angles.mc.degree === 9, 'London 1970 MC should be ~9°35′ Libra');

// Bonus check: Sidereal-Lahiri & Equal House sanity check
const hanoiSidereal = computeNatalChart({
  birthDate: '1999-03-22',
  birthTime: '05:30',
  locationName: 'Hanoi, Vietnam',
  lat: 21.0285,
  lon: 105.8542,
  timeZone: 'Asia/Bangkok',
  zodiacSystem: 'Sidereal-Lahiri',
  houseSystem: 'Equal House',
});
assert(hanoiSidereal.bigThree.sun.sign === 'Pisces', 'Hanoi 1999-03-22 Sidereal-Lahiri Sun should be ~7° Pisces');
assert(hanoiSidereal.houses.system === 'Equal House', 'Equal House system should report Equal House');

// ---------------------------------------------------------------------------
// Birth city: a name must never resolve to a different city
// ---------------------------------------------------------------------------
console.log('\n======================================================================');
console.log('INPUT CHECKS');
console.log('======================================================================');
const findCity = createCityFinder(natalCities);
const names = (cities) => cities.map((city) => city[0]);

const salem = findCity('Salem');
console.log(`"Salem"            -> choose from: ${names(salem.options).join(' | ')}`);
assert(salem.city === null, '"Salem" is shared by two cities, so the visitor must choose');
assert(
  names(salem.options).sort().join('|') === 'Salem, MA, USA|Salem, OR, USA',
  `"Salem" must offer exactly the two Salems (got ${names(salem.options).join(', ')})`
);

for (const [typed, expected] of [
  ['Salem, Oregon', 'Salem, OR, USA'],
  ['salem ma', 'Salem, MA, USA'],
  ['Jerusalem', 'Jerusalem'],
  ['Birmingham, AL', 'Birmingham, AL, USA'],
  ['Montreal', 'Montréal, QC, Canada'],
  ['Sao Paulo', 'São Paulo, Brazil'],
  ['Zurich', 'Zürich, Switzerland'],
  ['Orlan', 'Orlando, FL, USA'],
]) {
  const { city } = findCity(typed);
  console.log(`${JSON.stringify(typed).padEnd(18)} -> ${city?.[0] ?? 'no single match'}`);
  assert(city?.[0] === expected, `"${typed}" should find ${expected} (got ${city?.[0]})`);
}
for (const typed of ['Birmingham', 'Portland', 'Springfield', 'Man', 'Vegas']) {
  const { city, options } = findCity(typed);
  console.log(`${JSON.stringify(typed).padEnd(18)} -> choose from: ${names(options).slice(0, 4).join(' | ')}`);
  assert(city === null && options.length > 0, `"${typed}" must ask instead of guessing`);
}
for (const city of natalCities) {
  assert(findCity(city[0]).city === city, `${city[0]} must find itself`);
  assert(!throws(() => resolveBirthInstants('1996-05-18', '09:20', city[3])), `${city[0]} has an unknown time zone ${city[3]}`);
}
console.log(`City list          -> ${natalCities.length} cities resolve to themselves with a valid time zone`);

// Salem, Oregon and Jerusalem are 10 hours apart: prove the chart uses the city that was chosen.
const salemOregon = findCity('Salem, OR').city;
const salemChart = printReport('1990-06-15 05:30 — Salem, Oregon (chosen from the list)', {
  birthDate: '1990-06-15',
  birthTime: '05:30',
  locationName: salemOregon[0],
  lat: salemOregon[1],
  lon: salemOregon[2],
  timeZone: salemOregon[3],
});
assert(salemChart.meta.utcIso === '1990-06-15T12:30:00Z', 'Salem, Oregon must use Pacific Daylight Time (UTC-07:00)');

// ---------------------------------------------------------------------------
// Birth time: a blank field must never become 12:00
// ---------------------------------------------------------------------------
const newYork = { locationName: 'New York, NY, USA', lat: 40.7128, lon: -74.006, timeZone: 'America/New_York' };
assert(
  throws(() => computeNatalChart({ ...newYork, birthDate: '1990-06-15', birthTime: '' })),
  'A blank birth time must be rejected, not read as noon'
);
const blankTime = buildNatalView({
  ...newYork,
  birthDate: '1990-06-15',
  birthTime: '12:00',
  unknownTime: true,
  timeLeftBlank: true,
});
assert(!blankTime.hasHouses && blankTime.chart.bigThree.rising === null, 'Unknown time must leave out the Ascendant and houses');
assert(blankTime.notices[0]?.text.startsWith('You left the birth time blank'), 'A blank birth time must be announced');
assert(!/(ASC|MC): \d|House \d/.test(blankTime.copyText), 'Unknown-time export must not contain angles or houses');
console.log(`\nBlank birth time   -> ${blankTime.notices[0].title}: ${blankTime.notices[0].text}`);

const moonChange = buildNatalView({ ...newYork, birthDate: '1996-05-17', birthTime: '12:00', unknownTime: true });
assert(moonChange.chart.meta.signChanges.some(({ body }) => body === 'Moon'), 'A Moon sign change on the birth date must be reported');

// Clocks: 1:30 happened twice on 1996-10-27 and 2:30 never happened on 1996-04-07 in New York.
assert(resolveBirthInstants('1996-10-27', '01:30', 'America/New_York').length === 2, 'A repeated hour must offer both instants');
assert(throws(() => resolveBirthInstants('1996-04-07', '02:30', 'America/New_York')), 'A skipped hour must be rejected');
const hanoi = findCity('Hanoi').city;
assert(resolveBirthInstants('1968-06-01', '08:00', hanoi[3])[0].tzOffsetLabel === '+07:00', 'Hanoi 1968 must use UTC+07:00, not Saigon time');

// ---------------------------------------------------------------------------
// Polar latitudes: Placidus falls back out loud, and the Ascendant stays in the east
// ---------------------------------------------------------------------------
const tromso = findCity('Tromso').city;
const polar = buildNatalView({
  birthDate: '1990-06-15',
  birthTime: '05:30',
  locationName: tromso[0],
  lat: tromso[1],
  lon: tromso[2],
  timeZone: tromso[3],
  houseSystem: 'Placidus',
});
assert(polar.chart.meta.houseSystem === 'Whole Sign', 'Placidus must fall back to Whole Sign in Tromsø');
assert(polar.notices.some(({ title }) => title.startsWith('Placidus')), 'The Placidus fallback must be announced');
assert(polar.html.wheel.includes('Whole Sign (Placidus unavailable)'), 'The exported wheel must name the fallback');
console.log(`Tromsø, Placidus   -> ${polar.notices[0].title}`);

let charts = 0;
let seed = 20261229;
const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
for (let i = 0; i < 6000; i++) {
  // Two thirds of the samples sit between 60° and 89°, where the setting point used to be returned.
  const size = i % 3 ? 60 + random() * 29 : random() * 60;
  const lat = random() < 0.5 ? -size : size;
  const lon = random() * 360 - 180;
  const date = new Date(Date.UTC(1900 + Math.floor(random() * 200), 0, 1) + random() * 365 * 86_400_000);
  const { asc, mc } = calculateChartHouses(date, lat, lon, 'Whole Sign');
  const horizon = geometricHorizon(date, lat, lon, asc);
  assert(Math.abs(horizon.altitude) < 0.01, `ASC off the horizon at ${lat.toFixed(2)}, ${lon.toFixed(2)} (${horizon.altitude})`);
  assert(horizon.azimuth > 0 && horizon.azimuth < 180, `ASC in the west at ${lat.toFixed(2)}, ${lon.toFixed(2)} (${horizon.azimuth})`);
  assert(wrap(asc - mc) < 180, `ASC must follow MC at ${lat.toFixed(2)}, ${lon.toFixed(2)}`);
  charts += 1;
}
console.log(`Ascendant          -> eastern horizon in all ${charts.toLocaleString('en-US')} random charts, up to 89° north and south`);

// ---------------------------------------------------------------------------
// Years without Chiron data: leave Chiron out and say so
// ---------------------------------------------------------------------------
for (const birthDate of ['1875-07-26', '2050-01-01']) {
  const view = buildNatalView({ ...newYork, birthDate, birthTime: '19:30' });
  assert(!view.hasChiron && view.chart.bodies.length === 13, `${birthDate}: Chiron must be left out`);
  assert(view.notices.some(({ title }) => title.startsWith('Chiron')), `${birthDate}: missing Chiron must be announced`);
  assert(!/Chiron [a-z]* ?\d/.test(view.text.placement), `${birthDate}: the heading must not claim a Chiron placement`);
}
assert(throws(() => computeNatalChart({ ...newYork, birthDate: '1700-01-01', birthTime: '12:00' })), 'Years before 1800 must be rejected');
console.log('1875 and 2050      -> chart without Chiron, announced on the page');

// ---------------------------------------------------------------------------
// Birth chart reading: reference positions from Swiss Ephemeris 2.10 for 1970-01-01 00:00 UTC at 0°, 0°
// ---------------------------------------------------------------------------
console.log('\n======================================================================');
console.log('BIRTH CHART READING CHECKS');
console.log('======================================================================');
const SIGN_STARTS = { Ari: 0, Tau: 30, Gem: 60, Can: 90, Leo: 120, Vir: 150, Lib: 180, Sco: 210, Sag: 240, Cap: 270, Aqu: 300, Pis: 330 };
const epochChart = computeNatalChart({
  birthDate: '1970-01-01',
  birthTime: '00:00',
  locationName: 'Gulf of Guinea',
  lat: 0,
  lon: 0,
  timeZone: 'UTC',
  zodiacSystem: 'Tropical',
  houseSystem: 'Placidus',
  nodeMode: 'Mean',
});
const epochLongitude = (name) => {
  if (name === 'ASC') return epochChart.houses.asc;
  if (name === 'MC') return epochChart.houses.mc;
  if (name.startsWith('Cusp ')) return epochChart.houses.cusps[Number(name.slice(5)) - 1];
  return [...epochChart.bodies, ...epochChart.calculatedPoints].find((b) => b.body === name).longitude;
};
let widest = 0;
for (const [name, degree, minute, sign] of [
  ['Sun', 10, 9, 'Cap'],
  ['Moon', 10, 41, 'Lib'],
  ['Mercury', 29, 1, 'Cap'],
  ['Venus', 4, 27, 'Cap'],
  ['Mars', 12, 14, 'Pis'],
  ['Jupiter', 2, 19, 'Sco'],
  ['Saturn', 2, 3, 'Tau'],
  ['Uranus', 8, 43, 'Lib'],
  ['Neptune', 29, 53, 'Sco'],
  ['Pluto', 27, 23, 'Vir'],
  ['North Node', 15, 17, 'Pis'],
  ['Lilith', 2, 45, 'Leo'],
  ['Chiron', 2, 31, 'Ari'],
  ['Part of Fortune', 10, 35, 'Cap'],
  ['ASC', 11, 7, 'Lib'],
  ['MC', 9, 24, 'Can'],
  ['Cusp 2', 12, 40, 'Sco'],
  ['Cusp 3', 11, 45, 'Sag'],
  ['Cusp 5', 7, 49, 'Aqu'],
  ['Cusp 6', 8, 36, 'Pis'],
]) {
  const expected = SIGN_STARTS[sign] + degree + minute / 60;
  const difference = Math.abs(wrap(epochLongitude(name) - expected + 180) - 180) * 60;
  widest = Math.max(widest, difference);
  assert(difference < 2, `1970 reference chart: ${name} is ${difference.toFixed(1)}′ away from ${degree}°${minute}′ ${sign}`);
}
assert(epochChart.meta.localSiderealTime === '06:40:55', `Sidereal time should be 06:40:55 (got ${epochChart.meta.localSiderealTime})`);
for (const body of ['Saturn', 'Pluto']) {
  assert(epochChart.bodies.find((b) => b.body === body).retrograde, `${body} was retrograde on 1970-01-01`);
}
console.log(`1970 reference     -> 20 positions within ${widest.toFixed(1)}′ of Swiss Ephemeris, sidereal time exact`);

const PLANETS = 'Sun Moon Mercury Venus Mars Jupiter Saturn Uranus Neptune Pluto'.split(' ');
const seenShapes = new Set();
const seenPatterns = new Set();
let widestNodeGap = 0;
for (let i = 0; i < 3000; i++) {
  const date = new Date(Date.UTC(1920, 0, 1) + ((i * 7919) % 3000) * (120 * 365.25 * 86_400_000 / 3000) + i * 61_000);
  const lat = ((i * 37) % 1200) / 10 - 60;
  const lon = ((i * 53) % 3600) / 10 - 180;
  const iso = date.toISOString();
  const chart = computeNatalChart({
    birthDate: iso.slice(0, 10),
    birthTime: iso.slice(11, 16),
    locationName: 'Test',
    lat,
    lon,
    timeZone: 'UTC',
    houseSystem: ['Placidus', 'Whole Sign', 'Equal House'][i % 3],
  });
  const label = `${chart.meta.utcIso} at ${lat}, ${lon}`;
  const at = new Date(chart.meta.utcIso);

  const vertex = geometricHorizon(at, lat, lon, chart.houses.vertex);
  assert(Math.abs(vertex.azimuth - 270) < 0.02 || Math.abs(vertex.altitude) > 89.9, `${label}: the Vertex must be due west (got ${vertex.azimuth})`);

  const body = (name) => chart.bodies.find((b) => b.body === name);
  const { asc } = chart.houses;
  const sun = body('Sun').longitude;
  const isDay = wrap(sun - asc) > 180;
  const fortune = isDay ? asc + body('Moon').longitude - sun : asc + sun - body('Moon').longitude;
  const listed = chart.calculatedPoints.find((p) => p.body === 'Part of Fortune').longitude;
  assert(Math.abs(wrap(listed - fortune + 180) - 180) < 1e-6, `${label}: Part of Fortune uses the wrong ${isDay ? 'day' : 'night'} formula`);

  const { above, below, east, west } = chart.hemispheres;
  assert(above + below === 10 && east + west === 10, `${label}: hemispheres must count ten planets`);
  seenShapes.add(chart.shape.name);
  chart.patterns.forEach((pattern) => seenPatterns.add(pattern.name));
  widestNodeGap = Math.max(widestNodeGap, Math.abs(wrap(trueNorthNode(at) - meanNorthNode(at) + 180) - 180));

  if (i % 10 === 0) {
    for (const rulership of ['modern', 'traditional']) {
      const { html, text } = buildNatalReport(chart, rulership);
      const all = Object.values(html).join('') + Object.values(text).join('');
      assert(!/undefined|NaN|null|\[object/.test(all), `${label}: the reading contains a missing value`);
      assert((html.houseReadings.match(/<h4/g) ?? []).length === 12, `${label}: the reading must cover 12 houses`);
      for (const planet of PLANETS) assert(html.planetReadings.includes(planet), `${label}: ${planet} has no reading`);
      if (rulership === 'traditional') {
        assert(!/(Uranus|Neptune|Pluto) rules this house/.test(html.houseReadings), `${label}: traditional rulers must stop at Saturn`);
      }
    }
  }
}
assert(seenShapes.size === 7, `All seven chart shapes should occur (got ${[...seenShapes].join(', ')})`);
assert(seenPatterns.size === 4, `All four aspect patterns should occur (got ${[...seenPatterns].join(', ')})`);
assert(widestNodeGap > 1.8 && widestNodeGap < 2.1, `The page says the Nodes differ by up to about 2° (got ${widestNodeGap})`);
console.log('Vertex and Fortune -> correct in 3,000 charts from 1920 to 2040');
console.log('Readings           -> 300 charts, both rulership systems, no missing text');
console.log(`Node types         -> true and mean Node differ by up to ${widestNodeGap.toFixed(2)}°`);

console.log('\n✓ ALL CHART ENGINE VERIFICATION CHECKS PASSED');
