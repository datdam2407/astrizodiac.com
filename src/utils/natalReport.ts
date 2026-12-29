/**
 * The long written report on /birth-chart-calculator/. It turns a calculated chart into tables and
 * readings; the wording itself lives in src/data/chart-readings.ts.
 */

import {
  ascendantReadings,
  cuspReadings,
  houseAreas,
  housePlaces,
  houseTopics,
  midheavenReadings,
  pairReadings,
  patternReadings,
  planetInHouse,
  planetInSign,
  planetThemes,
  pointThemes,
  retrogradeNotes,
  shapeReadings,
  type PlanetName,
} from '../data/chart-readings.ts';
import {
  SIGN_ELEMENTS,
  SIGN_RULERS,
  formatLongitudeParts,
  type ChartAspect,
  type ChartBody,
  type ElementName,
  type NatalChartResult,
} from './natalChartEngine.ts';
import { glyphIcon } from './natalWheel.ts';

export type Rulership = 'modern' | 'traditional';

const ELEMENT_INK: Record<ElementName, string> = { Fire: '#B84250', Earth: '#1D755F', Air: '#8A5A10', Water: '#1E607A' };

const ORDINALS = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th', '11th', '12th'];
export const ordinal = (house: number) => ORDINALS[house - 1];

const nameInSentence = (body: string) =>
  ['Sun', 'Moon', 'North Node', 'South Node', 'Part of Fortune', 'Vertex'].includes(body) ? `the ${body}` : body;
const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const listNames = (names: string[]) =>
  names.length < 3 ? names.join(' and ') : `${names.slice(0, -1).join(', ')}, and ${names.at(-1)}`;

function placement(longitude: number): string {
  const { sign, signIndex, degMin } = formatLongitudeParts(longitude);
  return `<span class="chart-place"><span style="color:${ELEMENT_INK[SIGN_ELEMENTS[signIndex]]}">${glyphIcon(sign, 16)}</span>${degMin} ${sign}</span>`;
}

function planetRows({ bodies, calculatedPoints }: NatalChartResult): string {
  return [...bodies, ...calculatedPoints]
    .map(
      (b) =>
        `<tr><th scope="row"><span>${glyphIcon(b.body, 17)}<span>${b.body}${b.retrograde ? ' <abbr title="Retrograde">R</abbr>' : ''}</span></span></th>` +
        `<td>${placement(b.longitude)}</td><td>${b.house ?? '–'}</td></tr>`
    )
    .join('');
}

function houseRows({ houses }: NatalChartResult): string {
  if (!houses) return '';
  return houses.cusps.map((cusp, i) => `<li><b>${ordinal(i + 1)}</b>${placement(cusp)}</li>`).join('');
}

function angleRows({ houses }: NatalChartResult): string {
  if (!houses) return '';
  const { asc, dsc, mc, ic } = houses.angles;
  return [asc, dsc, mc, ic].map(({ key, longitude }) => `<li><b>${key}</b>${placement(longitude)}</li>`).join('');
}

function aspectChips(chart: NatalChartResult, angle: 'ASC' | 'MC'): string {
  const hits = chart.angleAspects.filter((aspect) => aspect.angle === angle);
  if (!hits.length) return '';
  const label = angle === 'ASC' ? 'Ascendant aspects' : 'Midheaven aspects';
  const chips = hits.map(
    ({ body, type, orbFormatted }) =>
      `<li>${glyphIcon(body, 14)}<span><b style="color:${type.color}">${type.name}</b> ${body} (${orbFormatted})</span></li>`
  );
  return `<p class="chart-label">${label}</p><ul class="chart-chips">${chips.join('')}</ul>`;
}

/** Four ways to say where a ruler sits, so twelve houses in a row do not read like one sentence. */
function rulerSentence(house: number, ruler: ChartBody): string {
  const home = ruler.house!;
  const name = nameInSentence(ruler.body);
  const lead = `<strong>${capitalize(name)} rules this house from ${ruler.sign}.</strong>`;
  if (home === house) {
    return `${lead} It also sits right here, so ${houseAreas[house - 1]} tends to stand on its own feet.`;
  }
  const area = houseAreas[house - 1];
  const place = housePlaces[home - 1];
  const where = `${ordinal(home)} house`;
  return `${lead} ${
    [
      `Follow it to the ${where}: ${area} often runs through ${place}.`,
      `It sits in the ${where}, so expect ${area} to lean on ${place}.`,
      `Its place in the ${where} ties ${area} to ${place}.`,
      `From the ${where}, ${place} can open doors for ${area}.`,
    ][house % 4]
  }`;
}

function houseReading(chart: NatalChartResult, house: number, rulership: Rulership): string {
  const houses = chart.houses!;
  const cusp = formatLongitudeParts(houses.cusps[house - 1]);
  const { title, topic } = houseTopics[house - 1];
  const rulers = SIGN_RULERS[cusp.sign];
  const rulerName = (rulership === 'modern' && rulers.modern) || rulers.traditional;
  const ruler = chart.bodies.find(({ body }) => body === rulerName)!;
  const inHouse = chart.planets.filter((planet) => planet.house === house);
  const pointsHere = [...chart.points, ...chart.calculatedPoints].filter((point) => point.house === house);

  const opening: string[] = [];
  if (house === 1) {
    const { sign, signIndex, degMin } = houses.angles.asc;
    opening.push(`<p><strong>${sign} rising (${degMin}).</strong> ${ascendantReadings[signIndex]}</p>`);
  } else {
    const mc = houses.angles.mc;
    if (house !== 10 || mc.sign !== cusp.sign) {
      opening.push(`<p><strong>${cusp.sign} on the cusp (${cusp.degMin}).</strong> ${cuspReadings[cusp.signIndex][house % 2]}</p>`);
    }
    if (house === 10) {
      opening.push(`<p><strong>Midheaven in ${mc.sign} (${mc.degMin}).</strong> ${midheavenReadings[mc.signIndex]}</p>`);
    }
  }

  const planetItems = inHouse
    .map(
      ({ body }) =>
        `<li><span class="chart-glyph">${glyphIcon(body, 17)}</span><p><strong>${body} in the ${ordinal(house)} house.</strong> ${planetInHouse[body as PlanetName][house - 1]}</p></li>`
    )
    .join('');

  return (
    `<article class="chart-house"><div class="chart-house-number" aria-hidden="true">${house}</div><div class="chart-house-text">` +
    `<h4>${ordinal(house)} House: ${title}</h4><p class="chart-topic">${topic}</p>` +
    opening.join('') +
    `<p>${rulerSentence(house, ruler)}</p>` +
    (planetItems ? `<ul class="chart-planet-list">${planetItems}</ul>` : '<p class="chart-quiet">No planets in this house.</p>') +
    (pointsHere.length
      ? `<p class="chart-quiet">Also here: ${listNames(pointsHere.map(({ body }) => nameInSentence(body)))}.</p>`
      : '') +
    (house === 1 ? aspectChips(chart, 'ASC') : house === 10 ? aspectChips(chart, 'MC') : '') +
    `</div></article>`
  );
}

function houseReadings(chart: NatalChartResult, rulership: Rulership): string {
  if (!chart.houses) {
    return '<p class="chart-note">House readings need a birth time. Add yours above, or open the Planets tab for the parts that work without one.</p>';
  }
  return ORDINALS.map((_, i) => houseReading(chart, i + 1, rulership)).join('');
}

function planetReadings(chart: NatalChartResult): string {
  const cards = chart.planets.map((planet) => {
    const name = planet.body as PlanetName;
    const where = planet.house ? ` · ${ordinal(planet.house)} house` : '';
    return (
      `<article class="chart-card"><div class="chart-card-head"><span class="chart-glyph">${glyphIcon(name, 20)}</span><div>` +
      `<h4>${name} in ${planet.sign}</h4><p class="chart-quiet">${planet.degMin}${where}</p></div></div>` +
      `<p class="chart-theme">${planetThemes[name]}</p><p>${planetInSign[name][planet.signIndex]}</p>` +
      (planet.retrograde ? `<p class="chart-quiet">${retrogradeNotes[name]}</p>` : '') +
      `</article>`
    );
  });
  const points = [...chart.points, ...chart.calculatedPoints].map(
    (point) =>
      `<li><span class="chart-glyph">${glyphIcon(point.body, 17)}</span><p><strong>${point.body} in ${point.sign}${
        point.house ? `, ${ordinal(point.house)} house` : ''
      }.</strong> ${pointThemes[point.body]}</p></li>`
  );
  return (
    `<div class="chart-cards">${cards.join('')}</div>` +
    `<h4 class="chart-subhead">Nodes and Other Points</h4><ul class="chart-planet-list">${points.join('')}</ul>`
  );
}

function pairText({ a, b, type }: ChartAspect): string | undefined {
  const reading = pairReadings[`${a}|${b}`];
  if (!reading) return undefined;
  if (type.name === 'Conjunction') return reading.blend;
  return type.nature === 'Harmonious' ? reading.flow : reading.friction;
}

function aspectReadings(chart: NatalChartResult): string {
  const items = chart.aspects.flatMap((aspect) => {
    const text = pairText(aspect);
    if (!text) return [];
    const { a, b, type, orbFormatted, applying } = aspect;
    return [
      `<li><p class="chart-aspect-head"><span>${glyphIcon(a, 17)}</span><b style="color:${type.color}">${type.symbol}</b><span>${glyphIcon(b, 17)}</span>` +
        `<strong>${a} ${type.name.toLowerCase()} ${b}</strong><small>orb ${orbFormatted}, ${applying ? 'applying' : 'separating'}</small></p><p>${text}</p></li>`,
    ];
  });
  if (!items.length) return '<p class="chart-note">No major aspects between the ten planets fall within our orbs.</p>';
  return `<ul class="chart-aspects">${items.join('')}</ul>`;
}

function minorAspects({ minorAspects: hits }: NatalChartResult): string {
  if (!hits.length) return '<p class="chart-quiet">None within our orbs.</p>';
  return `<ul class="chart-chips">${hits
    .map(({ a, b, type, orbFormatted }) => `<li><span>${a} <b>${type.name.toLowerCase()}</b> ${b} (${orbFormatted})</span></li>`)
    .join('')}</ul>`;
}

function halves(title: string, left: [string, number], right: [string, number], reading: string): string {
  return (
    `<div class="chart-halves"><p class="chart-label">${title}</p>` +
    `<div class="chart-halves-labels"><span>${left[0]}: <b>${left[1]}</b></span><span>${right[0]}: <b>${right[1]}</b></span></div>` +
    `<div class="chart-halves-bar" aria-hidden="true"><i style="width:${left[1] * 10}%"></i></div><p>${reading}</p></div>`
  );
}

function shapePanel({ shape, hemispheres, patterns }: NatalChartResult): string {
  const text = capitalize(shapeReadings[shape.name].replaceAll('{planet}', nameInSentence(shape.keyPlanet ?? '')));
  const tidy = text.replace(/\. the (Sun|Moon)/g, '. The $1');
  const sides = hemispheres
    ? halves(
        'Horizon',
        ['Above', hemispheres.above],
        ['Below', hemispheres.below],
        hemispheres.above >= 6
          ? 'More of your chart faces outward, toward work, partners, and public life.'
          : hemispheres.below >= 6
            ? 'More of your chart faces inward, toward home, learning, and private goals.'
            : 'Your public and private sides are about even.'
      ) +
      halves(
        'Meridian',
        ['East', hemispheres.east],
        ['West', hemispheres.west],
        hemispheres.east >= 6
          ? 'You tend to start things yourself.'
          : hemispheres.west >= 6
            ? 'Other people play a large part in your choices.'
            : 'You balance your own initiative with other people’s.'
      )
    : '<p class="chart-quiet">The horizon and meridian need a birth time.</p>';
  const found = patterns.length
    ? `<ul class="chart-planet-list">${patterns
        .map(
          ({ name, bodies, apex }) =>
            `<li><p><strong>${name}: ${listNames(bodies)}.</strong> ${patternReadings[name].replaceAll('{planet}', nameInSentence(apex ?? ''))}</p></li>`
        )
        .join('')}</ul>`
    : '<p>No Grand Trine, T-Square, Grand Cross, or Yod falls within our orbs. That is common.</p>';
  return (
    `<div class="chart-cards"><article class="chart-card"><h4>Chart Shape: ${shape.name}</h4><p>${tidy}</p></article>` +
    `<article class="chart-card"><h4>Halves of the Chart</h4>${sides}</article></div>` +
    `<h4 class="chart-subhead">Aspect Patterns</h4>${found}`
  );
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function readableDay(isoDay: string): string {
  const [year, month, day] = isoDay.split('-').map(Number);
  return `${MONTHS[month - 1]} ${day}, ${year}`;
}

export function buildNatalReport(chart: NatalChartResult, rulership: Rulership = 'modern') {
  const { meta, moonPhase, houses } = chart;
  const latitude = `${Math.abs(meta.lat).toFixed(2)}° ${meta.lat >= 0 ? 'N' : 'S'}`;
  const longitude = `${Math.abs(meta.lon).toFixed(2)}° ${meta.lon >= 0 ? 'E' : 'W'}`;
  const zodiac = meta.zodiacSystem === 'Tropical' ? 'Tropical' : 'Sidereal (Lahiri)';
  return {
    text: {
      local: meta.unknownTime ? `${readableDay(meta.birthDate)}, time unknown` : `${readableDay(meta.birthDate)}, ${meta.birthTime}`,
      offset: meta.unknownTime ? 'Not used' : `UTC${meta.tzOffsetLabel}${meta.dstApplied ? ' (daylight time)' : ''}`,
      utc: meta.unknownTime ? 'Planets placed for local noon' : `${readableDay(meta.utcIso.slice(0, 10))}, ${meta.utcIso.slice(11, 16)}`,
      sidereal: meta.localSiderealTime ?? 'Needs a birth time',
      place: meta.locationName,
      coordinates: `${latitude}, ${longitude}`,
      system: houses ? `${zodiac}, ${houses.system} houses` : zodiac,
      phase: `${moonPhase.name} (${Math.floor(moonPhase.degrees)}° past the Sun, ${moonPhase.illuminationPct}% lit)`,
    },
    html: {
      planetRows: planetRows(chart),
      angleRows: angleRows(chart),
      houseRows: houseRows(chart),
      houseReadings: houseReadings(chart, rulership),
      planetReadings: planetReadings(chart),
      aspectReadings: aspectReadings(chart),
      minorAspects: minorAspects(chart),
      shape: shapePanel(chart),
    },
  };
}
